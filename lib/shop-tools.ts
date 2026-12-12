// Free shop calculators that run on the visitor's phone. Nothing typed here
// is sent anywhere: every tool is plain arithmetic in the browser.
//
// Each tool gets its own page (good for search) and a related AI prompt, so
// the calculators lead people into the prompt library.

export type ShopTool = {
  slug: string;
  name: string;
  emoji: string;
  title: string; // page <title>
  description: string; // meta description and card text
  short: string; // one line for the hub
  prompt: { title: string; text: string }; // related AI prompt
};

export const SHOP_TOOLS: ShopTool[] = [
  {
    slug: "gst-calculator",
    name: "GST calculator",
    emoji: "🧾",
    title: "GST Calculator: Add or Remove GST (5%, 18%, 40%)",
    description: "Free GST calculator for shops. Add GST to a price or take it out of a GST-inclusive price, with the CGST and SGST split. Works on your phone, nothing is sent anywhere.",
    short: "Add GST to a price, or take it out of a bill total.",
    prompt: {
      title: "Explain GST on my bill in simple words",
      text: "I run a small shop in India. Explain in simple words how GST works on a bill I give a customer: what CGST, SGST and IGST mean, when each one applies, and what I must print on the bill. Use one example with a price of Rs 1,000 at 18% GST. Keep it short, and tell me which points I should confirm with my accountant.",
    },
  },
  {
    slug: "profit-margin",
    name: "Profit margin calculator",
    emoji: "📈",
    title: "Profit Margin and Markup Calculator for Shops",
    description: "Free profit margin calculator: enter your cost and selling price to see profit, margin and markup, or find the selling price for the margin you want. Works on your phone.",
    short: "See your profit, margin and markup, or the price to charge.",
    prompt: {
      title: "Help me price my products",
      text: "I run a small shop. My cost for [product] is Rs [cost] and nearby shops sell it for about Rs [their price]. Suggest 3 prices I could charge, with the profit and margin for each, and tell me in plain words when each price makes sense (busy season, slow stock, regular customers). Don't suggest anything misleading, like a fake MRP cut.",
    },
  },
  {
    slug: "discount-calculator",
    name: "Discount calculator",
    emoji: "🏷️",
    title: "Discount Calculator: Offer Price, % Off and Buy 2 Get 1",
    description: "Free discount calculator for shop offers: price after a % discount, the % off between two prices, and what a 'Buy 2 Get 1 free' offer really costs you. Works on your phone.",
    short: "Offer price after % off, and what 'Buy 2 Get 1' really costs.",
    prompt: {
      title: "Plan a sale that still makes money",
      text: "I run a small shop selling [what you sell]. My average margin is about [x]%. I want to run an offer this weekend. Compare 3 kinds of offer (a straight % discount, Buy 2 Get 1 free, and a free gift above a bill amount) and tell me which keeps the most profit for me. Then write a short WhatsApp status for the best one. Don't invent prices.",
    },
  },
  {
    slug: "whatsapp-link",
    name: "WhatsApp link maker",
    emoji: "💬",
    title: "WhatsApp Link Maker: Click-to-Chat Link for Your Shop",
    description: "Make a free WhatsApp click-to-chat link for your shop with a ready first message. Put it on Instagram, Google Maps or a poster so customers can message you in one tap.",
    short: "One tap for customers to message your shop on WhatsApp.",
    prompt: {
      title: "Write my WhatsApp quick replies",
      text: "I run [your shop] and customers message me on WhatsApp Business. Write 6 short quick replies I can save: greeting, shop timings, location, price list request, order confirmation, and 'sorry, out of stock'. Friendly, under 40 words each, in [your language]. Leave anything I need to fill in, like timings, in [brackets].",
    },
  },
  {
    slug: "emi-calculator",
    name: "EMI calculator",
    emoji: "🏦",
    title: "EMI Calculator: Monthly EMI and Total Interest on a Loan",
    description: "Free EMI calculator for a shop or business loan. Enter the amount, yearly rate and months to see the monthly EMI, total interest and total you pay back.",
    short: "Monthly EMI and total interest for a loan.",
    prompt: {
      title: "Check if a loan makes sense for my shop",
      text: "I run a small shop. I am thinking of a loan of Rs [amount] at [rate]% a year for [months] months, to [what the money is for]. My shop makes about Rs [monthly profit] profit a month. In plain words, tell me if the EMI is safe for me, what could go wrong, and 5 questions I should ask the lender before I sign. Don't recommend any lender.",
    },
  },
  {
    slug: "break-even",
    name: "Break-even calculator",
    emoji: "⚖️",
    title: "Break-Even Calculator: Sales Needed to Cover Your Costs",
    description: "Free break-even calculator for shops. Enter your monthly costs, selling price and cost per item to see how many sales a month and a day cover your costs.",
    short: "How many sales a month cover your rent and costs.",
    prompt: {
      title: "Help me reach break-even sooner",
      text: "I run a small shop. My fixed costs are about Rs [amount] a month (rent, salary, power). I sell about [number] items a day at an average profit of Rs [profit] per item. Give me 6 practical ideas to reach break-even sooner, split into: sell more, earn more per sale, and cut costs. Keep each idea to one line and realistic for a small Indian shop.",
    },
  },
  {
    slug: "price-per-unit",
    name: "Price per unit calculator",
    emoji: "🛒",
    title: "Price Per Unit Calculator: Compare Pack Sizes per kg or litre",
    description: "Free price per unit calculator. Compare two pack sizes and see which is cheaper per kg, litre or piece, for buying stock or setting your own pack prices.",
    short: "Which pack is cheaper per kg, litre or piece.",
    prompt: {
      title: "Plan my pack sizes and prices",
      text: "I run a small shop selling [product]. I buy it at Rs [cost] per [kg/litre/piece]. Suggest 3 pack sizes I could sell (small, medium, large) with a price for each, so the bigger pack is better value for the customer but I still keep at least [x]% margin on every pack. Show the price per unit for each.",
    },
  },
  {
    slug: "quote-maker",
    name: "WhatsApp quote maker",
    emoji: "📝",
    title: "WhatsApp Quote Maker: Send a Price Quote with GST Total",
    description: "Free quote maker for shops: add items, quantity and price, pick GST, and get a neat price quote with the total to copy or send on WhatsApp. Nothing is saved.",
    short: "A neat price quote with GST total, ready for WhatsApp.",
    prompt: {
      title: "Write a polite follow-up on my quote",
      text: "I run [your shop]. Two days ago I sent a customer a price quote for [items] totalling Rs [amount] on WhatsApp, and they have not replied. Write 3 short, polite follow-up messages in [your language]: one friendly check-in, one that mentions stock may run out, and one that offers to answer questions. Under 40 words each. Don't invent discounts.",
    },
  },
];

export function toolBySlug(slug: string): ShopTool | undefined {
  return SHOP_TOOLS.find((t) => t.slug === slug);
}

// GST rates since 22 September 2025. Other rates (for example on gold) can be
// typed into the "other rate" box.
export const GST_RATES = [5, 18, 40] as const;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// Reads a typed amount: keeps digits and one dot, ignores commas and ₹.
export function readAmount(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export type GstResult = { base: number; gst: number; total: number; half: number };

export function addGst(price: number, rate: number): GstResult {
  const gst = round2((price * rate) / 100);
  return { base: round2(price), gst, total: round2(price + gst), half: round2(gst / 2) };
}

export function removeGst(total: number, rate: number): GstResult {
  const base = round2((total * 100) / (100 + rate));
  const gst = round2(total - base);
  return { base, gst, total: round2(total), half: round2(gst / 2) };
}

export type MarginResult = { profit: number; margin: number; markup: number };

export function marginFrom(cost: number, sell: number): MarginResult {
  const profit = round2(sell - cost);
  return {
    profit,
    margin: sell > 0 ? round2((profit / sell) * 100) : 0,
    markup: cost > 0 ? round2((profit / cost) * 100) : 0,
  };
}

// Selling price that gives the wanted margin (on the selling price).
export function priceForMargin(cost: number, marginPct: number): number | null {
  if (marginPct >= 100 || marginPct < 0) return null;
  return round2(cost / (1 - marginPct / 100));
}

export function afterDiscount(price: number, pct: number): { offer: number; saved: number } {
  const p = Math.min(Math.max(pct, 0), 100);
  const saved = round2((price * p) / 100);
  return { offer: round2(price - saved), saved };
}

export function percentOff(before: number, after: number): number {
  if (before <= 0) return 0;
  return round2(((before - after) / before) * 100);
}

// "Buy X get Y free": the share of goods given away.
export function buyGetDiscount(buy: number, free: number): number {
  if (buy <= 0 || free < 0) return 0;
  return round2((free / (buy + free)) * 100);
}

// Indian digit grouping without relying on the runtime's locale data.
export function formatINR(n: number): string {
  const neg = n < 0;
  const [whole, frac] = Math.abs(round2(n)).toFixed(2).split(".");
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  const grouped = rest ? `${rest},${last3}` : last3;
  return `${neg ? "-" : ""}₹${grouped}${frac === "00" ? "" : `.${frac}`}`;
}

// Keeps the digits of an Indian mobile number; adds 91 for a 10-digit one.
export function waNumber(value: string): string | null {
  const digits = value.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return null;
}

export function waLink(number: string, message: string): string | null {
  const n = waNumber(number);
  if (!n) return null;
  const text = message.replace(/\s+$/g, "").slice(0, 500);
  return text ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/${n}`;
}

// Monthly instalment on a loan with yearly interest, reducing balance.
export type EmiResult = { emi: number; interest: number; total: number };

export function emi(principal: number, yearlyRate: number, months: number): EmiResult | null {
  const n = Math.round(months);
  if (principal <= 0 || n <= 0 || yearlyRate < 0) return null;
  const r = yearlyRate / 12 / 100;
  const raw = r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const e = round2(raw);
  const total = round2(raw * n);
  return { emi: e, interest: round2(total - principal), total };
}

// Items to sell to cover fixed costs. Null when each sale makes no profit.
export function breakEven(fixed: number, price: number, cost: number): { perItem: number; units: number; revenue: number } | null {
  const perItem = round2(price - cost);
  if (perItem <= 0) return null;
  const units = Math.ceil(fixed / perItem - 1e-9);
  return { perItem, units, revenue: round2(units * price) };
}

// Price for one unit of a pack (per kg, litre, piece...).
export function perUnit(price: number, qty: number): number | null {
  if (qty <= 0) return null;
  return round2(price / qty);
}

// A price quote: item lines, GST and a WhatsApp-ready text.
export type QuoteItem = { name: string; qty: number; price: number };
export type GstMode = "none" | "add" | "included";
export type QuoteTotals = { lines: { name: string; qty: number; price: number; amount: number }[]; subtotal: number; gst: number; total: number };

export function quoteTotals(items: QuoteItem[], mode: GstMode, rate: number): QuoteTotals {
  const lines = items
    .filter((i) => i.name.trim() && i.qty > 0 && i.price >= 0)
    .map((i) => ({ name: i.name.trim(), qty: i.qty, price: round2(i.price), amount: round2(i.qty * i.price) }));
  const sum = round2(lines.reduce((t, l) => t + l.amount, 0));
  if (mode === "add" && rate > 0) {
    const g = addGst(sum, rate);
    return { lines, subtotal: g.base, gst: g.gst, total: g.total };
  }
  if (mode === "included" && rate > 0) {
    const g = removeGst(sum, rate);
    return { lines, subtotal: g.base, gst: g.gst, total: g.total };
  }
  return { lines, subtotal: sum, gst: 0, total: sum };
}

export function quoteText(opts: { shop: string; customer: string; validDays: number; mode: GstMode; rate: number; totals: QuoteTotals }): string {
  const { shop, customer, validDays, mode, rate, totals } = opts;
  const out: string[] = [];
  out.push(`*Price quote${shop.trim() ? ` from ${shop.trim()}` : ""}*`);
  if (customer.trim()) out.push(`For: ${customer.trim()}`);
  out.push("");
  totals.lines.forEach((l, i) => {
    out.push(`${i + 1}. ${l.name}: ${l.qty} x ${formatINR(l.price)} = ${formatINR(l.amount)}`);
  });
  out.push("");
  if (mode === "add" && rate > 0) {
    out.push(`Subtotal: ${formatINR(totals.subtotal)}`);
    out.push(`GST ${rate}%: ${formatINR(totals.gst)}`);
  }
  out.push(`*Total: ${formatINR(totals.total)}*${mode === "included" && rate > 0 ? ` (includes GST ${rate}%: ${formatINR(totals.gst)})` : ""}`);
  if (validDays > 0) out.push(`Prices valid for ${Math.round(validDays)} day${Math.round(validDays) === 1 ? "" : "s"}.`);
  return out.join("\n");
}
