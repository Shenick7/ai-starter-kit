# Cybersecurity — Batch 0 repair5 evidence (2026-12-18)

Prepared locally only in response to ChatGPT QA comment 7835019640
(Issue #130, 2026-12-18T08:31:08Z). Nothing pushed, nothing posted,
no swap/unhide, no spend. No paid prompt bodies in this file.

## Base verification

- Branch `muse/batch0-drafts` head verified live via GitHub read tools:
  `e77e70e465bbaec170dbdb9c0770ad7d966a28d5`
  ("Batch0 repair4: semantic HOLD off-topic rows replaced, labels and evidence").
- Local repair4 sources used:
  `~/workspace/aikit-12000/mission105-pilot/<cat>-replacement/repair4/<cat>.jsonl`
  for bike-taxi, passwords, cybersecurity, mocktails.
- Local = pushed repair4, proven two ways: (1) local EVIDENCE and labels
  files' git blob hashes match the remote `docs/batch0/<cat>/` blobs at
  e77e70e exactly for all four categories; (2) every QA-named defect was
  present verbatim at the named row locally (bike-taxi 490 OTP sharing,
  passwords 863 payment appeal, cybersecurity 990 genetic/insurance,
  mocktails 373/613/990 truncated/mismatched).
- Each base file: 1,025 rows, ids 1–1025, unique titles 1025/1025,
  unique bodies 1025/1025 before editing.

## Named QA fixes applied

- bike-taxi row 490: first-ride guide now distinguishes the
  app-designated trip-start code (shared only with the verified rider
  at pickup) from account/payment OTPs (never shared).
- passwords row 863: payment-account appeal replaced with secure
  credential recovery after a suspicious-login lockout via the
  provider's official route; explicitly no bypass, no sharing
  recovery codes. Title changed to match.
- cybersecurity row 990: genetic-test/insurance topic replaced with
  protecting sensitive digital records against unauthorised access,
  consent-based time-limited sharing, revocation and audit log.
  Title changed to match.
- mocktails row 373: transport vs on-site mixing completed — base
  travels mixed and chilled, sparkling water stays sealed, carbonation
  added only at service.
- mocktails row 613: muddling task replaced with seed-milk texture,
  straining and chilled service; complete sentences. Title changed.
- mocktails row 990: curdling premise replaced with fruit-pulp
  settling and sabja seed dispersion; complete closing sentence.
  Title changed.

## Mocktail scan (all 1,025 rows)

Method: (1) every sentence in every body checked for dangling
preposition/conjunction endings; (2) sentence-template inventory —
sentences that are truncated prefixes of a fuller template used
elsewhere in the file; (3) short/truncated opening task sentences;
(4) task/ingredient mismatch checks (muddling, curdled-look,
emulsion, dairy-base-safety, vegan/dairy-free/nut-free/gluten-free/
caffeine-free/Jain/no-ice title claims vs the row's Base ingredients,
caffeine-label sentence vs caffeinated base).

Extra defects found and fixed beyond the 3 named mocktail rows:

- Dangling/truncated closer sentences: 232 rows contained one
  (226 labelled closer-only below; 6 overlapped named/mismatch/
  opening rows). Each was completed to a grammatical sentence of
  similar length so the 25–60-word body gate still passes (full
  canonical completions would have pushed 64+ rows over 60 words —
  the truncation was evidently a word-cap artefact).
  Closer-only row ids: 382, 394, 469, 470, 472, 487, 495, 498, 499, 504, 520, 523, 527, 531, 534, 535, 539, 545, 546, 547, 552, 554, 557, 558, 559, 562, 563, 566, 573, 574, 575, 580, 583, 585, 590, 592, 595, 607, 611, 615, 617, 619, 622, 625, 636, 637, 639, 640, 641, 643, 646, 647, 649, 650, 651, 653, 654, 655, 657, 658, 664, 667, 671, 672, 674, 676, 677, 679, 681, 684, 687, 689, 695, 698, 699, 703, 704, 708, 710, 711, 716, 717, 720, 721, 722, 724, 726, 727, 729, 733, 734, 735, 739, 741, 742, 743, 745, 746, 747, 752, 754, 758, 762, 765, 767, 768, 769, 771, 772, 773, 774, 778, 779, 781, 783, 784, 786, 787, 789, 791, 792, 793, 794, 796, 800, 801, 802, 804, 805, 808, 814, 816, 817, 819, 821, 822, 826, 827, 830, 831, 835, 836, 838, 839, 841, 845, 847, 853, 854, 858, 859, 862, 864, 868, 869, 871, 873, 874, 876, 877, 878, 882, 883, 884, 888, 889, 892, 893, 896, 897, 898, 902, 903, 904, 907, 909, 913, 914, 915, 919, 920, 921, 923, 925, 927, 929, 931, 934, 937, 939, 941, 944, 946, 948, 949, 951, 952, 958, 959, 961, 963, 964, 967, 969, 976, 977, 979, 982, 986, 991, 992, 994, 996, 997, 1004, 1007, 1010, 1014, 1015, 1016, 1018, 1019, 1020, 1021, 1023, 1024
- Truncated opening task sentences (task clause cut off): 12 rows —
  701, 718, 725, 737, 749, 761, 809, 935, 980, 995, 1005, 1022.
  Each opening completed with its title's task.
- Task/ingredient mismatches: 7 rows, retitled and retasked to the
  row's actual ingredients —
  436 dairy-base-safety on dairy-free soda;
  537 curdled-look with no milky base;
  770 curdled-look with no milky base;
  782 emulsion with no creamy/fatty base;
  811 herb/peel muddling with no herb or peel;
  918 dairy-base-safety on dairy-free ice gola;
  989 herb/peel muddling with no herb or peel.
- No other mismatch class fired: vegan/dairy-free/nut-free/
  gluten-free/caffeine-free/Jain/no-ice claims and caffeine labels
  all matched their bases. Terse-but-complete closers (e.g. a short
  complete list sentence) were left unchanged.
- Post-fix rescan: 0 truncated closers remaining, 0 dangling-ending
  sentences remaining (excluding idiomatic complete endings such as
  "the night before", "handing it over", "aim for", "carry over").

Total mocktail rows changed: 248 of 1,025. Other categories: 1 row each.

## Row counts and uniqueness (after repair5)

All four files: 1,025 rows, ids 1–1025 complete, unique titles
1025/1025, unique bodies 1025/1025, bodies within 25–60 words.

## Gates (run locally 2026-12-18 on the repair5 files)

`auto-check-category.py --full-pairwise` (all 15 checks):

- bike-taxi: PASS — pairwise max 0.4909 (837/897, pre-existing), 0 pairs ≥0.50
- passwords: PASS — pairwise max 0.2807 (715/862), 0 pairs ≥0.50
- cybersecurity: PASS — pairwise max 0.1781 (442/996), 0 pairs ≥0.50
- mocktails: PASS — pairwise max 0.2941 (701/761), 0 pairs ≥0.50
  (repair4 mocktails max was 0.3289; completion reduced similarity)

`intent-check.py`:

- bike-taxi: clusters=929 gt3=0 largest=[3,3,3,3,3] PASS (unchanged from repair4)
- passwords: clusters=1025 gt3=0 largest=[1,1,1,1,1] PASS
- cybersecurity: clusters=1025 gt3=0 largest=[1,1,1,1,1] PASS
- mocktails: clusters=1019 gt3=0 largest=[2,2,2,2,2] PASS

## Files and hashes (local prep only)

- bike-taxi.jsonl — sha256 e560db66d52caaddff3e4cbb48c0fed185c3343c68d28b933839b840268dc24c
  git blob 77c8a9e5aea71e6b315001d505bdbd1f94dba95d
- passwords.jsonl — sha256 73e2f425195cfd7e3a4d42e2f6a63d948747628c9c63ab623046e0699374c586
  git blob 77d1de16855e9e4a6516a51090aaad35196aadc4
- cybersecurity.jsonl — sha256 b052bc9b0fed6bb2e218c55762612a912d68ebf535326466e1a6be678d44b7d5
  git blob 43869da2a48a7d3c3b89276ea580ac4c06d7e79f
- mocktails.jsonl — sha256 fc4907790f06ab0bd79633bf9071e439db7a168b0fd84b7e589439c44b5e3c83
  git blob 1a54d45cfa7b95e0476a3e46fd1257b1b6116cf3
- repair5-build.py — the exact build script (reproducible from repair4).

Note: remote `docs/batch0/<cat>/` carries `.md` renders, not the
`.jsonl`; whoever pushes repair5 must regenerate those renders the
same way repair4 did, or push jsonl alongside — not done here.

## Rollback

Repair4 commit e77e70e on `muse/batch0-drafts` is untouched and
remains the rollback point. This prep changed only local files in
this folder; deleting the folder undoes it completely. No swap,
unhide, post or spend was performed.
