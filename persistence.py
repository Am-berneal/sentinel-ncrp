"""
Local, file-backed persistence for the audit log and officer-confirmation
state, with a tamper-evident hash chain (spec requirement: "evidence
stored locally with integrity and access controls").

GAP THIS CLOSES: before this module existed, `api/main.py` held the audit
log and officer-confirmation state in plain Python dicts/lists in process
memory -- genuinely lost on every restart, with no integrity guarantee of
any kind (nothing would notice or report it if an entry were edited or
deleted in memory). This module keeps the same data, but:
  1. Writes it to a local JSON file after every change, so a restart does
     not lose it (closing the "locally" and "stored" half of the spec
     requirement).
  2. Chains each audit-log entry to the hash of the one before it (a
     minimal hash-chain/Merkle-style structure, not a blockchain -- no
     consensus or distribution is needed or claimed for a single local
     workstation's own log), so `verify_integrity()` can detect whether
     any entry has been edited, reordered, or removed after the fact
     (closing the "integrity" half).
  3. Is paired with a server-side role check in api/main.py for the two
     actions that change state (confirming an indicator, changing a
     scoring weight) -- previously enforced ONLY in the React UI
     (`canEdit`), which is not access control at all: anyone who could
     reach the API directly (curl, a second tab, a modified frontend)
     could bypass it entirely. See api/main.py's `_require_role`.

Still an honest, stated limitation, not hidden: this is a single JSON
file on local disk, not a real database with encryption at rest or user
authentication -- adequate for a single-workstation hackathon prototype
demonstrating the *pattern*, not a production evidence-management system.
See UNTESTED_CONDITIONS.md.

CONCURRENCY NOTE (fixed 2026-12-25): the in-process `threading.Lock()`
below only ever protected against two threads of the *same* Python
process racing each other -- it did nothing for two separate processes
(e.g. `uvicorn` started twice, or a second worker) writing the same file,
which could interleave reads/writes and corrupt the chain or silently
drop an append. `_file_lock()` adds a real cross-process advisory lock
(`fcntl.flock`, POSIX-only -- this prototype's target deployment is a
Linux workstation) held for the full read-modify-write of every append/
set, so a second process blocks until the first finishes rather than
racing it. On a platform without `fcntl` (e.g. Windows) it degrades to a
no-op with a one-time warning, which is honestly still "single-process
only" there -- noted in UNTESTED_CONDITIONS.md rather than hidden.
"""

import hashlib
import json
import os
import sys
import threading
import warnings
from contextlib import contextmanager
from datetime import datetime, timezone

try:
    import fcntl
    _HAS_FCNTL = True
except ImportError:  # pragma: no cover - POSIX-only; Windows falls back below
    _HAS_FCNTL = False
    warnings.warn(
        "persistence.py: fcntl unavailable on this platform -- cross-process "
        "file locking is disabled; only same-process thread-safety is guaranteed.",
        RuntimeWarning,
    )

_LOCK = threading.Lock()

_GENESIS_HASH = "0" * 64


@contextmanager
def _file_lock(path: str):
    """Cross-process advisory lock: holds an exclusive flock on a sibling
    `.lock` file for the duration of the `with` block. Combined with the
    existing in-process `threading.Lock`, this means a read-modify-write
    against the JSON file is atomic both across threads *and* across
    separate processes pointed at the same data directory."""
    if not _HAS_FCNTL:
        yield
        return
    lock_path = path + ".lock"
    fd = os.open(lock_path, os.O_CREAT | os.O_RDWR)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        yield
    finally:
        fcntl.flock(fd, fcntl.LOCK_UN)
        os.close(fd)


def _entry_hash(previous_hash: str, entry_without_hash: dict) -> str:
    payload = json.dumps(entry_without_hash, sort_keys=True, default=str)
    return hashlib.sha256((previous_hash + payload).encode("utf-8")).hexdigest()


class HashChainedLog:
    """An append-only, hash-chained list persisted to a local JSON file.

    Each stored entry has `_prev_hash` and `_entry_hash` fields in addition
    to whatever fields the caller supplies. `_entry_hash` is computed over
    `_prev_hash` + the entry's own other fields, so changing, reordering,
    or deleting any past entry changes the hash the next entry was chained
    to -- `verify_integrity()` walks the whole chain and reports exactly
    where it breaks, rather than only a pass/fail bit.
    """

    def __init__(self, path: str):
        self._path = path
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if not os.path.exists(path):
            self._write([])

    def _read(self) -> list:
        with open(self._path, encoding="utf-8") as f:
            return json.load(f)

    def _write(self, entries: list):
        with open(self._path, "w", encoding="utf-8") as f:
            json.dump(entries, f, indent=2, default=str)

    def append(self, entry: dict) -> dict:
        with _LOCK, _file_lock(self._path):
            entries = self._read()
            # Entries are stored newest-first (see the `insert(0, ...)` below),
            # so the entry to chain against is entries[0] (the most recently
            # appended one), NOT entries[-1] (the oldest/genesis entry) --
            # using entries[-1] here was a real bug caught by
            # test_persistence.py::test_integrity_passes_for_untouched_log
            # the first time this module was run against >2 entries: every
            # append after the second chained to the wrong predecessor,
            # which verify_integrity (correctly) then reported as broken.
            prev_hash = entries[0]["_entry_hash"] if entries else _GENESIS_HASH
            stamped = dict(entry)
            stamped["_prev_hash"] = prev_hash
            stamped["_entry_hash"] = _entry_hash(prev_hash, {**entry, "_prev_hash": prev_hash})
            entries.insert(0, stamped)  # newest first, matching the prior in-memory behavior
            self._write(entries)
            return stamped

    def all(self) -> list:
        with _LOCK, _file_lock(self._path):
            return self._read()

    def verify_integrity(self) -> dict:
        """Walks the chain oldest-to-newest (the file stores newest-first)
        and recomputes each entry's hash from its own fields + the
        previous entry's stored hash. Returns which, if any, entry's
        recomputed hash does not match what was stored -- that is the
        first point at which the log diverges from what was actually
        appended, whether by accidental corruption or tampering."""
        entries = list(reversed(self._read()))
        prev_hash = _GENESIS_HASH
        for i, stamped in enumerate(entries):
            entry = {k: v for k, v in stamped.items() if k not in ("_prev_hash", "_entry_hash")}
            expected = _entry_hash(prev_hash, {**entry, "_prev_hash": prev_hash})
            if stamped.get("_prev_hash") != prev_hash or stamped.get("_entry_hash") != expected:
                return {"intact": False, "total_entries": len(entries), "broken_at_index": i}
            prev_hash = stamped["_entry_hash"]
        return {"intact": True, "total_entries": len(entries), "broken_at_index": None}


class KeyValueStore:
    """A simple persisted dict (officer-confirmation state), file-backed
    so it survives a restart. No hash-chaining here -- it's mutable
    per-complaint state (a confirmation can legitimately only happen
    once per complaint, so there is nothing sequential to chain); the
    audit log above is the tamper-evident record of *that it happened*.
    """

    def __init__(self, path: str):
        self._path = path
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if not os.path.exists(path):
            self._write({})

    def _read(self) -> dict:
        with open(self._path, encoding="utf-8") as f:
            return json.load(f)

    def _write(self, data: dict):
        with open(self._path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, default=str)

    def get(self, key: str, default=None):
        with _LOCK, _file_lock(self._path):
            return self._read().get(key, default)

    def set(self, key: str, value):
        with _LOCK, _file_lock(self._path):
            data = self._read()
            data[key] = value
            self._write(data)

    def all(self) -> dict:
        with _LOCK, _file_lock(self._path):
            return self._read()
