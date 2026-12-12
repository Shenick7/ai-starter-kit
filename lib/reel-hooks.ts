// Reel hooks for shops: the opening line of a short video or post, the part
// that decides whether someone keeps watching. A hand-written list grouped by
// type of business, a short guide to the kinds of hook, and a "hook maker"
// that builds a prompt for the visitor's own shop.
//
// Everything here is our own wording. We show no view counts: we have not
// measured these lines, so we do not claim numbers for them. The maker runs
// in the browser and sends nothing anywhere.

export type HookStyle = { id: string; name: string; how: string };
export type HookGroup = { id: string; name: string; emoji: string; hooks: { text: string; style: string }[] };
export type HookInput = {
  shopName: string;
  sells: string;
  town: string;
  format: string; // FORMATS id
  language: string; // one of HOOK_LANGUAGES
};

export const HOOK_FIELD_MAX = 120;

// The kinds of opening line. Each hook in a group names one of these ids.
export const HOOK_STYLES: HookStyle[] = [
  { id: "question", name: "Ask a question", how: "Ask something your customer is already wondering, so they stay for the answer." },
  { id: "mistake", name: "Name a mistake", how: "Point out a common mistake people make when they buy what you sell." },
  { id: "number", name: "Give a number", how: "Promise a short list: 3 tips, 5 colours, 1 rule. People like to count along." },
  { id: "before-after", name: "Show before and after", how: "Start on the 'before', so they wait to see the 'after'." },
  { id: "behind", name: "Take them behind the counter", how: "Show something customers never get to see: the kitchen, the stock room, the work." },
  { id: "local", name: "Speak to your town", how: "Name your town or area, so local people feel the video is for them." },
  { id: "price", name: "Answer the price question", how: "Say what something costs, or what it costs to get it wrong." },
];

export const HOOK_GROUPS: HookGroup[] = [
  {
    id: "clothing",
    name: "Clothing and saree shops",
    emoji: "👗",
    hooks: [
      { text: "Three saree colours that look good on almost everyone.", style: "number" },
      { text: "Don't buy a wedding saree before you check this one thing.", style: "mistake" },
      { text: "This is how 6 yards of silk becomes a bridal look in 2 minutes.", style: "before-after" },
      { text: "What does a real Kanchipuram silk feel like? Watch my hand.", style: "question" },
      { text: "We opened 40 new boxes today. Here's what came in.", style: "behind" },
      { text: "If you live near [your area], this week is the week to visit.", style: "local" },
    ],
  },
  {
    id: "food",
    name: "Sweets, bakery and food",
    emoji: "🍰",
    hooks: [
      { text: "This is what our kitchen looks like at 5 in the morning.", style: "behind" },
      { text: "Why does homemade mysore pak never come out like the shop's?", style: "question" },
      { text: "One cake, three prices. Here's what changes.", style: "price" },
      { text: "Watch this plain sponge turn into a birthday cake.", style: "before-after" },
      { text: "Ordering a cake for a party? Most people forget this.", style: "mistake" },
      { text: "The one snack everyone in [your town] asks us for.", style: "local" },
    ],
  },
  {
    id: "mobile",
    name: "Mobile and electronics shops",
    emoji: "📱",
    hooks: [
      { text: "Stop charging your phone like this.", style: "mistake" },
      { text: "Three settings that make an old phone feel faster.", style: "number" },
      { text: "Is a ₹10,000 phone enough for your parents? Let's check.", style: "price" },
      { text: "This phone came in with a cracked screen. Watch.", style: "before-after" },
      { text: "Which phone should a college student buy this year?", style: "question" },
      { text: "What a phone repair looks like from our side of the counter.", style: "behind" },
    ],
  },
  {
    id: "beauty",
    name: "Salons and beauty parlours",
    emoji: "💇",
    hooks: [
      { text: "Before the wedding, after the wedding makeup. Same bride.", style: "before-after" },
      { text: "Three things to do the night before a facial.", style: "number" },
      { text: "Booking bridal makeup? Ask your artist this first.", style: "mistake" },
      { text: "Why does hair colour fade so fast? Here's the real reason.", style: "question" },
      { text: "What a bridal booking costs, and what's included.", style: "price" },
      { text: "Brides from [your town], this one is for you.", style: "local" },
    ],
  },
  {
    id: "tuition",
    name: "Tuition, coaching and classes",
    emoji: "📚",
    hooks: [
      { text: "The mistake most students make two weeks before the exam.", style: "mistake" },
      { text: "Three ways to remember a formula without writing it 100 times.", style: "number" },
      { text: "Can a child learn spoken English in 3 months? Let's be honest.", style: "question" },
      { text: "This student scored 42 in June. Here's what changed.", style: "before-after" },
      { text: "Inside one of our evening batches.", style: "behind" },
      { text: "Parents in [your area], admissions for the new batch are open.", style: "local" },
    ],
  },
  {
    id: "home-services",
    name: "Repairs and home services",
    emoji: "🔧",
    hooks: [
      { text: "This is why your AC smells when you switch it on.", style: "question" },
      { text: "Don't call a plumber before you try this.", style: "mistake" },
      { text: "A kitchen we painted last week. Before and after.", style: "before-after" },
      { text: "What a fair price for a fridge gas refill looks like.", style: "price" },
      { text: "Three sounds your washing machine makes before it breaks.", style: "number" },
      { text: "Our van, our tools, one day of jobs around [your town].", style: "behind" },
    ],
  },
  {
    id: "travel",
    name: "Travel agents and tours",
    emoji: "✈️",
    hooks: [
      { text: "Three places you can reach from [your city] for a weekend.", style: "number" },
      { text: "Booking a family trip? People always forget to check this.", style: "mistake" },
      { text: "What a 5-day trip really costs, ticket to hotel to food.", style: "price" },
      { text: "Is December too crowded for Goa? Here's the honest answer.", style: "question" },
      { text: "How we plan a trip for a client, start to finish.", style: "behind" },
      { text: "Families from [your town] keep asking us for this trip.", style: "local" },
    ],
  },
  {
    id: "any-shop",
    name: "Any shop or small business",
    emoji: "🏪",
    hooks: [
      { text: "Something most customers don't know about our shop.", style: "behind" },
      { text: "What you get for ₹500 here.", style: "price" },
      { text: "Three questions customers ask us every single day.", style: "number" },
      { text: "Is it worth paying more for [your product]? Let's see.", style: "question" },
      { text: "Our shop when we opened, and our shop today.", style: "before-after" },
      { text: "If you're in [your area] this weekend, come say hello.", style: "local" },
    ],
  },
];

export const HOOK_COUNT = HOOK_GROUPS.reduce((n, g) => n + g.hooks.length, 0);

export const FORMATS = [
  { id: "reel", name: "Instagram Reel", shape: "an Instagram Reel of about 15 seconds" },
  { id: "short", name: "YouTube Short", shape: "a YouTube Short of about 20 seconds" },
  { id: "status", name: "WhatsApp status video", shape: "a WhatsApp status video of under 15 seconds" },
  { id: "post", name: "Photo post caption", shape: "the first line of a photo post caption" },
] as const;

export const HOOK_LANGUAGES = [
  "English",
  "Tamil",
  "Tamil and English",
  "Hindi",
  "Hindi and English",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Marathi",
  "Gujarati",
] as const;

export const DEFAULT_HOOK_INPUT: HookInput = {
  shopName: "",
  sells: "",
  town: "",
  format: "reel",
  language: "English",
};

export function cleanHookField(value: string, max = HOOK_FIELD_MAX): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max).trim();
}

export function buildHookPrompt(input: HookInput): string {
  const shop = cleanHookField(input.shopName) || "[your shop name]";
  const sells = cleanHookField(input.sells) || "[what you sell, e.g. sarees, cakes, phone repairs]";
  const town = cleanHookField(input.town) || "[your town or area]";
  const format = FORMATS.find((f) => f.id === input.format) ?? FORMATS[0];
  const language = (HOOK_LANGUAGES as readonly string[]).includes(input.language) ? input.language : "English";
  const styles = HOOK_STYLES.map((s) => `- ${s.name}: ${s.how}`).join("\n");

  return [
    `I run ${shop}, a small business in ${town}. We sell ${sells}.`,
    `Write 10 opening lines (hooks) for ${format.shape}. The hook is the first thing people hear or read, so it must make them stop scrolling in the first 2 seconds.`,
    `Write them in ${language}, the way people in ${town} really talk. Keep each one under 12 words.`,
    `Use a mix of these kinds of hook, and say which kind each one is:\n${styles}`,
    `For each hook, add one line on what to show on screen in the first 3 seconds, using only my phone and my shop.`,
    `Rules: don't invent prices, offers, awards or customer stories. Where a hook needs a real number or name, leave it in [brackets] for me to fill in. No clickbait that the video can't deliver.`,
    `At the end, tell me which 2 hooks you would film first, and why.`,
  ].join("\n\n");
}

// A prompt that turns one group's hooks into short scripts.
export function buildScriptPrompt(group: HookGroup): string {
  const list = group.hooks.map((h, i) => `${i + 1}. ${h.text}`).join("\n");
  return [
    `I run a small business (${group.name.toLowerCase()}). Here are 6 opening lines for short videos:`,
    list,
    `Pick the 3 that suit my business best. For each, write a 15-second Reel script: the hook, 3 short shots I can film on my phone, and a last line that tells people how to visit or order.`,
    `Fill anything in [brackets] with a question for me instead of making it up. Don't invent prices or offers.`,
  ].join("\n\n");
}
