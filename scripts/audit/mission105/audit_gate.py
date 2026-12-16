#!/usr/bin/env python3
"""Mission 10.5M structural-audit gate primitives.
Extracted verbatim (logic) from local auto-check-category.py, itself a port
of lib/ingest.ts near-duplicate gate. See METHOD.md for normalization,
skeleton, shingle, MinHash/LSH and threshold definitions + caveats."""
import re, unicodedata, zlib
NEAR_DUPLICATE_JACCARD = 0.50

def word_count(text):
    t = text.strip()
    return 0 if t == "" else len(t.split())


def normalize_body(body):
    c = unicodedata.normalize("NFKC", body).lower()
    c = re.sub(r"\s+", " ", c).strip()
    out = []
    for ch in c:
        if ch in "[]":
            out.append(ch)
        elif unicodedata.category(ch)[0] in ("P", "S"):
            continue
        else:
            out.append(ch)
    return re.sub(r"\s+", " ", "".join(out)).strip()


def skeleton_text(normalised):
    s = re.sub(r"\[[^\]]*\]", "[]", normalised)
    return re.sub(r"[0-9]", "#", s)


def shingles(text, n=5):
    w = text.split()
    if len(w) < n:
        return [" ".join(w)] if w else []
    return [" ".join(w[i:i + n]) for i in range(len(w) - n + 1)]


def extract_slots(text):
    return [m.group(1).strip() for m in re.finditer(r"\[([^\]]*)\]", text)]


def jaccard_exact(set_a, set_b):
    if not set_a and not set_b:
        return 0.0
    inter = len(set_a & set_b)
    return inter / (len(set_a) + len(set_b) - inter)


# ---- LSH banding, structure from lib/ingest.ts ----
# The gate builds a 20-value MinHash signature (FNV-1a, one seed per value)
# and 10 bands of 2 consecutive values; two prompts sharing any band are
# near-duplicate candidates. This script keeps that exact structure (20
# values, 10 bands of 2) but uses zlib.crc32 as the hash function instead of
# FNV-1a: crc32 is C-optimised, so the MinHash step runs in ~0.2s instead of
# ~7s of pure-Python FNV-1a. The candidate SET differs slightly from the
# gate's (different hash => different buckets), but the verdict does not
# depend on it: every candidate is scored by the SAME exact Jaccard the
# gate uses, and --full-pairwise runs the exact check-4 brute force.
import zlib


def _seeded_hash(value, seed=0):
    return zlib.crc32(value.encode("utf-8"), seed)


def minhash_signature(shingle_list, num_hashes=20):
    if not shingle_list:
        return [0] * num_hashes
    sig = []
    for s in range(num_hashes):
        m = None
        for sh in shingle_list:
            h = _seeded_hash(sh, s)
            if m is None or h < m:
                m = h
        sig.append(m if m is not None else 0)
    return sig


def lsh_candidate_pairs(signatures, bands=10, band_size=2):
    """All (i, j) pairs sharing at least one LSH band — the gate's candidates."""
    buckets = {}
    for idx, sig in enumerate(signatures):
        for b in range(bands):
            a = sig[b * band_size] if b * band_size < len(sig) else 0
            c = sig[b * band_size + 1] if b * band_size + 1 < len(sig) else 0
            bucket = _seeded_hash(f"{a}:{c}", b)
            buckets.setdefault((b, bucket), []).append(idx)
    pairs = set()
    for members in buckets.values():
        if len(members) < 2:
            continue
        for x in range(len(members)):
            for y in range(x + 1, len(members)):
                i, j = members[x], members[y]
                pairs.add((i, j) if i < j else (j, i))
    return pairs


# ---- Parsing ----
TS_LINE_RE = re.compile(
    r'^\s*\{\s*id:\s*"([^"]+)",\s*title:\s*"((?:[^"\\]|\\.)*)",'
    r'\s*category:\s*"([^"]+)",\s*text:\s*"((?:[^"\\]|\\.)*)"\s*\},?\s*$')
TS_TEXT_RE = re.compile(r'text:\s*"((?:[^"\\]|\\.)*)"')
TS_TITLE_RE = re.compile(r'title:\s*"((?:[^"\\]|\\.)*)"')
TS_ID_RE = re.compile(r'id:\s*"([^"]+)"')
TS_CAT_RE = re.compile(r'category:\s*"([^"]+)"')
