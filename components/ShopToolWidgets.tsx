"use client";
import { useState } from "react";
import { copyText } from "@/components/PromptCard";
import {
  GST_RATES,
  addGst,
  afterDiscount,
  breakEven,
  buyGetDiscount,
  emi,
  formatINR,
  marginFrom,
  perUnit,
  percentOff,
  priceForMargin,
  quoteText,
  quoteTotals,
  readAmount,
  removeGst,
  waLink,
  waNumber,
  type GstMode,
} from "@/lib/shop-tools";

// The shop calculators. Plain arithmetic in the browser: nothing typed
// here is saved or sent anywhere.

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 12, fontSize: strong ? 20 : 16, fontWeight: strong ? 800 : 500 }}>
      <span>{label}</span>
      <span>{value}</span>
    </p>
  );
}

function Result({ children }: { children: React.ReactNode }) {
  return (
    <div className="card" aria-live="polite" style={{ maxWidth: 560 }}>
      {children}
    </div>
  );
}

const amountInput = { inputMode: "decimal" as const, autoComplete: "off" };

export function GstCalculator() {
  const [amount, setAmount] = useState("1000");
  const [rate, setRate] = useState("18");
  const [other, setOther] = useState("");
  const [mode, setMode] = useState<"add" | "remove">("add");
  const r = rate === "other" ? readAmount(other) : Number(rate);
  const a = readAmount(amount);
  const res = mode === "add" ? addGst(a, r) : removeGst(a, r);

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="GST calculator" onSubmit={(e) => e.preventDefault()}>
        <div className="chips" role="radiogroup" aria-label="Add or remove GST" style={{ marginTop: 0 }}>
          <button type="button" className="chip-btn" aria-pressed={mode === "add"} onClick={() => setMode("add")}>{mode === "add" ? "✓ " : ""}Add GST to a price</button>
          <button type="button" className="chip-btn" aria-pressed={mode === "remove"} onClick={() => setMode("remove")}>{mode === "remove" ? "✓ " : ""}Remove GST from a total</button>
        </div>
        <label>
          {mode === "add" ? "Price before GST (₹)" : "Total with GST (₹)"}
          <input value={amount} onChange={(e) => setAmount(e.target.value)} {...amountInput} />
        </label>
        <label>
          GST rate
          <select value={rate} onChange={(e) => setRate(e.target.value)}>
            {GST_RATES.map((g) => (
              <option key={g} value={String(g)}>{`${g}%`}</option>
            ))}
            <option value="other">Other rate</option>
          </select>
        </label>
        {rate === "other" && (
          <label>
            Other rate (%)
            <input value={other} onChange={(e) => setOther(e.target.value)} {...amountInput} placeholder="e.g. 3" />
          </label>
        )}
      </form>
      <Result>
        <Row label="Price before GST" value={formatINR(res.base)} />
        <Row label={`GST at ${r}%`} value={formatINR(res.gst)} />
        <Row label={`CGST ${r / 2}% + SGST ${r / 2}%`} value={`${formatINR(res.half)} + ${formatINR(res.half)}`} />
        <Row label="Total" value={formatINR(res.total)} strong />
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          CGST and SGST apply when you sell inside your own state. For a sale to another state, the whole amount is IGST. Check your item&apos;s rate with your accountant.
        </p>
      </Result>
    </div>
  );
}

export function ProfitMarginCalculator() {
  const [cost, setCost] = useState("80");
  const [sell, setSell] = useState("100");
  const [want, setWant] = useState("25");
  const c = readAmount(cost);
  const m = marginFrom(c, readAmount(sell));
  const target = priceForMargin(c, readAmount(want));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Profit margin calculator" onSubmit={(e) => e.preventDefault()}>
        <label>
          Your cost (₹)
          <input value={cost} onChange={(e) => setCost(e.target.value)} {...amountInput} />
        </label>
        <label>
          Your selling price (₹)
          <input value={sell} onChange={(e) => setSell(e.target.value)} {...amountInput} />
        </label>
        <label>
          Margin you want (%)
          <input value={want} onChange={(e) => setWant(e.target.value)} {...amountInput} />
        </label>
      </form>
      <Result>
        <Row label="Profit on each sale" value={formatINR(m.profit)} strong />
        <Row label="Margin (profit ÷ selling price)" value={`${m.margin}%`} />
        <Row label="Markup (profit ÷ cost)" value={`${m.markup}%`} />
        <hr style={{ width: "100%", border: 0, borderTop: "1px solid #ddd", margin: "4px 0" }} />
        <Row label={`Price for a ${readAmount(want)}% margin`} value={target === null ? "Pick a margin under 100%" : formatINR(target)} strong />
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Margin and markup are not the same: a 25% markup gives a 20% margin.</p>
      </Result>
    </div>
  );
}

export function DiscountCalculator() {
  const [price, setPrice] = useState("1500");
  const [pct, setPct] = useState("10");
  const [before, setBefore] = useState("1000");
  const [after, setAfter] = useState("750");
  const [buy, setBuy] = useState("2");
  const [free, setFree] = useState("1");
  const d = afterDiscount(readAmount(price), readAmount(pct));

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div className="grid" style={{ alignItems: "start" }}>
        <form className="f" aria-label="Price after discount" onSubmit={(e) => e.preventDefault()}>
          <h3 style={{ margin: 0 }}>Price after a discount</h3>
          <label>
            Price (₹)
            <input value={price} onChange={(e) => setPrice(e.target.value)} {...amountInput} />
          </label>
          <label>
            Discount (%)
            <input value={pct} onChange={(e) => setPct(e.target.value)} {...amountInput} />
          </label>
        </form>
        <Result>
          <Row label="Offer price" value={formatINR(d.offer)} strong />
          <Row label="Customer saves" value={formatINR(d.saved)} />
        </Result>
      </div>
      <div className="grid" style={{ alignItems: "start" }}>
        <form className="f" aria-label="Percent off between two prices" onSubmit={(e) => e.preventDefault()}>
          <h3 style={{ margin: 0 }}>How much % off is it?</h3>
          <label>
            Old price (₹)
            <input value={before} onChange={(e) => setBefore(e.target.value)} {...amountInput} />
          </label>
          <label>
            New price (₹)
            <input value={after} onChange={(e) => setAfter(e.target.value)} {...amountInput} />
          </label>
        </form>
        <Result>
          <Row label="Discount" value={`${percentOff(readAmount(before), readAmount(after))}% off`} strong />
        </Result>
      </div>
      <div className="grid" style={{ alignItems: "start" }}>
        <form className="f" aria-label="Buy and get free offer" onSubmit={(e) => e.preventDefault()}>
          <h3 style={{ margin: 0 }}>What does &quot;Buy X Get Y free&quot; cost you?</h3>
          <label>
            Customer buys
            <input value={buy} onChange={(e) => setBuy(e.target.value)} inputMode="numeric" />
          </label>
          <label>
            Gets free
            <input value={free} onChange={(e) => setFree(e.target.value)} inputMode="numeric" />
          </label>
        </form>
        <Result>
          <Row label="Same as a discount of" value={`${buyGetDiscount(readAmount(buy), readAmount(free))}%`} strong />
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>If your margin is lower than this number, the offer loses money on each set.</p>
        </Result>
      </div>
    </div>
  );
}

export function WhatsAppLinkMaker() {
  const [number, setNumber] = useState("");
  const [message, setMessage] = useState("Hi, I saw your shop online and want to know more.");
  const [copied, setCopied] = useState(false);
  const link = waLink(number, message);

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="WhatsApp link maker" onSubmit={(e) => e.preventDefault()}>
        <label>
          Your WhatsApp number
          <input value={number} onChange={(e) => { setNumber(e.target.value); setCopied(false); }} inputMode="tel" autoComplete="off" placeholder="10-digit mobile number" />
        </label>
        <label>
          First message customers will see typed for them
          <textarea value={message} onChange={(e) => { setMessage(e.target.value); setCopied(false); }} rows={3} maxLength={500} />
        </label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Indian numbers only for now. Nothing you type is saved or sent.</p>
      </form>
      <Result>
        {link ? (
          <>
            <p style={{ margin: 0, wordBreak: "break-all", fontFamily: "monospace", fontSize: 14 }}>{link}</p>
            <div className="chips" style={{ marginTop: 4 }}>
              <button type="button" className="btn" onClick={() => copyText(link).then(setCopied)}>{copied ? "Copied ✓" : "Copy link"}</button>
              <a className="chip-btn" href={link} target="_blank" rel="noopener noreferrer">Test it</a>
            </div>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>Put it in your Instagram bio, your Google Maps listing or on a poster as a QR code.</p>
          </>
        ) : (
          <p className="muted" style={{ margin: 0 }}>Type your 10-digit mobile number to make the link.</p>
        )}
      </Result>
    </div>
  );
}

export function EmiCalculator() {
  const [amount, setAmount] = useState("100000");
  const [rate, setRate] = useState("12");
  const [months, setMonths] = useState("12");
  const res = emi(readAmount(amount), readAmount(rate), readAmount(months));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="EMI calculator" onSubmit={(e) => e.preventDefault()}>
        <label>
          Loan amount (₹)
          <input value={amount} onChange={(e) => setAmount(e.target.value)} {...amountInput} />
        </label>
        <label>
          Interest rate (% a year)
          <input value={rate} onChange={(e) => setRate(e.target.value)} {...amountInput} />
        </label>
        <label>
          Months to repay
          <input value={months} onChange={(e) => setMonths(e.target.value)} inputMode="numeric" autoComplete="off" />
        </label>
      </form>
      <Result>
        {res ? (
          <>
            <Row label="Monthly EMI" value={formatINR(res.emi)} strong />
            <Row label="Total interest" value={formatINR(res.interest)} />
            <Row label="Total you pay back" value={formatINR(res.total)} />
          </>
        ) : (
          <Row label="Enter an amount and the months" value="" />
        )}
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          This uses the usual reducing-balance method. A lender&apos;s processing fee, insurance or GST on fees are not included, so ask for the full cost in writing.
        </p>
      </Result>
    </div>
  );
}

export function BreakEvenCalculator() {
  const [fixed, setFixed] = useState("30000");
  const [price, setPrice] = useState("100");
  const [cost, setCost] = useState("70");
  const [days, setDays] = useState("26");
  const res = breakEven(readAmount(fixed), readAmount(price), readAmount(cost));
  const d = Math.round(readAmount(days));

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Break-even calculator" onSubmit={(e) => e.preventDefault()}>
        <label>
          Fixed costs a month (₹): rent, salary, power
          <input value={fixed} onChange={(e) => setFixed(e.target.value)} {...amountInput} />
        </label>
        <label>
          Average selling price per item (₹)
          <input value={price} onChange={(e) => setPrice(e.target.value)} {...amountInput} />
        </label>
        <label>
          Your cost per item (₹)
          <input value={cost} onChange={(e) => setCost(e.target.value)} {...amountInput} />
        </label>
        <label>
          Days open a month
          <input value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" autoComplete="off" />
        </label>
      </form>
      <Result>
        {res ? (
          <>
            <Row label="Items to sell a month" value={res.units.toLocaleString("en-IN")} strong />
            {d > 0 && <Row label="About this many a day" value={String(Math.ceil(res.units / d))} />}
            <Row label="Sales needed a month" value={formatINR(res.revenue)} />
            <Row label="Profit on each item" value={formatINR(res.perItem)} />
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>Every sale after this number is profit for the month.</p>
          </>
        ) : (
          <Row label="Your price must be more than your cost per item" value="" />
        )}
      </Result>
    </div>
  );
}

const UNITS = ["kg", "litre", "piece"] as const;

export function PricePerUnitCalculator() {
  const [unit, setUnit] = useState<(typeof UNITS)[number]>("kg");
  const [aPrice, setAPrice] = useState("120");
  const [aQty, setAQty] = useState("0.5");
  const [bPrice, setBPrice] = useState("450");
  const [bQty, setBQty] = useState("2");
  const a = perUnit(readAmount(aPrice), readAmount(aQty));
  const b = perUnit(readAmount(bPrice), readAmount(bQty));
  let verdict = "Enter both packs";
  if (a !== null && b !== null) {
    if (a === b) verdict = "Both cost the same per " + unit;
    else {
      const cheap = a < b ? "Pack A" : "Pack B";
      const saving = Math.round((Math.abs(a - b) / Math.max(a, b)) * 1000) / 10;
      verdict = saving < 0.5 ? `About the same per ${unit} (${cheap} is ${saving}% cheaper)` : `${cheap} is ${saving}% cheaper per ${unit}`;
    }
  }

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Price per unit calculator" onSubmit={(e) => e.preventDefault()}>
        <label>
          Compare by
          <select value={unit} onChange={(e) => setUnit(e.target.value as (typeof UNITS)[number])}>
            {UNITS.map((u) => (
              <option key={u} value={u}>{`per ${u}`}</option>
            ))}
          </select>
        </label>
        <label>
          Pack A price (₹)
          <input value={aPrice} onChange={(e) => setAPrice(e.target.value)} {...amountInput} />
        </label>
        <label>
          {`Pack A size (${unit}, e.g. 0.5)`}
          <input value={aQty} onChange={(e) => setAQty(e.target.value)} {...amountInput} />
        </label>
        <label>
          Pack B price (₹)
          <input value={bPrice} onChange={(e) => setBPrice(e.target.value)} {...amountInput} />
        </label>
        <label>
          {`Pack B size (${unit})`}
          <input value={bQty} onChange={(e) => setBQty(e.target.value)} {...amountInput} />
        </label>
      </form>
      <Result>
        <Row label={`Pack A per ${unit}`} value={a === null ? "-" : formatINR(a)} />
        <Row label={`Pack B per ${unit}`} value={b === null ? "-" : formatINR(b)} />
        <Row label={verdict} value="" strong />
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>For grams or ml, type the size in kg or litres: 500 g is 0.5.</p>
      </Result>
    </div>
  );
}

type ItemRow = { name: string; qty: string; price: string };
const MAX_ITEMS = 10;

export function QuoteMaker() {
  const [shop, setShop] = useState("");
  const [customer, setCustomer] = useState("");
  const [rows, setRows] = useState<ItemRow[]>([
    { name: "Item 1", qty: "2", price: "450" },
    { name: "Item 2", qty: "1", price: "1200" },
    { name: "", qty: "1", price: "" },
  ]);
  const [mode, setMode] = useState<GstMode>("add");
  const [rate, setRate] = useState("18");
  const [valid, setValid] = useState("7");
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState(false);

  const r = readAmount(rate);
  const totals = quoteTotals(
    rows.map((row) => ({ name: row.name, qty: readAmount(row.qty), price: readAmount(row.price) })),
    mode,
    r,
  );
  const text = quoteText({ shop, customer, validDays: readAmount(valid), mode, rate: r, totals });
  const to = waNumber(phone);
  const waHref = `https://wa.me/${to ?? ""}?text=${encodeURIComponent(text)}`;

  const edit = (i: number, key: keyof ItemRow, value: string) => {
    setRows((old) => old.map((row, j) => (j === i ? { ...row, [key]: value } : row)));
    setCopied(false);
  };

  return (
    <div className="grid" style={{ alignItems: "start" }}>
      <form className="f" aria-label="Quote maker" onSubmit={(e) => e.preventDefault()}>
        <label>
          Your shop name
          <input value={shop} onChange={(e) => { setShop(e.target.value); setCopied(false); }} autoComplete="off" maxLength={60} placeholder="e.g. Arun Stores" />
        </label>
        <label>
          Customer name (optional)
          <input value={customer} onChange={(e) => { setCustomer(e.target.value); setCopied(false); }} autoComplete="off" maxLength={60} />
        </label>
        {rows.map((row, i) => (
          <fieldset key={i} style={{ border: 0, padding: 0, margin: 0, display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 8 }}>
            <legend className="muted" style={{ fontSize: 13 }}>{`Item ${i + 1}`}</legend>
            <label>
              Name
              <input value={row.name} onChange={(e) => edit(i, "name", e.target.value)} autoComplete="off" maxLength={60} />
            </label>
            <label>
              Qty
              <input value={row.qty} onChange={(e) => edit(i, "qty", e.target.value)} {...amountInput} />
            </label>
            <label>
              Price (₹)
              <input value={row.price} onChange={(e) => edit(i, "price", e.target.value)} {...amountInput} />
            </label>
          </fieldset>
        ))}
        {rows.length < MAX_ITEMS && (
          <button type="button" className="chip-btn" onClick={() => setRows((old) => [...old, { name: "", qty: "1", price: "" }])}>+ Add item</button>
        )}
        <label>
          GST
          <select value={mode} onChange={(e) => { setMode(e.target.value as GstMode); setCopied(false); }}>
            <option value="add">Add GST to these prices</option>
            <option value="included">Prices already include GST</option>
            <option value="none">No GST</option>
          </select>
        </label>
        {mode !== "none" && (
          <label>
            GST rate (%)
            <input value={rate} onChange={(e) => { setRate(e.target.value); setCopied(false); }} {...amountInput} />
          </label>
        )}
        <label>
          Prices valid for (days, 0 to leave out)
          <input value={valid} onChange={(e) => { setValid(e.target.value); setCopied(false); }} inputMode="numeric" autoComplete="off" />
        </label>
        <label>
          Customer&apos;s WhatsApp number (optional)
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="off" placeholder="10-digit mobile number" />
        </label>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Nothing you type is saved or sent. It stays on your phone until you send it yourself.</p>
      </form>
      <Result>
        <Row label="Total" value={formatINR(totals.total)} strong />
        {mode !== "none" && r > 0 && <Row label={`GST ${r}%`} value={formatINR(totals.gst)} />}
        <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14 }}>{text}</pre>
        <div className="chips" style={{ marginTop: 4 }}>
          <button type="button" className="btn" onClick={() => copyText(text).then(setCopied)}>{copied ? "Copied ✓" : "Copy quote"}</button>
          <a className="chip-btn" href={waHref} target="_blank" rel="noopener noreferrer">{to ? "Send on WhatsApp" : "Open in WhatsApp"}</a>
        </div>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>This is a quote, not a GST tax invoice. Check rates with your accountant.</p>
      </Result>
    </div>
  );
}
