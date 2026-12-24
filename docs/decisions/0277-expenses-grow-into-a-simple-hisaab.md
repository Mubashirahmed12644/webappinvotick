# 0277 — Kharchon wala module barh kar saada hisaab kitaab banega

**Tareekh:** 2026-12-24. **Owner:** "isi tarteeb se chalo" (voice). Release is kaam par nahi rukegi.

**Maqsad:** kis se lena hai, kis ko dena hai, cash kitna, bank mein kitna. User ko debit-credit jaisa koi lafz nahi.

**Rad kiya:** naya alag accounting module; is release mein shamil karna.

## Aaj kya bana hua hai
Kharcha (tareekh, supplier, category, raqam, tax, note, raseed photo), list filter/sort/jama/multi-delete,
dashboard par aamdani banam kharcha, server sync, web par expenses, customer ledger (lena).

## Qadam
| # | Kaam | Kahan haath lagega | Note |
|--|--|--|--|
| 1 | Entry aasaan: supplier marzi par, apni category | app (web baad mein) | server supplier laazmi mangta hai, is liye khali ho to app "General" supplier khud laga de; server nahi badalta. Purani app anjaan category ko "Other" dikhati hai aur edit kare to naam mit sakta hai |
| 2 | Cash aur Bank: shuru ki raqam, har payment aur kharche par "kahan se / kahan" | app + server + web | naya data, sirf additive migration; purana data "nahi bataya" rahega. Cash book ke liye apna paisa dalna, nikalna aur cash se bank jama bhi chahiye, warna balance asal se nahi milega |
| 3 | Udhaar kharcha (Paid / Udhaar), supplier ledger | app + server + web | customer ledger jaisa |
| 4 | Ek screen: Lene, Dene, Cash, Bank | app + web | |

## Har qadam ke saath
Pehle mobile tasveer (owner dekhe), phir code; naapne ka hisaab panel par (constitution 7.10); paise ka hisaab Tier 1.

## Abhi khula
Har qadam ke number aur expectation; Tools se bahar laana hai ya nahi.

## Badlao 2026-12-24 (owner, voice): pehle cash book, mojooda data se
- **Aaya:** customer se mili payments (receipts, advance samet; delete ki hui nahi). **Gaya:** kharche. Purchase invoice app mein nahi, abhi woh bhi kharcha hi likha jayega.
- Koi nayi entry, naya table ya server badlao nahi: sirf ek screen jo mojooda data padhti hai.
- Udhaar (lena/dena qarz) alag nauiyat ka hai, is mein shamil nahi.
- Shuru ki raqam aur apna paisa abhi nahi, is liye screen "aaya / gaya / bacha" kahegi, "cash in hand" nahi.
- Har currency ka jama alag.
- Ab tarteeb: **cash book → entry aasaan → Cash/Bank → udhaar → ek screen.**

## Badlao 2026-12-24 raat (owner, voice): expense form aur Payables

- **Pehle design, manzoori, phir code.** Playable mockup par owner haan kare to app, server, web.
- Expense form **invoice banane wale pattern** par: business (badal sakte hain), tareekh, expense number (khud), slip/reference number; category; supplier; raqam; neeche **Udhaar (default)** ya **Paid**. Paid par mode of payment, poori ya kuch raqam. Udhaar ke liye asli supplier naam; "Cash purchase" sirf poori ada par.
- **Tools mein Payables** Cash Book ke saath. Alag Receivables screen nahi (Ledgers dikhata hai).
- Is se oopar ka "Udhaar is mein shamil nahi" aur qadam 2 aur 3 ki alag tarteeb badalti hai: paid/udhaar, mode aur Payables ek saath, cash book ke baad. Naya data: sirf additive migration; purane kharche "ada shuda" gine jate hain (cash book bhi abhi yahi karti hai).
- **Wazan:** default udhaar hone se "Paid" bhoolne par kharcha "dena" mein chala jayega; Save button saaf likhega ke kya save ho raha hai.

## Badlao 2026-12-24 raat (owner, voice): slip ki photo aur had

- Abhi: slip ki photo attach ho kar server par, alag folder, pakki had; user ke record ke liye. **Scan/OCR baad mein** (UI badlegi), Premium ke saath, ek do dafa muft.
- **Muft user (guest samet) 10 slips tak**, is se zyada Premium. Ginti configuration se badlegi (10 se 15). Pehle se chadhi hui slip kabhi nahi hategi.
- Slips se "seekhna" (model behtar karna) tabhi jab user ki ijazat aur privacy policy mein line ho; abhi koi learning nahi.
