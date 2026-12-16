# Mission 10.5M — full offline structural audit summary (15–16 Dec 2026)

Snapshot basis: 11 Dec 2026 corpus, 10,201 categories × 1,025 = 10,456,025 rows. Method/threshold/normalization: METHOD.md. Cost ₹0, no production scan/mutation.

## Headline (exact on snapshot, near-dup = verified-pair lower bound)

- Exact duplicates within category: **0**. Global exact-duplicate rows: **859** across 7 categories (yakshagana 556).
- Empty 0; under 25 words 0; over 60 words 11,881.
- Near-duplicate pairs J≥0.50 (category-local): **15,225,259**; 0.40–0.50: 4,216,789.
- **Unique affected rows (in ≥1 pair J≥0.50): 858,115** = 8.21% of audited rows, across 1,082 categories. Recomputed pair total matches original exactly (15,225,259), 0 mismatched categories.
- Bimodal: 9,119 categories (89.4%) zero pairs ≥0.50; 837 categories >1,000 pairs; 291 categories have ≥1,000 affected rows, 869 have ≥500; none has all 1,025 affected (max 1,000).
- First-25 opening share mean 0.163; 922 categories >0.50.
- Structural ≠ semantic; no A–G classification claimed. Affected ≠ delete.

## Worst 100 by pairs ≥0.50 (with unique affected rows)

| Rank | Category | Pairs ≥0.50 | Pairs 0.40–0.50 | Max J | First-25 share | Affected rows | Affected % |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | bike-taxi | 197,793 | 0 | 0.811 | 1.0 | 1,000 | 97.6% |
| 2 | passwords | 104,513 | 0 | 0.94 | 1.0 | 1,000 | 97.6% |
| 3 | cybersecurity | 104,232 | 0 | 0.92 | 1.0 | 1,000 | 97.6% |
| 4 | internet-basics | 102,111 | 1,422 | 0.891 | 1.0 | 1,000 | 97.6% |
| 5 | mocktails | 95,275 | 1,509 | 1.0 | 0.92 | 1,000 | 97.6% |
| 6 | kashi | 75,730 | 16,722 | 0.861 | 0.6 | 999 | 97.5% |
| 7 | sabarimala | 70,243 | 21,332 | 0.833 | 0.6 | 998 | 97.4% |
| 8 | wifi | 66,713 | 30,469 | 0.905 | 1.0 | 1,000 | 97.6% |
| 9 | vehicle-fitness | 57,834 | 0 | 0.831 | 1.0 | 1,000 | 97.6% |
| 10 | pollution-certificate | 56,879 | 0 | 0.833 | 1.0 | 990 | 96.6% |
| 11 | spirituality | 55,681 | 0 | 0.913 | 0.08 | 1,000 | 97.6% |
| 12 | saving-money | 54,347 | 0 | 0.821 | 1.0 | 1,000 | 97.6% |
| 13 | insurance | 53,925 | 215 | 0.921 | 0.16 | 997 | 97.3% |
| 14 | tigers | 53,572 | 33,476 | 1.0 | 1.0 | 993 | 96.9% |
| 15 | naga-cuisine | 52,025 | 0 | 0.821 | 0.92 | 999 | 97.5% |
| 16 | konkan-cuisine | 52,024 | 0 | 0.814 | 0.76 | 1,000 | 97.6% |
| 17 | carpentry | 52,012 | 0 | 0.839 | 1.0 | 1,000 | 97.6% |
| 18 | electrical-work | 52,007 | 0 | 0.833 | 1.0 | 1,000 | 97.6% |
| 19 | franchise | 52,002 | 0 | 0.929 | 0.68 | 1,000 | 97.6% |
| 20 | import-export | 51,988 | 0 | 0.911 | 0.8 | 1,000 | 97.6% |
| 21 | juggling | 51,838 | 0 | 1.0 | 0.72 | 998 | 97.4% |
| 22 | astronomy | 51,718 | 0 | 0.93 | 0.72 | 1,000 | 97.6% |
| 23 | car-pooling | 51,635 | 19,962 | 0.811 | 1.0 | 1,000 | 97.6% |
| 24 | zumba | 51,603 | 0 | 1.0 | 0.88 | 998 | 97.4% |
| 25 | guitar | 51,150 | 2,724 | 0.912 | 0.0 | 1,000 | 97.6% |
| 26 | pan-card | 50,682 | 863 | 0.85 | 0.72 | 1,000 | 97.6% |
| 27 | meditation | 50,253 | 0 | 0.909 | 0.0 | 989 | 96.5% |
| 28 | grandparents | 49,672 | 1,041 | 0.782 | 0.8 | 999 | 97.5% |
| 29 | christmas | 49,599 | 0 | 0.878 | 0.56 | 1,000 | 97.6% |
| 30 | adoption | 49,397 | 1,386 | 0.87 | 0.88 | 999 | 97.5% |
| 31 | elephants | 47,966 | 26,726 | 1.0 | 1.0 | 991 | 96.7% |
| 32 | lego-building | 47,232 | 0 | 0.8 | 1.0 | 1,000 | 97.6% |
| 33 | miniature-art | 47,075 | 0 | 0.82 | 1.0 | 1,000 | 97.6% |
| 34 | eye-donation | 44,525 | 613 | 1.0 | 0.48 | 998 | 97.4% |
| 35 | hair-donation | 44,349 | 1,440 | 1.0 | 0.48 | 999 | 97.5% |
| 36 | pune-travel | 44,029 | 26,169 | 0.808 | 1.0 | 1,000 | 97.6% |
| 37 | innovation | 43,254 | 0 | 0.783 | 1.0 | 1,000 | 97.6% |
| 38 | trekking | 43,229 | 0 | 0.808 | 1.0 | 1,000 | 97.6% |
| 39 | geography | 43,214 | 0 | 0.902 | 0.88 | 1,000 | 97.6% |
| 40 | sleep | 43,167 | 0 | 1.0 | 0.92 | 1,000 | 97.6% |
| 41 | camping | 43,153 | 0 | 0.811 | 1.0 | 1,000 | 97.6% |
| 42 | diabetes | 43,152 | 0 | 0.922 | 0.92 | 1,000 | 97.6% |
| 43 | road-trips | 43,060 | 0 | 0.808 | 1.0 | 999 | 97.5% |
| 44 | startup | 43,003 | 0 | 0.8 | 1.0 | 999 | 97.5% |
| 45 | siblings | 42,829 | 0 | 1.0 | 1.0 | 1,000 | 97.6% |
| 46 | civics | 42,828 | 1 | 0.915 | 0.8 | 999 | 97.5% |
| 47 | friendship | 42,789 | 1 | 1.0 | 1.0 | 997 | 97.3% |
| 48 | holi | 42,590 | 0 | 0.891 | 0.64 | 993 | 96.9% |
| 49 | mathura-vrindavan | 42,573 | 0 | 0.902 | 0.92 | 993 | 96.9% |
| 50 | ayodhya | 42,547 | 0 | 0.905 | 0.92 | 993 | 96.9% |
| 51 | hyderabadi-cuisine | 41,845 | 642 | 0.889 | 0.92 | 1,000 | 97.6% |
| 52 | awadhi-cuisine | 41,329 | 1,223 | 0.889 | 0.84 | 1,000 | 97.6% |
| 53 | ahmedabad-travel | 41,108 | 26,734 | 0.83 | 1.0 | 1,000 | 97.6% |
| 54 | zoom | 40,943 | 742 | 0.85 | 0.72 | 1,000 | 97.6% |
| 55 | instagram | 40,189 | 2,371 | 0.872 | 0.68 | 999 | 97.5% |
| 56 | moving-house | 39,865 | 0 | 0.881 | 0.88 | 1,000 | 97.6% |
| 57 | assamese-cuisine | 39,734 | 0 | 0.841 | 0.88 | 1,000 | 97.6% |
| 58 | child-health | 39,620 | 0 | 0.871 | 0.8 | 1,000 | 97.6% |
| 59 | mutual-funds | 39,488 | 1,899 | 0.882 | 0.44 | 1,000 | 97.6% |
| 60 | eye-care | 39,446 | 0 | 0.875 | 0.8 | 998 | 97.4% |
| 61 | pool | 39,227 | 6 | 0.878 | 0.88 | 1,000 | 97.6% |
| 62 | darts | 39,151 | 78 | 0.909 | 0.88 | 994 | 97.0% |
| 63 | fixed-deposits | 38,570 | 3,627 | 0.927 | 0.4 | 1,000 | 97.6% |
| 64 | invitation-designs | 38,562 | 131,220 | 0.791 | 1.0 | 1,000 | 97.6% |
| 65 | upi-payments | 37,717 | 0 | 0.921 | 0.76 | 999 | 97.5% |
| 66 | spanish-cuisine | 36,988 | 0 | 0.818 | 0.8 | 1,000 | 97.6% |
| 67 | french-cuisine | 36,977 | 0 | 0.827 | 0.8 | 1,000 | 97.6% |
| 68 | phad-painting | 36,891 | 14 | 0.864 | 0.36 | 1,000 | 97.6% |
| 69 | beaches | 36,765 | 5,643 | 0.828 | 1.0 | 955 | 93.2% |
| 70 | gond-art | 36,713 | 0 | 0.86 | 0.4 | 1,000 | 97.6% |
| 71 | road-signs | 36,623 | 1,750 | 0.847 | 0.72 | 1,000 | 97.6% |
| 72 | dinner-ideas | 36,610 | 0 | 0.815 | 0.88 | 1,000 | 97.6% |
| 73 | party-food | 36,507 | 0 | 0.824 | 1.0 | 1,000 | 97.6% |
| 74 | sri-lanka-travel | 36,496 | 0 | 1.0 | 1.0 | 991 | 96.7% |
| 75 | vietnam-travel | 36,396 | 0 | 1.0 | 1.0 | 991 | 96.7% |
| 76 | supplements | 36,141 | 1,484 | 0.88 | 1.0 | 1,000 | 97.6% |
| 77 | rti | 35,987 | 599 | 0.815 | 0.76 | 1,000 | 97.6% |
| 78 | bihari-cuisine | 35,928 | 1,361 | 0.841 | 0.88 | 970 | 94.6% |
| 79 | telegram | 35,492 | 2,837 | 0.911 | 0.84 | 1,000 | 97.6% |
| 80 | joint-family | 35,487 | 5,125 | 0.774 | 0.76 | 999 | 97.5% |
| 81 | live-in | 35,248 | 5,309 | 0.804 | 0.76 | 997 | 97.3% |
| 82 | photo-editing | 34,991 | 6,081 | 0.704 | 0.84 | 995 | 97.1% |
| 83 | report-writing | 34,509 | 0 | 0.865 | 0.56 | 1,000 | 97.6% |
| 84 | ice-skating | 34,506 | 0 | 0.926 | 0.56 | 1,000 | 97.6% |
| 85 | surfing | 34,475 | 0 | 0.925 | 0.56 | 1,000 | 97.6% |
| 86 | paneer | 34,473 | 0 | 0.902 | 0.68 | 1,000 | 97.6% |
| 87 | diorama | 34,466 | 0 | 0.864 | 0.72 | 1,000 | 97.6% |
| 88 | eggs | 34,464 | 0 | 0.902 | 0.64 | 1,000 | 97.6% |
| 89 | maharashtrian-cuisine | 34,458 | 0 | 0.892 | 0.64 | 1,000 | 97.6% |
| 90 | deserts | 34,456 | 0 | 0.911 | 0.64 | 1,000 | 97.6% |
| 91 | bullet-journal | 34,432 | 0 | 0.8 | 0.8 | 1,000 | 97.6% |
| 92 | scooter | 34,425 | 0 | 0.878 | 0.56 | 1,000 | 97.6% |
| 93 | cng | 34,424 | 0 | 0.868 | 0.56 | 1,000 | 97.6% |
| 94 | bridal-shower | 34,420 | 0 | 0.831 | 0.56 | 999 | 97.5% |
| 95 | chaat | 34,415 | 0 | 0.919 | 0.64 | 1,000 | 97.6% |
| 96 | goan-cuisine | 34,413 | 0 | 0.919 | 0.8 | 999 | 97.5% |
| 97 | canva | 34,389 | 0 | 0.846 | 0.64 | 1,000 | 97.6% |
| 98 | bachelor-party | 34,376 | 0 | 0.831 | 0.56 | 999 | 97.5% |
| 99 | child-dental | 34,360 | 0 | 0.922 | 0.72 | 1,000 | 97.6% |
| 100 | google-sheets | 34,357 | 0 | 0.857 | 0.48 | 1,000 | 97.6% |

Machine-readable: summary.json, affected-summary.json, affected-rows.jsonl (1,082 categories), worst100.json/csv, benchmark-10cat.json.
