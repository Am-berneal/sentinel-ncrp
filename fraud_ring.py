"""
Cross-complaint fraud-ring correlation (spec section (m); PROTOTYPE_UNIQUES.md
item 3).

Deliberately correlates across the whole batch of complaints, not just
within one -- most naive versions of this check only compare two domains'
IP addresses. This builds a lightweight graph over a batch: nodes are
complaints, edges are shared UPI IDs / phone numbers / domains / bank
accounts, and any connected component with more than one member is
surfaced as a likely fraud ring.

Pure standard library (no networkx dependency): a batch of complaints is
small enough (tens to low hundreds per shift) that a simple union-find
over shared-indicator edges is both sufficient and auditable.
"""

from dataclasses import dataclass, field


@dataclass
class RingMember:
    complaint_id: str
    shared_indicator_type: str
    shared_indicator_value: str


class _UnionFind:
    def __init__(self):
        self.parent = {}

    def find(self, x):
        self.parent.setdefault(x, x)
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.parent[ra] = rb


def correlate_fraud_rings(complaints: list) -> dict:
    """complaints: list of {"id": str, "indicators": ExtractedIndicators-like}.

    Returns {complaint_id: [RingMember, ...]} -- for each complaint, the
    other complaints it's linked to and via which shared indicator, for
    every complaint that is part of a ring of size > 1. Complaints with no
    ring membership are omitted from the result entirely.
    """
    uf = _UnionFind()
    # indicator_key -> complaint_id that first claimed it, so we can union
    # every later complaint sharing that same indicator into the same set.
    indicator_owner: dict = {}
    # complaint_id -> list of (indicator_type, value, other_complaint_id)
    edges: dict = {cid: [] for cid in (c["id"] for c in complaints)}

    def register(cid, kind, value):
        if not value:
            return
        key = (kind, value)
        owner = indicator_owner.get(key)
        if owner is None:
            indicator_owner[key] = cid
        elif owner != cid:
            uf.union(cid, owner)
            edges[cid].append((kind, value, owner))
            edges[owner].append((kind, value, cid))

    for c in complaints:
        cid = c["id"]
        ind = c["indicators"]
        for v in getattr(ind, "upi_ids", []):
            register(cid, "upi_id", v)
        for v in getattr(ind, "bank_accounts", []):
            register(cid, "bank_account", v)
        for v in getattr(ind, "phone_numbers", []):
            register(cid, "phone_number", v)
        for v in getattr(ind, "domains", []):
            register(cid, "domain", v)

    # Group complaints by root to find component sizes.
    components: dict = {}
    for cid in edges:
        root = uf.find(cid)
        components.setdefault(root, []).append(cid)

    result = {}
    for root, members in components.items():
        if len(members) < 2:
            continue
        for cid in members:
            result[cid] = [
                RingMember(complaint_id=other, shared_indicator_type=kind, shared_indicator_value=value)
                for (kind, value, other) in edges[cid]
            ]
    return result
