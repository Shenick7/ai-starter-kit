// Free Claude skills for shops and small businesses. Each skill is a small
// folder with one SKILL.md file that tells Claude how to do one job well:
// what to ask first, the steps, the shape of the answer and the rules.
// A visitor downloads it as a zip and adds it to Claude, or copies the
// plain prompt version into any chat AI.
//
// Everything here is our own wording. Example answers use made-up shops,
// and no skill makes up prices, dates or rules: each one asks for them.

export type SkillPack = { id: string; name: string; emoji: string; blurb: string };
export type ClaudeSkill = {
  id: string; // folder name and slash command, lowercase with hyphens
  pack: string; // SkillPack id
  title: string;
  oneLine: string; // what it does, for the card
  when: string; // when Claude should use it
  ask: string[]; // details to ask for if the user has not given them
  steps: string[];
  output: string; // shape of the answer
  rules?: string[]; // extra rules for this skill only
  example?: { input: string; answer: string };
};

export const SKILL_PACKS: SkillPack[] = [
  { id: "whatsapp", name: "WhatsApp selling", emoji: "💬", blurb: "Reply to enquiries, confirm orders and send offers that people read." },
  { id: "instagram", name: "Instagram and Reels", emoji: "📸", blurb: "Captions, short video scripts, a week of posts and a better bio." },
  { id: "reviews", name: "Reviews and customers", emoji: "⭐", blurb: "Answer reviews and complaints, ask happy customers for a review." },
  { id: "festivals", name: "Festivals and offers", emoji: "🪔", blurb: "Festival posts, sale poster text and offers for slow days." },
  { id: "paperwork", name: "Shop paperwork", emoji: "🧾", blurb: "Quotations, supplier messages, staff notices and a daily sales note." },
  { id: "travel", name: "Travel agents", emoji: "✈️", blurb: "Trip quotes, visa document lists, client follow-ups and deal posts." },
  { id: "design", name: "Design that looks like yours", emoji: "🎨", blurb: "Swipe posts, a one-page flyer and a website check, so your posts and pages look like your shop and not like every AI template." },
];

// Rules every skill follows. Added to each SKILL.md and prompt.
export const SHARED_RULES: string[] = [
  "Never make up prices, dates, stock, offers, phone numbers or rules. If a detail is missing, ask for it or leave a clear [blank] for the owner to fill.",
  "Write in plain, friendly words a busy customer can read in a few seconds.",
  "Write in the language the owner asks for: English, Tamil, Hindi, Tanglish or Hinglish. If they do not say, use English.",
  "Use ₹ for money and Indian date and number styles unless the owner says otherwise.",
  "Keep the owner's shop name, town and products exactly as they wrote them.",
];

export const CLAUDE_SKILLS: ClaudeSkill[] = [
  // WhatsApp selling
  {
    id: "whatsapp-order-reply",
    pack: "whatsapp",
    title: "Reply to a WhatsApp order",
    oneLine: "Turns a customer's order message into a clear reply that confirms items, total and delivery.",
    when: "Use when a shop owner pastes a customer's WhatsApp order or enquiry and wants a reply to send.",
    ask: ["The customer's message", "Prices of the items asked for", "Delivery or pickup options and timing", "How the customer can pay (UPI, cash, card)"],
    steps: [
      "Read the customer's message and list each item and quantity they asked for.",
      "Match each item to the price the owner gave. If a price is missing, ask before writing the reply.",
      "Add up the total and show it once.",
      "Say when and how the order will reach the customer, using only the timing the owner gave.",
      "End with one clear next step, such as \"Reply YES to confirm\".",
    ],
    output: "One WhatsApp message under 80 words, with each item on its own line, the total, delivery details and the next step. Then one line for the owner noting anything they should check before sending.",
    example: {
      input: "Customer: \"Need 2 kg Mysore pak and 1 kg kaju katli for Saturday, can you deliver to Gandhi Nagar?\" Prices: Mysore pak ₹480 a kg, kaju katli ₹960 a kg. Delivery ₹50 inside town, Saturday 4 to 7 PM.",
      answer: "Hi! Thank you for your order 🙏\n2 kg Mysore pak: ₹960\n1 kg kaju katli: ₹960\nDelivery to Gandhi Nagar: ₹50\nTotal: ₹1,970\nWe can deliver on Saturday between 4 and 7 PM. You can pay by UPI or cash on delivery.\nReply YES to confirm and we'll keep it ready.\n\nFor you: check that Saturday's stock of kaju katli covers this order.",
    },
  },
  {
    id: "whatsapp-price-enquiry",
    pack: "whatsapp",
    title: "Answer a price enquiry",
    oneLine: "Answers \"how much?\" messages with the price, what is included and one reason to buy now.",
    when: "Use when a customer asks the price of a product or service on WhatsApp and the owner wants a reply that helps the sale.",
    ask: ["What the customer asked", "The price and what it includes", "Any offer that is really running now, with its end date", "Stock or booking availability"],
    steps: [
      "Give the price in the first line, because that is what the customer asked.",
      "Say in one or two lines what the price includes.",
      "If the owner gave a real current offer, mention it with its end date. If not, mention no offer.",
      "Ask one easy question that moves the sale on, such as which size or which day suits them.",
    ],
    output: "One message under 60 words, price first, then what is included, then one question.",
  },
  {
    id: "whatsapp-payment-reminder",
    pack: "whatsapp",
    title: "Polite payment reminder",
    oneLine: "Writes a friendly reminder for a pending payment that keeps the customer relationship warm.",
    when: "Use when a customer owes the shop money and the owner wants a reminder that is polite but clear.",
    ask: ["Customer's name", "Amount due and what it was for", "When it was due", "How they can pay", "Whether this is the first, second or third reminder"],
    steps: [
      "Greet the customer by name and mention the purchase so they remember it.",
      "State the amount and the original due date plainly.",
      "Give the payment method and make paying easy.",
      "Match the tone to the reminder number: light for the first, firmer but still polite for the third.",
    ],
    output: "One WhatsApp message under 60 words.",
    rules: ["Never threaten, shame or mention legal action. If the owner asks for that, suggest they speak to the customer or take advice first."],
  },
  {
    id: "whatsapp-broadcast-offer",
    pack: "whatsapp",
    title: "Broadcast offer message",
    oneLine: "Writes a short offer for a WhatsApp broadcast list or status that does not read like spam.",
    when: "Use when the owner wants to send an offer or new arrival to their customers on WhatsApp.",
    ask: ["What the offer or new item is", "Price or discount and the last date", "Who it is for", "How to order or visit"],
    steps: [
      "Open with the single most useful fact: the item, the saving or the date.",
      "Keep the message to the offer, how to get it and the last date.",
      "Add one line that lets people stop getting messages, such as \"Reply STOP if you'd rather not get offers\".",
      "Write two versions: one plain, one with a few emojis.",
    ],
    output: "Two versions of the message, each under 50 words.",
    rules: ["Only for customers who have chosen to get messages from the shop. Remind the owner of this once."],
  },
  // Instagram and Reels
  {
    id: "instagram-post-caption",
    pack: "instagram",
    title: "Instagram post caption",
    oneLine: "Writes three captions for a product or shop photo, each ending with a reason to comment or visit.",
    when: "Use when the owner describes a photo they are about to post and wants a caption.",
    ask: ["What the photo shows", "Shop name and town", "Price, if they want it shown", "The mood: warm, funny or simple"],
    steps: [
      "Write three captions in different styles: short, warm and fun.",
      "Keep each caption under 40 words, with the product named in the first line.",
      "End each with a question or a simple call to visit or message.",
      "Suggest up to 8 hashtags that local customers might search, including the town name.",
    ],
    output: "Three numbered captions, then one line of hashtags.",
  },
  {
    id: "reel-script-15s",
    pack: "instagram",
    title: "15-second Reel script",
    oneLine: "Plans a 15-second Reel shot by shot, with the opening line, text on screen and the ending.",
    when: "Use when the owner wants to film a short Reel, YouTube Short or WhatsApp status video on their phone.",
    ask: ["What to show: a product, a process or the shop", "Shop name and town", "Language for the text on screen"],
    steps: [
      "Write an opening line for the first 2 seconds that makes people keep watching.",
      "Plan 4 or 5 shots, each with what to film and how many seconds.",
      "Give short text to put on screen for each shot.",
      "End with the shop name, town and how to order.",
    ],
    output: "A numbered shot list with seconds, what to film and on-screen text, then a one-line caption.",
  },
  {
    id: "instagram-week-plan",
    pack: "instagram",
    title: "A week of posts",
    oneLine: "Plans seven days of simple posts mixing products, behind-the-counter moments and customer love.",
    when: "Use when the owner wants a plan for what to post on Instagram or WhatsApp status this week.",
    ask: ["What the shop sells", "Any event, festival or offer this week", "How many minutes a day they can spend"],
    steps: [
      "Plan one post a day for seven days.",
      "Mix the kinds: product, how it is made, the team, a customer, a tip, an offer, a question.",
      "For each day give the idea, what to photograph or film, and a one-line caption.",
      "Keep each day's work under the time the owner can spend.",
    ],
    output: "A seven-line plan, one line per day.",
  },
  {
    id: "instagram-bio",
    pack: "instagram",
    title: "Shop bio that brings visits",
    oneLine: "Writes five bio options under 150 characters with what you sell, where, and how to order.",
    when: "Use when the owner wants a new Instagram or WhatsApp Business profile description.",
    ask: ["What the shop sells", "Town and area", "Opening hours", "How to order: WhatsApp, call or visit"],
    steps: [
      "Write five bios, each under 150 characters.",
      "Each must say what the shop sells, where it is and how to order.",
      "Vary the style: plain, friendly, with emojis, bilingual, and one that names a best seller.",
    ],
    output: "Five numbered bios with their character counts.",
  },
  // Reviews and customers
  {
    id: "google-review-reply",
    pack: "reviews",
    title: "Reply to a Google review",
    oneLine: "Writes a short owner reply to any review: thanks for good ones, a calm fix for bad ones.",
    when: "Use when the owner pastes a Google, Justdial or Instagram review and wants a public reply.",
    ask: ["The review text and star rating", "The reviewer's first name", "For a bad review: what really happened and what the owner can offer"],
    steps: [
      "Thank the reviewer by first name.",
      "For a good review, mention one detail they liked so the reply feels personal.",
      "For a bad review, apologise for their experience without arguing, say what the shop will do, and invite them to call or message privately.",
      "Keep the reply under 60 words, because other customers read it too.",
    ],
    output: "One reply ready to post.",
    rules: ["Never share a customer's order details, phone number or anything private in a public reply.", "Never offer money or a discount unless the owner said they will."],
    example: {
      input: "2 stars, from Ravi: \"Waited 40 minutes for my cake even though I ordered in advance.\" The owner says the oven broke that morning and they can give a free pastry box on the next visit.",
      answer: "Ravi, we're sorry you had to wait. Our oven broke that morning and we should have messaged you before you came. Please show this reply on your next visit for a free pastry box, and call us on [phone] if there's anything else we can do. – Green Leaf Bakery",
    },
  },
  {
    id: "complaint-reply",
    pack: "reviews",
    title: "Calm reply to a complaint",
    oneLine: "Answers an upset customer's message by listening first, then giving one clear fix.",
    when: "Use when a customer complains by message or email and the owner wants to calm things down.",
    ask: ["The complaint as the customer wrote it", "What the owner can offer: repair, replace, refund or a visit", "Any deadline the shop can keep"],
    steps: [
      "Say back the problem in one line so the customer knows they were heard.",
      "Apologise for the trouble without blaming anyone.",
      "Offer the one fix the owner chose, with a time the shop can keep.",
      "Give the customer an easy way to reply or call.",
    ],
    output: "One message under 80 words, then one line for the owner on what to do next.",
  },
  {
    id: "ask-for-review",
    pack: "reviews",
    title: "Ask a happy customer for a review",
    oneLine: "Writes a short thank-you that asks for a Google review without pressure.",
    when: "Use when the owner wants to ask a pleased customer to leave a review.",
    ask: ["Customer's name", "What they bought or what the shop did", "The shop's Google review link"],
    steps: [
      "Thank the customer for the specific purchase.",
      "Ask once, politely, if they would share a few words on Google.",
      "Add the review link the owner gave, on its own line.",
    ],
    output: "One WhatsApp message under 50 words.",
    rules: ["Never offer a gift or discount in return for a review, and never ask for five stars only. Review sites do not allow it."],
  },
  {
    id: "faq-answers",
    pack: "reviews",
    title: "Answers to the questions you get every day",
    oneLine: "Turns the questions customers keep asking into short ready answers you can save as quick replies.",
    when: "Use when the owner lists common customer questions and wants saved replies for WhatsApp Business.",
    ask: ["The questions customers ask most", "The true answer to each: timings, prices, delivery area, returns"],
    steps: [
      "Write one short answer for each question, using only the facts the owner gave.",
      "Suggest a short shortcut name for each, such as /timings or /delivery.",
      "Flag any question the owner did not give an answer for.",
    ],
    output: "A list of shortcut, question and answer, each answer under 40 words.",
  },
  // Festivals and offers
  {
    id: "festival-offer-post",
    pack: "festivals",
    title: "Festival offer post",
    oneLine: "Writes a warm festival greeting with your offer, for Instagram, WhatsApp status and a printed card.",
    when: "Use when the owner wants a post for Pongal, Diwali, Eid, Christmas, New Year or any local festival.",
    ask: ["The festival", "The offer and its last date, if any", "Shop name and town", "Language"],
    steps: [
      "Open with a short greeting that fits the festival.",
      "Add the offer and its last date, only as the owner gave them.",
      "Write three versions: an Instagram caption, a WhatsApp status line and text for a small printed card.",
    ],
    output: "Three labelled versions, the caption under 50 words and the status under 15.",
    example: {
      input: "Pongal, 10% off all silk sarees till 16 January, Lakshmi Silks, Vellore, English.",
      answer: "Instagram: Happy Pongal from all of us at Lakshmi Silks! 🌾 Celebrate in a new silk saree: 10% off every silk saree till 16 January. Visit us in Vellore and pick your festive colour.\nStatus: Pongal offer: 10% off silk sarees till 16 Jan 🌾\nCard: Wishing you a sweet and happy Pongal. Lakshmi Silks, Vellore.",
    },
  },
  {
    id: "sale-poster-text",
    pack: "festivals",
    title: "Sale poster text",
    oneLine: "Writes the few words that go on a sale poster or banner, in the order the eye reads them.",
    when: "Use when the owner is making a poster, banner or Canva design for a sale.",
    ask: ["What is on sale", "The discount or price", "Dates", "Shop name, address line and phone"],
    steps: [
      "Write a big headline of 3 to 5 words.",
      "Write the offer line with the discount and dates.",
      "Write a small line with the shop name, area and phone.",
      "Give three headline options to choose from.",
    ],
    output: "Three headline options, then the offer line and the contact line.",
  },
  {
    id: "slow-day-offer",
    pack: "festivals",
    title: "Offer for a slow day",
    oneLine: "Suggests small offers to bring customers in on your quietest days, and the message to send.",
    when: "Use when the owner says some days of the week are quiet and wants ideas to bring people in.",
    ask: ["Which days are slow", "What sells best and its margin", "How much the owner can give away"],
    steps: [
      "Suggest three offers that fit the owner's limit, such as a combo, a small free add-on or a time-only price.",
      "For each, say roughly what it costs the shop, using the owner's numbers.",
      "Write the WhatsApp message for the offer the owner picks, or for the first one if they have not picked.",
    ],
    output: "Three offers in one line each, then one message under 50 words.",
  },
  {
    id: "season-calendar",
    pack: "festivals",
    title: "Next three months of festivals and seasons",
    oneLine: "Lists the festivals and seasons coming up for your kind of shop, with what to prepare and when.",
    when: "Use when the owner wants to plan offers and stock for the coming months.",
    ask: ["Kind of shop", "State or region, since festivals differ", "Today's date"],
    steps: [
      "List the festivals, school events, wedding or exam seasons that matter to this kind of shop in that region over the next three months.",
      "For each, say what customers buy and when to start preparing posts and stock.",
      "Mark festival dates as \"check the exact date\", because dates move each year.",
    ],
    output: "A short table: event, rough timing, what sells, when to start.",
  },
  // Shop paperwork
  {
    id: "quotation-writer",
    pack: "paperwork",
    title: "Quotation for a customer",
    oneLine: "Turns the items and prices you give into a clean quotation with totals, validity and terms.",
    when: "Use when the owner needs to send a quotation or estimate to a customer or company.",
    ask: ["Customer name", "Each item with quantity and rate", "Whether prices include GST, and the rate if not", "How long the quote is valid", "Payment and delivery terms"],
    steps: [
      "List each item with quantity, rate and amount.",
      "Add the subtotal, tax only as the owner described it, and the total.",
      "Add the validity date, payment terms and delivery terms.",
      "Check the sums twice before giving the answer.",
    ],
    output: "A quotation laid out as a simple table, ready to paste into a message, document or letterhead.",
    rules: ["If the owner is unsure whether GST applies or at what rate, say so and suggest they check with their accountant."],
  },
  {
    id: "supplier-message",
    pack: "paperwork",
    title: "Message to a supplier",
    oneLine: "Writes clear messages to suppliers: orders, a better price, a late delivery or a wrong item.",
    when: "Use when the owner needs to message a wholesaler, distributor or supplier.",
    ask: ["Supplier's name", "What the message is for: order, price, delay or a problem", "Items, quantities and dates involved"],
    steps: [
      "State the purpose in the first line.",
      "List items and quantities clearly.",
      "Ask for one clear reply by a date the owner gave.",
      "Keep a firm but friendly tone, because the shop needs this supplier.",
    ],
    output: "One message under 100 words.",
  },
  {
    id: "staff-notice",
    pack: "paperwork",
    title: "Notice for staff",
    oneLine: "Writes a short, kind notice for your staff about timings, leave, a new rule or a thank-you.",
    when: "Use when the owner wants to tell staff something in writing, on paper or in a WhatsApp group.",
    ask: ["What the notice is about", "From when it applies", "Any reason the owner wants to share"],
    steps: [
      "Say what is changing or happening in the first line.",
      "Say from when, and what staff need to do.",
      "Thank the staff where it fits.",
    ],
    output: "One notice under 80 words, in the language the owner chose.",
    rules: ["Do not give legal advice on wages, leave or dismissal. If the notice touches those, suggest the owner checks the local labour rules."],
  },
  {
    id: "daily-sales-note",
    pack: "paperwork",
    title: "End-of-day sales note",
    oneLine: "Turns the day's numbers you type in into a short summary with totals and what to restock.",
    when: "Use when the owner types the day's sales, cash and UPI figures and wants a tidy summary.",
    ask: ["Sales by item or by payment type", "Cash in hand and UPI totals", "Expenses paid today", "Items that ran low"],
    steps: [
      "Add up the totals and show cash, UPI and card separately.",
      "Subtract today's expenses to show what is left.",
      "List items to restock.",
      "Point out any number that does not add up, rather than guessing.",
    ],
    output: "A short summary of 8 lines or fewer, ready to save or send to a partner.",
  },
  // Travel agents
  {
    id: "trip-quote",
    pack: "travel",
    title: "Trip quote for a client",
    oneLine: "Turns your trip details into a clear day-by-day plan with what is included, not included and the price.",
    when: "Use when a travel agent has the trip details and prices and needs to send a quote to a client.",
    ask: ["Destination, dates and number of travellers", "Hotels, transfers and tours already priced", "Total price and what it covers", "Food needs, such as veg or Jain meals", "Payment terms and validity"],
    steps: [
      "Write a day-by-day plan, one line per day.",
      "List what is included and what is not, as two short lists.",
      "Show the price exactly as the agent gave it, per person or total.",
      "Add validity, payment terms and a line saying prices depend on availability at booking.",
    ],
    output: "A quote with the trip title, day plan, inclusions, exclusions, price and terms.",
    rules: ["Never invent hotel names, flight times or prices. Leave [blanks] for anything the agent has not given."],
    example: {
      input: "Ooty, 3 nights from 20 Jan, 2 adults, Hotel Hill View, car from Coimbatore, sightseeing on day 2 and 3, ₹28,500 total, veg meals, 50% advance, valid 7 days. Star Travels, Salem.",
      answer: "Ooty getaway, 3 nights from 20 January, 2 adults\nDay 1: Pickup at Coimbatore, drive to Ooty, check in at Hotel Hill View.\nDay 2: Ooty sightseeing by car.\nDay 3: Ooty sightseeing by car.\nDay 4: Check out and drop at Coimbatore.\nIncluded: 3 nights' stay, car for all transfers and sightseeing, veg meals as per hotel plan.\nNot included: entry tickets, personal expenses, anything not listed.\nPrice: ₹28,500 total for 2 adults.\nTerms: 50% advance to book, valid for 7 days, subject to hotel availability at booking.\nStar Travels, Salem",
    },
  },
  {
    id: "visa-document-list",
    pack: "travel",
    title: "Visa document checklist",
    oneLine: "Gives a client a tidy checklist of documents to collect, based on the rules you paste in.",
    when: "Use when a travel agent needs to send a client the list of documents for a visa application.",
    ask: ["Country and visa type", "The current document list from the embassy or official visa site", "Client type: employee, business owner, student or retired"],
    steps: [
      "Turn the official list the agent pasted into a simple checklist.",
      "Group it: identity, money, work or business, travel plans, photos.",
      "Add any extra papers that apply to the client type, only if the official list mentions them.",
      "End with a line asking the client to bring originals and copies.",
    ],
    output: "A grouped checklist with tick boxes, under 200 words.",
    rules: ["Only use the rules the agent pasted from the official source. Visa rules change often, so tell the agent to check the official site on the day."],
  },
  {
    id: "client-follow-up",
    pack: "travel",
    title: "Follow up a quote",
    oneLine: "Writes a friendly follow-up for a client who has not replied to your quote.",
    when: "Use when a travel agent sent a quote some days ago and the client has not answered.",
    ask: ["Client's name", "Trip and date of the quote", "Anything that may change soon, such as limited rooms or fare rises, only if true"],
    steps: [
      "Remind the client of the trip in one line.",
      "Offer to change dates, hotels or budget if the plan does not suit.",
      "Mention a real reason to decide soon only if the agent gave one.",
      "End with an easy question.",
    ],
    output: "One message under 60 words.",
  },
  {
    id: "flight-deal-post",
    pack: "travel",
    title: "Flight deal post",
    oneLine: "Writes a post for a fare you found, with the route, dates, price and how to book through you.",
    when: "Use when a travel agent has found a good fare and wants to share it on WhatsApp or Instagram.",
    ask: ["From and to cities", "Travel dates or date range", "Fare and whether it is one way or return", "When the fare was checked", "Agency name and contact"],
    steps: [
      "Put the route and the price in the first line.",
      "Add the dates and whether it is one way or return.",
      "Say when the fare was checked and that fares change quickly.",
      "End with the agency's contact for booking.",
    ],
    output: "A post under 50 words, then a WhatsApp status line under 15 words.",
  },

  // Design that looks like yours
  {
    id: "swipe-post-maker",
    pack: "design",
    title: "Make a swipe post (carousel)",
    oneLine: "Plans and builds a 5 to 8 slide swipe post for Instagram, LinkedIn or WhatsApp status, with a first slide people stop on.",
    when: "Use when a shop owner wants a carousel or swipe post about a product, an offer, a how-to or the story of their shop.",
    ask: ["What the post should say or sell, in one line", "Shop name, town, Instagram handle or website", "Brand colours, if any", "Real prices, dates or numbers to show (only these will be used)", "Photos or a logo they can share, and whether pictures may be generated"],
    steps: [
      "Write the plan first as a short table: slide number, what it shows, the words on it, its background colour. Show it and wait for the owner to say it is fine.",
      "Make slide 1 the one people stop on: one surprising picture or idea that clearly belongs to this shop or product, plus a short line of at most 8 words. A plain title slide is not good enough.",
      "Give every middle slide one point only, in at most 25 words, and change the slide type as you go: a question, a short list, a before and after, a simple sum, a customer's words.",
      "If a picture is used, keep one style across all slides, and if a person or mascot appears, keep them the same on every slide.",
      "End with one clear action: what to buy or do, and how to reach the shop.",
      "Build the slides at 1080 by 1350 pixels as one web page, or as images if you can make images. Check that every text is easy to read on its colour and at least 60 pixels from the edges.",
      "After the owner approves, explain how to save each slide as an image and post them in order.",
    ],
    output: "First the slide plan table and one question asking for approval. After approval, the finished slides, then a short caption and 5 hashtags for the post.",
    rules: [
      "One flat background colour per slide. Dark text on light colours, white text on dark colours.",
      "Big text and few words: headlines easy to read on a phone screen without zooming.",
      "No sparkles, glowing effects or words like unlock, elevate or game changer.",
      "Use a real person's face only if the owner has their permission.",
    ],
    example: {
      input: "Swipe post for Sri Lakshmi Sweets, Vellore (made-up shop): why our ghee mysore pak costs ₹640 a kg. Pure ghee, made fresh every morning, no colour added.",
      answer: "Slide 1: a giant ghee jar wearing a crown, line: \"Why it costs ₹640\" (yellow)\nSlide 2: \"Pure ghee. Not vanaspati.\" with a small side by side (white)\nSlide 3: \"Made at 5 AM, sold by evening\" with a clock (orange)\nSlide 4: \"No colour added. The gold is the ghee.\" (deep green)\nSlide 5: \"Order on WhatsApp: [number]\" with the shop name and town (maroon)\n\nShall I build these slides?",
    },
  },
  {
    id: "shop-flyer-maker",
    pack: "design",
    title: "Design a one-page flyer or price list",
    oneLine: "Turns an offer or price list into a single bold flyer for WhatsApp status, Instagram or printing.",
    when: "Use when a shop owner wants a flyer, poster, price list or offer card that people can read at a glance.",
    ask: ["What the flyer is for (offer, price list, opening, event)", "Every price, date, address and phone number to show", "Shop name and logo", "Where it will be used: phone status, Instagram post or printed paper"],
    steps: [
      "Pick the one thing a passer-by must notice first, such as the product, the offer or the date, and make it the biggest thing on the flyer.",
      "Show what is being sold with a real photo from the owner, or a simple drawn picture if there is no photo.",
      "Put the prices in a clean list, lined up so they are easy to compare.",
      "Make the way to order or book large and easy to find, such as the phone number in big type.",
      "Use the right size: 1080 by 1920 pixels for status, 1080 by 1350 for Instagram, A4 or A5 for print.",
      "Check every price, date, address and phone number against what the owner gave before showing it.",
    ],
    output: "The flyer as one image or one web page the owner can save, then a short list of every price, date and number on it so the owner can double-check them.",
    rules: [
      "Never change or round a price, date or phone number the owner gave.",
      "At most two fonts and one bright highlight colour.",
      "Keep text away from the edges so phones and printers do not cut it off.",
    ],
  },
  {
    id: "website-look-check",
    pack: "design",
    title: "Check my website so it doesn't look AI-made",
    oneLine: "Reviews a shop's website or landing page, lists what looks like a copy-paste AI template or is hard to use, and fixes it.",
    when: "Use when an owner shares a website link, its code or a screenshot, or asks an AI to build a page and wants it to look like their own shop.",
    ask: ["The page: link, code or screenshot", "What the shop sells and where", "The one thing a visitor should do on the page (call, WhatsApp, book, visit)"],
    steps: [
      "Write one sentence saying what a good page for this shop must do, for example: a customer on a phone finds the price and messages us in under a minute.",
      "Check the words: remove empty boasts and stock phrases, and replace them with plain facts customers care about, such as prices, timings, area served and delivery time.",
      "Check the look: purple or blue glowing gradients, small capital labels over every heading, rows of three identical cards with emoji, fake logo rows and made-up reviews are signs of a template. Suggest a look that fits this shop instead.",
      "Check it works on a phone: buttons big enough to tap, phone number and WhatsApp tappable, no sideways scrolling, text large enough to read.",
      "Check that text is easy to read on its background, and that every button says what happens when you press it, such as Book a table or Message us on WhatsApp.",
      "List each problem as: where it is, what is wrong, what to change. Then give the fixed version of the page or the changes to make.",
    ],
    output: "The one-sentence goal, a numbered list of problems (where, what, fix), then the fixed page or exact changes, and a short list of things only the owner can supply, such as real photos and real reviews.",
    rules: [
      "Never invent reviews, customer names, ratings or logos of other companies.",
      "Keep the shop's own name, colours and logo unless the owner asks to change them.",
    ],
  },
];

export const SKILL_COUNT = CLAUDE_SKILLS.length;

export function skillById(id: string): ClaudeSkill | undefined {
  return CLAUDE_SKILLS.find((s) => s.id === id);
}

export function skillsInPack(packId: string): ClaudeSkill[] {
  return CLAUDE_SKILLS.filter((s) => s.pack === packId);
}

function bullets(items: string[]): string {
  return items.map((i) => `- ${i}`).join("\n");
}

function numbered(items: string[]): string {
  return items.map((i, n) => `${n + 1}. ${i}`).join("\n");
}

// YAML needs quotes around text with a colon; we keep descriptions plain.
function yamlText(s: string): string {
  return JSON.stringify(s);
}

/** The SKILL.md file for one skill, in the format Claude reads. */
export function skillMarkdown(skill: ClaudeSkill, siteUrl: string): string {
  const rules = [...(skill.rules ?? []), ...SHARED_RULES];
  const parts = [
    "---",
    `name: ${skill.id}`,
    `description: ${yamlText(`${skill.oneLine} ${skill.when}`)}`,
    "---",
    "",
    `# ${skill.title}`,
    "",
    skill.when,
    "",
    "## Ask first",
    "",
    "If the owner has not given these, ask for them in one short message before writing:",
    "",
    bullets(skill.ask),
    "",
    "## Steps",
    "",
    numbered(skill.steps),
    "",
    "## Answer",
    "",
    skill.output,
    "",
    "## Rules",
    "",
    bullets(rules),
  ];
  if (skill.example) {
    parts.push("", "## Example", "", `Owner gives: ${skill.example.input}`, "", "Good answer:", "", "```", skill.example.answer, "```");
  }
  parts.push("", `From the free Claude skills at ${siteUrl}/claude-skills`, "");
  return parts.join("\n");
}

/** The same skill as one prompt, for ChatGPT, Gemini or any chat AI. */
export function skillPrompt(skill: ClaudeSkill): string {
  const rules = [...(skill.rules ?? []), ...SHARED_RULES];
  return [
    `Act as my shop assistant for this job: ${skill.title.toLowerCase()}. ${skill.oneLine}`,
    `First, ask me for anything below that I have not given you: ${skill.ask.join("; ")}.`,
    `Then: ${skill.steps.join(" ")}`,
    `Give the answer as: ${skill.output}`,
    `Rules: ${rules.join(" ")}`,
  ].join("\n\n");
}
