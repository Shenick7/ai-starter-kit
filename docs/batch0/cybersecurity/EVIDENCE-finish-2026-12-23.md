# Cybersecurity Batch0 finish — evidence (23 Dec 2026, offline)

Scope: `cybersecurity-replacement-1025.md` only. No swap/unhide/merge/delete/push/post. Header converted to all-free: single `## Prompts (1-1025)`, status states all 1,025 prompts free under CC BY 4.0 (founder decision 21 Dec 2026); Free/Paid split and 25/1,000 labels removed. Numbers/order kept, 1,025 rows.

Method: read all 1,025 titles; TF-IDF cosine over title+body to surface candidate pairs (183 pairs >0.27 inspected against bodies), plus manual title scan for same-intent pairs with different wording. Genuine duplicate = same task, new wording. Same topic with a different task (prevention vs response, general vs product-specific controls, different service/utility, different audience) was kept and is listed below. Claude Duet first pass (Issue #130 comment 7977164446) flagged 7 same-intent candidates for cybersecurity; this scan found more — 21 groups rewritten, one side each, to distinct category-native defensive intents (no hacking instructions; legitimate recovery/reporting only).

## Groups found and rows rewritten (21)

| Kept row | Rewritten row | Old title (rewritten side) | New intent |
|---|---|---|---|
| 64 Phone Theft and Banking App Exposure | 893 | Phone Snatched While Unlocked Response | Phone Insurance Claim Document Checks |
| 136 Train Ticket Agent Frauds | 945 | Train Ticket Waitlist and Tatkal Agent Fraud | FASTag Closure After Selling a Vehicle |
| 232 Calendar Invitation Scams | 1020 | Calendar Invitation Malware Attachment Checks | Telegram Bot and Mini-App Permission Checks |
| 71 Email Forwarding Rules Audit | 1019 | Email Forwarding Rule Attack Detection | Browser Password Export File Handling |
| 159 Fitness App Route Privacy | 800 | Fitness Route Privacy Near Home Address | UPI New-Payee Limits and Cooling Periods |
| 24 Verify a Voice That Sounds Like Family | 630 | Voice Clone Grandparent Emergency Calls | Voice OTP and IVR PIN Entry in Public |
| 300 Mental Health App Privacy Choices | 603 | Mental Health Therapy Platform Privacy | AIS and TIS Statement Review for Unknown Entries |
| 478 ERP Vendor Master Bank Detail Changes (also 50) | 828 | Vendor Bank Detail Change Callback Verification | Credit Card Add-On Holder Spending Controls |
| 239 Airline Miles Theft Prevention | 730 | Airline Frequent Flyer Account Audits | Joint Account Alerts for Both Holders |
| 242 Smart Meter and Utility App Data | 452 | Smart Meter Data and Usage Pattern Privacy | Property Encumbrance Certificate Verification |
| 510 Call Centre Screen Recording Consent | 697 | Call Recording Consent and Storage | Fake Bank Statement Requests for Loan Applications |
| 133 Event Ticket Resale Scams | 645 | Concert Ticket Platinum Resale Verification | Vehicle RC Transfer Online Fraud Checks |
| 31 Loan Apps and Harassment Risks | 859 | Personal Loan App Permission and Contact Access | Aadhaar Face Authentication Consent Checks |
| 276 Astrology and Remedy Payment Scams | 590 | Astrology Remedy Upselling and Fear Tactics | DigiLocker Licence Presentation at Traffic Stops |
| 240 Hotel Loyalty and Timeshare Scams | 639 | Timeshare Membership Resale and Exit Scams | EPFO Joint Declaration Document Sharing |
| 199 Import Customs Clearance Frauds | 879 | Import Duty Payment and Clearing Agent Fraud | Housing Society Share Certificate Transfer Checks |
| 266 Pet Adoption and Sale Scams | 615 | Pet Breeder Puppy Sale Verification | Bank Locker Nominee and Access Register Checks |
| 103 Rental Car Bluetooth Data Cleanup | 433 | Car Infotainment Account and Phone Pairing | Net Banking Beneficiary Name Mismatch Warnings |
| 773 Passport Copy Risks for SIM Registration | 1012 | International SIM Registration Document Safety | Bank OTP Access While Travelling Abroad |
| 430 Biometric Attendance Device Data Retention | 706 | Face Recognition Attendance Consent at Work | Workplace CCTV Monitoring Notice Checks |
| 145 Doxxing Response Plan | 918 | Doxxing of Home Address Response | Courier Delivery OTP at the Doorstep |

## High-similarity pairs inspected and kept as distinct tasks (examples)

- Prevention/setup vs incident response: 491/954 gym biometric, 503/955 fleet GPS, 487/956 warehouse, 357/936 Aadhaar biometric, 80/937 PAN misuse, 143/917 stalkerware, 155/710 CCTV footage, 788/892 wallet/card abroad, 17/933 SIM swap vs ported-number recovery.
- General vs product/service-specific: 18/375/376 router, 59/439/799 voice assistants, 399/810/946 baby monitor, 122/544 email authentication, 67/320 passkeys, 120/529 WordPress, 201/882 digital signature, 226/686 location history, 54/556/836 employee exit, 163/164/753 children's photos, 95/742 free game currency, 14/236/1021 QR codes, 136/577 train agent fraud vs PNR-sharing privacy, 697/778 refusing forged statements vs sharing statements safely.
- Different service/utility/audience: 28/608 electricity vs gas disconnection, 353/579 passport vs visa appointment slots, 42/327/638 FASTag vs e-challan vs toll notices, 272/766 school admission agents vs document upload, 178/809 internship offers vs stipend process, 318/616 reward theft vs expiry calls, 177/593 scholarship applications vs DBT messages, 379/979 chit auction records vs online chit platform joining, 270/407 water purifier service scams vs service-app data, 322/461 metro auto-recharge controls vs fake recharge sites.

## Gates (run 23 Dec 2026 on the finished file)

- Rows: 1,025; IDs 1–1025 in order: PASS.
- Unique titles: 1,025/1,025. Unique bodies: 1,025/1,025.
- Empty rows: 0. Shortest body: 200 chars; no body under 120 chars; every body ends with sentence punctuation (no truncation).
- Full pairwise body Jaccard (lowercase alphanumeric tokens, stopwords retained, all 524,800 pairs): pairs ≥0.50 = 0; pairs ≥0.40 = 1 (653/824, 0.4098, pre-existing, distinct topics: self-publishing vanity press vs dividend searches); maximum = 0.4098.
- Title+body Jaccard pairs ≥0.50 = 0 (was 4 before this finish).
- Rewritten rows' nearest neighbour (body Jaccard): 433→252 (0.1644), 452→568 (0.1884), 590→282 (0.1818), 603→41 (0.1967), 615→92 (0.2000), 630→2 (0.2069), 639→349 (0.1733), 645→879 (0.2105), 697→893 (0.1912), 706→57 (0.1429), 730→312 (0.1912), 800→307 (0.1944), 828→1022 (0.1781), 859→79 (0.2203), 879→645 (0.2105), 893→620 (0.2083), 918→1020 (0.1857), 945→615 (0.1935), 1012→100 (0.2029), 1019→5 (0.1552), 1020→918 (0.1857). All well under 0.50; no rewritten row duplicates an existing intent.

Done: 21 same-intent groups differentiated, all-free header, gates pass. Waiting on founder: nothing for this offline draft; swap/unhide remains a separate reserved decision after QA. Risks: semantic judgement on kept pairs (listed above) is mine, not Claude's verdict — QA may still flag some; the 653/824 body pair at 0.4098 is the only pair ≥0.40 and is topically distinct.
