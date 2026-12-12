// Festival posts for shops: a small "post maker" that builds a ready prompt
// from a few answers, plus hand-written packs for the next festivals.
//
// Everything here is our own wording. The maker runs in the browser and
// sends nothing anywhere: it only builds text the visitor copies or opens
// in an AI chat. Pack dates are stored as ISO dates and the page prints the
// weekday from them, so a weekday can never be typed wrong.

export type FestivalOption = { id: string; name: string; mood: string };
export type PlaceOption = { id: string; name: string; shape: string };
export type MakerInput = {
  shopName: string;
  sells: string;
  offer: string;
  festival: string; // FestivalOption id
  place: string; // PlaceOption id
  language: string; // one of LANGUAGES
};

export const MAKER_FIELD_MAX = 120;

export const FESTIVALS: FestivalOption[] = [
  { id: "new-year", name: "New Year", mood: "fresh start, thanks to customers for the year gone by" },
  { id: "pongal", name: "Pongal", mood: "harvest, sugarcane, kolam, family and thanks to farmers" },
  { id: "sankranti", name: "Makar Sankranti / Lohri", mood: "harvest, kites, bonfires and sweets" },
  { id: "republic-day", name: "Republic Day", mood: "pride in the country, kept respectful and calm" },
  { id: "holi", name: "Holi", mood: "colours, fun and sweets" },
  { id: "tamil-new-year", name: "Tamil New Year (Puthandu)", mood: "new beginnings, mango and neem, family visits" },
  { id: "ramzan", name: "Ramzan / Eid", mood: "sharing, family, new clothes and sweets" },
  { id: "onam", name: "Onam", mood: "harvest, pookalam, sadhya and family" },
  { id: "ganesh-chaturthi", name: "Ganesh Chaturthi", mood: "new beginnings, modak and family" },
  { id: "navratri", name: "Navratri / Dussehra", mood: "nine nights, colours, garba and good over evil" },
  { id: "diwali", name: "Diwali / Deepavali", mood: "lights, sweets, new clothes and gifts" },
  { id: "christmas", name: "Christmas", mood: "joy, cake, stars and giving" },
  { id: "wedding-season", name: "Wedding season", mood: "celebration, gifts and getting ready for a big day" },
  { id: "none", name: "No festival, just an offer", mood: "a simple, friendly offer" },
];

export const PLACES: PlaceOption[] = [
  { id: "whatsapp-status", name: "WhatsApp status", shape: "a WhatsApp status: very short, under 25 words, with 1 or 2 emoji" },
  { id: "whatsapp-message", name: "WhatsApp message to my customers", shape: "a WhatsApp message to customers who already know my shop: 3 to 5 short lines, warm, with a clear way to order or visit" },
  { id: "instagram", name: "Instagram post", shape: "an Instagram caption: a strong first line, 3 to 4 short lines, then 5 to 8 hashtags that local customers would search" },
  { id: "facebook", name: "Facebook post", shape: "a Facebook post: 4 to 6 friendly lines with a clear call to visit or call" },
  { id: "poster", name: "Shop poster or banner", shape: "text for a printed poster or banner: a headline under 8 words, one line for the offer, and one line with how to find us" },
];

export const LANGUAGES = [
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

export const DEFAULT_INPUT: MakerInput = {
  shopName: "",
  sells: "",
  offer: "",
  festival: "pongal",
  place: "whatsapp-status",
  language: "Tamil and English",
};

// Keep what the visitor typed short and on one line, so the prompt (and the
// one-click link that carries it) stays readable.
export function cleanField(value: string, max = MAKER_FIELD_MAX): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max).trim();
}

export function buildFestivalPrompt(input: MakerInput): string {
  const shop = cleanField(input.shopName) || "[your shop name]";
  const sells = cleanField(input.sells) || "[what you sell, e.g. sarees, mobile phones, sweets]";
  const offer = cleanField(input.offer) || "[your offer, e.g. 10% off till Sunday, or a free gift on bills above Rs 1,000]";
  const festival = FESTIVALS.find((f) => f.id === input.festival) ?? FESTIVALS[FESTIVALS.length - 1];
  const place = PLACES.find((p) => p.id === input.place) ?? PLACES[0];
  const language = (LANGUAGES as readonly string[]).includes(input.language) ? input.language : "English";

  const occasion =
    festival.id === "none"
      ? "a simple offer post (no festival)"
      : `a ${festival.name} post (the feeling: ${festival.mood})`;

  const lines = [
    `Write ${occasion} for my shop.`,
    "",
    `Shop name: ${shop}`,
    `What we sell: ${sells}`,
    `Offer: ${offer}`,
    `Where it will go: ${place.shape}.`,
    `Language: ${language}. Use simple, everyday words that local customers use, not formal or bookish language.`,
    "",
    "Give me 3 different versions: one warm, one fun, one short and direct.",
    "Rules:",
    "- Mention the offer exactly as I wrote it. Do not invent prices, dates, discounts or prizes.",
    "- Wish customers first, then the offer. It should sound like a friendly local shop, not an advert.",
    "- End with one clear next step (visit, call or send us a WhatsApp message).",
  ];
  if (festival.id === "republic-day") {
    lines.push("- Keep it respectful. Do not use the national emblem, and do not make jokes about the flag or the country.");
  }
  if (place.id === "poster" || place.id === "instagram") {
    lines.push("- After the text, suggest one simple picture idea I could take on my phone or make in Canva.");
  }
  return lines.join("\n");
}

export type PackPrompt = { title: string; text: string };
export type FestivalPack = {
  id: string;
  name: string;
  emoji: string;
  date: string; // ISO date of the main day
  dateNote: string;
  intro: string;
  prompts: PackPrompt[];
};

const SHOP = "My shop is [shop name] in [town]. We sell [what you sell].";

export const FESTIVAL_PACKS: FestivalPack[] = [
  {
    id: "new-year",
    name: "New Year 2027",
    emoji: "🎉",
    date: "2027-01-01",
    dateNote: "Post your thank-you message on 31 December, and the offer on New Year's Day.",
    intro: "Thank your regular customers for the year and start January with a reason to visit.",
    prompts: [
      {
        title: "Thank-you message to regular customers",
        text: `${SHOP} Write a short New Year WhatsApp message to my regular customers thanking them for this year. Mention one thing we are glad about this year: [e.g. we opened a second counter / we started home delivery]. Keep it under 60 words, warm and personal, in [language]. No offer in this one.`,
      },
      {
        title: "New Year offer post",
        text: `${SHOP} Write 3 versions of a New Year offer post for [WhatsApp status / Instagram]. The offer is [your offer] and it ends on [last date]. Wish customers first, then the offer, then how to order. Do not invent any other discount. Language: [language].`,
      },
      {
        title: "New Year resolution tip that brings people in",
        text: `${SHOP} Give me 5 short "New Year tip" posts that connect a common New Year resolution (saving money, eating better, getting organised, looking after health) to something we sell. Each post is 2 to 3 lines and ends with a friendly invite to visit. Keep claims honest and simple. Language: [language].`,
      },
      {
        title: "Plan my January posts",
        text: `${SHOP} Make me a simple January posting plan: one post idea for each week, including Pongal or Sankranti in the middle of the month and Republic Day on 26 January. For each week give the day to post, the idea in one line and the first line of the post. Keep it doable for one person with a phone.`,
      },
    ],
  },
  {
    id: "pongal",
    name: "Pongal 2027",
    emoji: "🌾",
    date: "2027-01-15",
    dateNote: "Bhogi is the day before and Mattu Pongal the day after. Share your offer a week early, when people start shopping.",
    intro: "Pongal is the biggest shopping week of the year for many Tamil Nadu shops. These prompts get your posts ready a week before.",
    prompts: [
      {
        title: "Pongal wishes with our offer",
        text: `${SHOP} Write 3 versions of a Pongal wishes post for my customers, in Tamil and English. Version 1 for WhatsApp status (under 25 words), version 2 for a WhatsApp message to customers (3 to 5 lines), version 3 for Instagram (with 6 local hashtags). Our Pongal offer is [your offer] till [last date]. Wish first, offer second, then how to visit or order. Do not invent other discounts.`,
      },
      {
        title: "Pongal shopping list post",
        text: `${SHOP} Write a friendly "Your Pongal shopping list" post that lists 6 to 8 things families buy for Pongal that we have in stock: [list your items]. Put a small emoji before each item, add our offer [your offer] at the end and how to order on WhatsApp. Language: Tamil and English.`,
      },
      {
        title: "Bhogi to Kaanum Pongal: four days of posts",
        text: `${SHOP} Plan 4 short posts, one for each day of Pongal: Bhogi, Thai Pongal, Mattu Pongal and Kaanum Pongal. Each post is 2 to 3 lines with a greeting that fits that day and, only on the first two days, a reminder of our offer [your offer]. Keep the tone warm and respectful. Language: Tamil and English.`,
      },
      {
        title: "Pongal message to suppliers and staff",
        text: `${SHOP} Write a short Pongal thank-you message to my suppliers and one to my staff, in Tamil and English. Thank them for their work this year in one or two specific ways: [e.g. on-time delivery during the rush / handling the Diwali crowd]. Under 50 words each.`,
      },
    ],
  },
  {
    id: "republic-day",
    name: "Republic Day 2027",
    emoji: "🇮🇳",
    date: "2027-01-26",
    dateNote: "Keep Republic Day posts respectful: a greeting first, and any offer kept low-key.",
    intro: "A calm, respectful greeting builds goodwill. If you run an offer, keep it secondary.",
    prompts: [
      {
        title: "Respectful Republic Day greeting",
        text: `${SHOP} Write 3 short Republic Day greetings from my shop for WhatsApp status and Instagram. Respectful and proud, no jokes and no sales talk. Do not use the national emblem. Language: [language].`,
      },
      {
        title: "Greeting with a low-key offer",
        text: `${SHOP} Write a Republic Day post that starts with a respectful greeting and then mentions, in one short line, our offer: [your offer] on [date]. Keep the offer secondary and the tone calm. Do not use the national emblem or make the flag part of the discount. Language: [language].`,
      },
      {
        title: "Thank local heroes",
        text: `${SHOP} Write a short Republic Day post thanking local people who keep our town running: [e.g. traffic police, nurses at the government hospital, sanitation workers, teachers]. 3 to 4 lines, sincere, no offer. Language: [language].`,
      },
    ],
  },
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "Friday, 15 January 2027", worked out from the ISO date (no locale data).
export function packWeekday(pack: FestivalPack): string {
  const d = new Date(`${pack.date}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
