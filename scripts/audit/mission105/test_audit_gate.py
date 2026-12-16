#!/usr/bin/env python3
"""Unit tests: python3 -m unittest test_audit_gate -v (stdlib only)."""
import unittest
import audit_gate as g

class TestGate(unittest.TestCase):
    def test_normalize_strips_punct_keeps_brackets(self):
        self.assertEqual(g.normalize_body("Hello, [City] 123!"), "hello [city] 123")
    def test_skeleton_masks_slots_and_digits(self):
        self.assertEqual(g.skeleton_text("hello [city] 123"), "hello [] ###")
    def test_shingles_5word(self):
        self.assertEqual(g.shingles("a b c d e f"), ["a b c d e", "b c d e f"])
        self.assertEqual(g.shingles("a b"), ["a b"])
        self.assertEqual(g.shingles(""), [])
    def test_jaccard(self):
        self.assertAlmostEqual(g.jaccard_exact({1,2},{2,3}), 1/3)
        self.assertEqual(g.jaccard_exact(set(), set()), 0.0)
        self.assertEqual(g.jaccard_exact({1},{1}), 1.0)
    def test_template_variants_score_high(self):
        a="Write a plan for [topic] in 7 days with daily steps and a checklist"
        b="Write a plan for [subject] in 9 days with daily steps and a checklist"
        sa=set(g.shingles(g.skeleton_text(g.normalize_body(a))))
        sb=set(g.shingles(g.skeleton_text(g.normalize_body(b))))
        self.assertGreaterEqual(g.jaccard_exact(sa,sb), 0.50)
    def test_lsh_finds_identical(self):
        rows=["alpha beta gamma delta epsilon zeta eta theta"]*2+["one two three four five six seven eight"]
        sigs=[g.minhash_signature(sorted(set(g.shingles(r)))) for r in rows]
        self.assertIn((0,1), g.lsh_candidate_pairs(sigs))
    def test_word_count(self):
        self.assertEqual(g.word_count("  "), 0)
        self.assertEqual(g.word_count("a b c"), 3)

if __name__ == "__main__":
    unittest.main()
