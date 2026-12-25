import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from persistence import HashChainedLog, KeyValueStore


def _tmp_path(name):
    d = tempfile.mkdtemp()
    return os.path.join(d, name)


def test_log_persists_across_instances():
    path = _tmp_path("audit.json")
    log = HashChainedLog(path)
    log.append({"action": "confirm", "complaint_id": "NCRP-1"})
    log2 = HashChainedLog(path)  # simulate a server restart: new instance, same file
    assert len(log2.all()) == 1
    assert log2.all()[0]["action"] == "confirm"


def test_integrity_passes_for_untouched_log():
    path = _tmp_path("audit.json")
    log = HashChainedLog(path)
    log.append({"action": "confirm", "complaint_id": "NCRP-1"})
    log.append({"action": "confirm", "complaint_id": "NCRP-2"})
    log.append({"action": "weight_change", "flag": "crypto_only_payment"})
    result = log.verify_integrity()
    assert result["intact"] is True
    assert result["total_entries"] == 3


def test_integrity_detects_tampering():
    # Directly edits the underlying file to simulate someone altering a
    # past audit-log entry outside the application -- this is exactly the
    # scenario the hash chain exists to catch.
    path = _tmp_path("audit.json")
    log = HashChainedLog(path)
    log.append({"action": "confirm", "complaint_id": "NCRP-1"})
    log.append({"action": "confirm", "complaint_id": "NCRP-2"})

    import json
    with open(path, encoding="utf-8") as f:
        entries = json.load(f)
    entries[0]["complaint_id"] = "NCRP-TAMPERED"  # edit the newest entry's content, leave its hash alone
    with open(path, "w", encoding="utf-8") as f:
        json.dump(entries, f)

    tampered_log = HashChainedLog(path)
    result = tampered_log.verify_integrity()
    assert result["intact"] is False
    assert result["broken_at_index"] is not None


def test_integrity_detects_deleted_entry():
    path = _tmp_path("audit.json")
    log = HashChainedLog(path)
    log.append({"action": "confirm", "complaint_id": "NCRP-1"})
    log.append({"action": "confirm", "complaint_id": "NCRP-2"})
    log.append({"action": "confirm", "complaint_id": "NCRP-3"})

    import json
    with open(path, encoding="utf-8") as f:
        entries = json.load(f)
    del entries[1]  # silently remove the middle entry
    with open(path, "w", encoding="utf-8") as f:
        json.dump(entries, f)

    tampered_log = HashChainedLog(path)
    assert tampered_log.verify_integrity()["intact"] is False


def test_key_value_store_persists_across_instances():
    path = _tmp_path("confirmed.json")
    store = KeyValueStore(path)
    store.set("NCRP-1", {"confirmed": True, "confirmed_by": "CCPS-01"})
    store2 = KeyValueStore(path)
    assert store2.get("NCRP-1")["confirmed"] is True
    assert store2.get("NCRP-nonexistent") is None


def test_concurrent_appends_from_separate_processes_are_not_lost():
    # Proves the cross-process fcntl.flock lock actually serializes writers,
    # not just the in-process threading.Lock (which does nothing across
    # processes). Spawns several real subprocesses, each appending several
    # entries to the SAME file at the same time; a race would show up as a
    # lost append (fewer than expected total entries) or a broken chain.
    import subprocess

    path = _tmp_path("audit.json")
    HashChainedLog(path)  # create the empty file first

    worker = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_concurrent_append_worker.py")
    n_procs = 5
    n_each = 8
    procs = [
        subprocess.Popen([sys.executable, "-I", worker, path, str(i), str(n_each)])
        for i in range(n_procs)
    ]
    for p in procs:
        assert p.wait(timeout=30) == 0

    log = HashChainedLog(path)
    result = log.verify_integrity()
    assert result["total_entries"] == n_procs * n_each
    assert result["intact"] is True
