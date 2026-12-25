"""Helper subprocess for test_concurrent_appends_from_separate_processes_are_not_lost.
Not a test itself (no test_ prefix) -- spawned as a real OS process so the
cross-process fcntl.flock lock in persistence.py is actually exercised,
which a same-process thread-based test cannot do.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from persistence import HashChainedLog

if __name__ == "__main__":
    path, worker_id, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
    log = HashChainedLog(path)
    for i in range(n):
        log.append({"action": "confirm", "worker": worker_id, "seq": i})
