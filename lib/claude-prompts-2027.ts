// 100 Claude prompts for 2027, written by AI Starter Kit for Indian shops,
// travel agents, freelancers and job seekers. Our own wording throughout.
// Pure data, used by app/claude-prompts and its tests.

export type PromptSection = { id: string; emoji: string; name: string; blurb: string };
export type SectionPrompt = { section: string; title: string; text: string };

export const PROMPT_SECTIONS: PromptSection[] = [
  { id: "customers", emoji: "🤝", name: "Win and keep customers", blurb: "Replies, follow-ups and offers that bring people back." },
  { id: "marketing", emoji: "📣", name: "Posts and marketing", blurb: "Social posts, offers and local promotion." },
  { id: "video", emoji: "🎬", name: "Reels, Shorts and YouTube", blurb: "Ideas, scripts and titles for short videos." },
  { id: "money", emoji: "💰", name: "Prices, money and cash flow", blurb: "Pricing, margins, payments and simple budgets." },
  { id: "operations", emoji: "📦", name: "Stock, staff and suppliers", blurb: "The daily running of a shop or small office." },
  { id: "decide", emoji: "🧭", name: "Plan and decide", blurb: "Think through a choice before you spend money on it." },
  { id: "writing", emoji: "✍️", name: "Letters, emails and documents", blurb: "Clear writing for customers, banks and offices." },
  { id: "career", emoji: "🎓", name: "Jobs, CV and learning", blurb: "Job hunting, interviews and learning new skills." },
  { id: "travel", emoji: "🧳", name: "Travel and tour business", blurb: "Quotes, itineraries and replies for travel agents." },
  { id: "you", emoji: "⏰", name: "Your time and week", blurb: "Plans, lists and habits for a busy owner." },
];

const p = (section: string, title: string, text: string): SectionPrompt => ({ section, title, text });

export const CLAUDE_PROMPTS_2027: SectionPrompt[] = [
  // Win and keep customers
  p("customers", "Polite reply to an angry customer", "A customer is upset with my [type of business]. Here is their message: [paste message]. Write a calm, short reply that says sorry for the trouble, explains what I will do next, and does not argue. Keep it under 80 words and in [language]."),
  p("customers", "Bring back customers who stopped coming", "I run [shop name] in [town]. Some regular customers have not visited in [number of months]. Write 3 friendly WhatsApp messages I can send them, each with a different reason to come back. No pressure, no fake discounts."),
  p("customers", "Answer the same question once and for all", "Customers keep asking me: [question]. Write one clear answer I can save and paste every time. Add a short version for WhatsApp and a longer version for my Google business profile."),
  p("customers", "Thank-you note after a big order", "A customer named [customer name] just bought [what they bought] for [amount]. Write a warm thank-you message from me that tells them how to reach me if anything goes wrong. Sound like a real shop owner, not a company."),
  p("customers", "Ask for a Google review without begging", "Write 3 short ways to ask happy customers of my [type of business] to leave a Google review. One for WhatsApp, one to say at the counter, and one for a printed card. Keep each under 30 words."),
  p("customers", "Turn a price enquiry into a sale", "Someone asked the price of [product] and then went quiet. Write a follow-up message for the next day that answers what they might be worried about (quality, delivery, warranty) and ends with one easy question."),
  p("customers", "Loyalty idea that costs little", "Suggest 5 simple loyalty ideas for a small [type of business] in [town] with about [number] regular customers. Each idea must cost less than [budget] a month and be easy to track in a notebook or phone."),
  p("customers", "Handle a refund request fairly", "A customer wants a refund for [product] because [reason]. My rule is [your refund rule]. Write a fair reply that follows my rule, shows respect, and offers one alternative if I cannot refund."),
  p("customers", "Welcome message for new WhatsApp contacts", "Write a WhatsApp welcome message for people who message [shop name] for the first time. Include my timings [timings], what I sell, and how to order. Under 60 words, friendly, with at most two emojis."),
  p("customers", "Find out why people did not buy", "Write 5 short, polite questions I can ask people who visited [shop name] but did not buy. The goal is to learn what stopped them. Make them easy to answer with one word or a quick choice."),

  // Posts and marketing
  p("marketing", "A week of posts in ten minutes", "Plan 7 days of Instagram and WhatsApp status posts for [shop name], a [type of business] in [town]. For each day give the idea, the caption (under 40 words) and what photo to take with my phone."),
  p("marketing", "Festival offer without losing money", "[Festival name] is coming. My normal margin on [product] is [margin percent]. Suggest 3 festival offers that still keep at least half my margin, and write a short post for each."),
  p("marketing", "Local newspaper or pamphlet ad", "Write a small print ad for [shop name] to go in a local pamphlet in [town]. It has room for about 40 words. Lead with the one thing customers care about most: [main benefit]."),
  p("marketing", "Make my Google business profile stronger", "Here is my current Google business description: [paste description]. Rewrite it so a nearby customer knows in 5 seconds what I sell, where I am and why to choose me. Then list 5 photos I should add."),
  p("marketing", "Before and after post", "I fixed or improved [what you did] for a customer. Write a short before-and-after post that tells the story in 3 lines, with no customer names, and ends with how to book the same work."),
  p("marketing", "Partner with a nearby shop", "Suggest 3 shops near [shop name] in [area] that sell to the same customers but do not compete with me. For each, give one simple joint offer and a short message I can send the owner."),
  p("marketing", "New product launch message", "I am starting to sell [new product] at [price]. Write a launch post for Instagram, a WhatsApp broadcast message and a counter board line. Each should say who it is for and why it is worth it."),
  p("marketing", "Slow day booster", "[Day of the week] is always slow at my [type of business]. Give 5 ideas to bring people in on that day, with the cost and effort of each, and write the post for the best one."),
  p("marketing", "Reply to comments on my posts", "Here are comments on my last post: [paste comments]. Write a short, friendly reply to each. If anyone asks a price, invite them to WhatsApp [phone or link] instead of posting prices in public."),
  p("marketing", "Simple brand voice guide", "Describe how [shop name] should sound in posts and messages in 5 short rules, based on these examples of things I have written: [paste 2 or 3 of your messages]. Then rewrite one example using the rules."),

  // Reels, Shorts and YouTube
  p("video", "Ten Reel ideas from my daily work", "I run a [type of business]. Give me 10 Reel ideas I can film in under 5 minutes each with just my phone, using things that happen in my normal day. One line per idea."),
  p("video", "Script for a 30-second Reel", "Write a 30-second Reel script about [topic] for [shop name]. Give the first line to say (it must stop people scrolling), 3 quick points, and a closing line that asks viewers to visit or message."),
  p("video", "YouTube title and description", "My video is about [video topic]. Suggest 5 YouTube titles under 60 characters that a viewer in India would search for, then write a description with the main keywords in the first two lines."),
  p("video", "Turn one video into five posts", "Here is the transcript of my video: [paste transcript]. Pull out 5 short posts I can share over the week: 2 tips, 1 quote, 1 question for viewers and 1 behind-the-scenes line."),
  p("video", "Explain my product in 3 shots", "Plan a short video showing [product] in 3 shots: what problem it solves, how it is used, and the result. Tell me the camera angle, what to say and what text to put on screen for each shot."),
  p("video", "Customer question video series", "List 8 questions my customers ask about [product or service]. For each, write a 20-second answer I can say to camera in simple [language]."),
  p("video", "Thumbnail text that gets clicks", "My video title is [title]. Suggest 5 thumbnail texts of 2 to 4 words each that make people curious without lying about the video."),
  p("video", "Behind the scenes story", "Write a short voice-over script (about 45 seconds) telling the story of how [shop name] started, based on these facts: [your story in a few lines]. Make it honest and warm, not salesy."),
  p("video", "Plan a month of Shorts", "Make a 4-week plan of YouTube Shorts for a [type of business], 3 per week. Mix tips, product demos and customer stories. Give a one-line idea and the hook for each."),
  p("video", "Comment reply that starts a conversation", "Write 5 reply styles I can use for comments on my [type of channel] videos that thank the person and ask them something back, so more people join the conversation. Keep each under 20 words."),

  // Prices, money and cash flow
  p("money", "Set a fair selling price", "I buy [product] at [cost price]. Other costs per piece are about [other costs]. Nearby shops sell it at [competitor price]. Suggest a selling price, show the margin, and explain the choice in plain words."),
  p("money", "Find where my money goes", "Here are my monthly expenses: [paste list with amounts]. Group them, show the 3 biggest, and suggest 3 realistic ways to cut costs without hurting sales."),
  p("money", "Polite payment reminder", "[Customer name] owes me [amount] for [what they bought] since [date]. Write 3 reminders: a gentle first one, a firmer second one, and a final one. All must stay polite and offer an easy way to pay."),
  p("money", "Simple monthly budget for the shop", "My average monthly sales are [sales amount] and fixed costs are [fixed costs]. Build a simple monthly budget with a line for stock, savings and emergencies. Show it as a short table."),
  p("money", "Should I give credit to this customer", "A customer wants to buy [amount] worth on credit. Here is what I know about them: [details]. List the questions I should ask myself, the risks, and a safe limit to start with."),
  p("money", "Price list that is easy to read", "Turn this rough price list into a clean one for my counter and WhatsApp: [paste prices]. Group items, round odd prices sensibly, and add a line about GST if prices include it."),
  p("money", "Is this discount worth it", "A supplier offers [discount] if I buy [quantity] of [product] now instead of [usual quantity]. I usually sell [monthly sales] a month. Work out if the deal is worth it, counting the money stuck in stock."),
  p("money", "Explain my numbers to a bank", "I want a loan of [amount] for [purpose]. My yearly sales are [sales] and profit is about [profit]. Write a short, honest summary I can give the bank officer, and list the papers I should bring."),
  p("money", "Break-even in plain words", "My fixed costs are [fixed costs] a month. On each sale I earn about [profit per sale] after costs. Tell me how many sales I need each month to break even, and what changes would lower that number."),
  p("money", "Weekly cash check", "Make a 5-minute weekly checklist to keep track of cash in my [type of business]: money in, money out, money owed to me, and money I owe. Keep it simple enough for a notebook."),

  // Stock, staff and suppliers
  p("operations", "What to reorder this week", "Here are my stock levels and weekly sales: [paste item, stock, weekly sales]. Tell me what to reorder, how much, and which items are sitting too long on the shelf."),
  p("operations", "Clear old stock", "These items have not sold for [number of months]: [list items]. Suggest ways to clear each one without a big loss, such as bundles, combo offers or returns to the supplier."),
  p("operations", "Daily opening and closing checklist", "Write a short opening and closing checklist for my [type of business] that a new staff member can follow. Include cash, cleaning, display and safety. Use simple words."),
  p("operations", "Train a new staff member", "I am hiring someone to [job role] at my shop. Make a 5-day training plan: what to teach each day, how to check they learned it, and the 3 mistakes new staff usually make."),
  p("operations", "Ask a supplier for a better rate", "I buy about [quantity] of [product] every month from [supplier name] at [current rate]. Write a polite message asking for a better rate or better credit terms, giving reasons they would agree."),
  p("operations", "Compare two suppliers", "Supplier A offers [details of A]. Supplier B offers [details of B]. Compare them on price, credit days, delivery and reliability, and tell me which suits a small shop like mine and why."),
  p("operations", "Clear job description", "Write a short job post for a [job role] at [shop name] in [town]. Include duties, timings, salary range [salary range] and who should apply. Suitable for WhatsApp groups and a notice board."),
  p("operations", "Fix a repeated mistake", "This keeps going wrong at my shop: [describe the problem]. Ask me 3 questions to find the cause, then suggest a simple fix and a way to check it is working."),
  p("operations", "Staff weekly schedule", "I have [number] staff and my shop is open [opening hours], [days open]. Make a fair weekly schedule that covers busy hours [busy hours] and gives everyone one day off."),
  p("operations", "Organise my shop layout", "My shop is about [size] and I sell [main products]. Suggest how to arrange shelves so best sellers are easy to find and add-on items sit near the billing counter."),

  // Plan and decide
  p("decide", "Think through a big decision", "I am deciding whether to [decision]. Ask me the important questions one at a time, then give the strongest reasons for and against, and what would change your view."),
  p("decide", "One-page plan for a new idea", "I want to start [business idea] in [town] with about [budget]. Write a one-page plan: who buys, what to sell first, costs, how to get the first 20 customers, and the biggest risk."),
  p("decide", "Check an idea before spending money", "Before I spend money on [idea], give me 5 cheap ways to test whether people actually want it, each doable in under a week."),
  p("decide", "Set goals for the next 90 days", "My business is [describe business]. Help me pick 3 goals for the next 90 days that are clear and measurable, with weekly steps for each."),
  p("decide", "What would a smart competitor do", "Imagine a sharp new competitor opens next to [shop name]. What would they do better than me? List 5 things, then tell me which 2 I should fix first."),
  p("decide", "Pros and cons table", "Make a simple table comparing [option one] and [option two] for my situation: [describe situation]. Score each on cost, effort, risk and benefit, then give a recommendation."),
  p("decide", "Plan for a busy season", "My busy season is [months]. Make a checklist to prepare 6 weeks before: stock, staff, cash, offers and posts. Put it in order by week."),
  p("decide", "Yearly review of my business", "Here is how my year went: [sales, wins, problems]. Help me write an honest yearly review: what worked, what did not, and 3 changes for next year."),
  p("decide", "Is it time to go online", "I sell [products] from a shop in [town]. Should I start selling online? Ask me about my products, margins and time, then suggest the simplest first step if it makes sense."),
  p("decide", "Find my weakest link", "Here is how a customer goes from first hearing about me to paying: [describe steps]. Point out where I am most likely losing customers and one fix for each weak step."),

  // Letters, emails and documents
  p("writing", "Make my message sound professional", "Rewrite this message so it sounds clear and professional, but still like me: [paste message]. Keep the meaning the same and make it shorter if you can."),
  p("writing", "Formal letter to an office", "Write a formal letter to [office or department] about [issue]. Include the facts: [facts]. Polite, firm and under one page. Leave places for my name, address and date."),
  p("writing", "Quotation email", "Write an email sending a quotation for [items or service] to [customer name]. Include validity of [number of days] days, payment terms [terms] and a line inviting questions. Keep it short."),
  p("writing", "Explain a complicated document", "Here is a document I received: [paste text]. Explain in simple words what it says, what I need to do, and any dates or amounts I must not miss."),
  p("writing", "Short notice for customers", "Write a notice for my shop and WhatsApp about [change, like new timings or holiday], starting [date]. Clear, polite, under 50 words."),
  p("writing", "Complaint to a company", "I have a problem with [company] about [issue] since [date]. Write a complaint email that states the facts, what I want them to do, and a reasonable deadline."),
  p("writing", "Agreement points to discuss", "I am making a deal with [other party] for [what the deal is]. List the points we should agree in writing, such as payment, timelines and what happens if something goes wrong. I will check them with a lawyer."),
  p("writing", "Translate for a customer", "Translate this message into simple [language], keeping it friendly and natural, not word for word: [paste message]."),
  p("writing", "Summarise a long chat", "Here is a long WhatsApp chat with [person or group]: [paste chat]. Summarise what was decided, who will do what, and anything still open."),
  p("writing", "Write my business bio", "Write a short bio for [shop name] for Google, Instagram and a visiting card. Facts: [what you sell, since when, town, what makes you different]. Three versions: 150, 60 and 20 words."),

  // Jobs, CV and learning
  p("career", "Fix my CV for this job", "Here is my CV: [paste CV]. Here is the job post: [paste job post]. Rewrite my CV points so they match what this job wants, without adding anything untrue."),
  p("career", "Practice interview", "Act as an interviewer for a [job title] role. Ask me one question at a time, wait for my answer, then tell me how to make it stronger. Start with an easy question."),
  p("career", "Cover message for a job", "Write a short message to apply for [job title] at [company]. Mention my main strength [strength] and one result I achieved [result]. Under 120 words."),
  p("career", "Learn a new skill in 30 days", "I want to learn [skill] in 30 days with [time per day] a day. Make a day-by-day plan using free resources, with a small task to practise each day."),
  p("career", "Explain this topic simply", "Explain [topic] as if I am new to it. Use an everyday Indian example, then check my understanding with 3 quick questions."),
  p("career", "Prepare for salary talk", "I have an offer for [job title] at [offered salary]. Help me decide what to ask for and write 3 polite ways to ask for more, with reasons."),
  p("career", "LinkedIn headline and about section", "Write a LinkedIn headline and a short About section for me. I am a [role] with [years] years in [field], good at [skills]. Sound confident but not boastful."),
  p("career", "Study plan for an exam", "I have an exam on [exam name] in [number of weeks] weeks. Topics: [list topics]. Make a weekly study plan with revision days and mock tests."),
  p("career", "Turn notes into flash cards", "Turn these notes into 15 question-and-answer flash cards for revision: [paste notes]. Keep each answer to one or two lines."),
  p("career", "Career switch plan", "I work as a [current job] and want to move into [new field]. List the skills I already have that help, the gaps, and a 6-month plan to switch."),

  // Travel and tour business
  p("travel", "Day-by-day itinerary", "Make a [number of days]-day itinerary for [destination] for [group type, like a family of four] travelling in [month]. Include travel time between places and one rest slot each day."),
  p("travel", "Clear tour quotation", "Write a quotation message for a [destination] tour for [number of people] from [date]. Include what is included [inclusions], not included [exclusions], and the price [price]. Easy to read on WhatsApp."),
  p("travel", "Reply to a travel enquiry", "A customer asked: [paste enquiry]. Write a reply that thanks them, asks the 4 questions I need for a quote (dates, people, budget, hotel type), and promises a quote by [time]."),
  p("travel", "Packing list for a trip", "Make a packing list for [destination] in [month] for [type of traveller]. Group it by clothes, documents, medicines kit and gadgets. Keep it short."),
  p("travel", "Explain cancellation rules kindly", "My cancellation rules are: [paste rules]. Rewrite them in simple, kind words that a customer will understand, with a small example of a refund."),
  p("travel", "Pilgrimage trip plan", "Plan a [number of days]-day pilgrimage to [place] for elderly travellers. Keep walking low, add rest breaks, and note the best time of day for each visit."),
  p("travel", "Post-trip feedback message", "Write a message to send customers 2 days after they return from a trip with [agency name]. Ask how it went, ask for a review, and offer something for their next trip."),
  p("travel", "Weekend trips from my city", "List 8 weekend trip ideas within [distance] of [city], with the best season, rough cost per person and who each suits."),
  p("travel", "Group tour announcement", "Write a post announcing a group tour to [destination] on [dates] at [price per person]. Include 3 highlights, seats left [seats], and how to book."),
  p("travel", "Handle a delayed trip complaint", "A customer's trip had a problem: [what happened]. Write a reply that says sorry, explains what happened, and offers [what you can offer] to make it right."),

  // Your time and week
  p("you", "Plan my week", "Here is what I have to do this week: [list tasks]. Sort them into must do, should do and can wait, and plan them across the days around my shop hours [hours]."),
  p("you", "Morning routine for a busy owner", "I wake at [time] and open the shop at [time]. Suggest a simple 30-minute morning routine that helps me plan the day without extra stress."),
  p("you", "Turn a messy list into steps", "Here is everything on my mind: [paste list]. Turn it into clear next steps, one action each, and tell me which 3 to do today."),
  p("you", "Say no politely", "Someone asked me to [request], but I do not have time. Write a polite way to say no that keeps the relationship good."),
  p("you", "Weekly review in 10 minutes", "Give me 6 questions to answer every [day of the week] about my week: what went well, what did not, and what to change. Keep them short."),
  p("you", "Delegate a task", "I want to hand over [task] to [person]. Write clear instructions: the goal, the steps, what good looks like and when to check with me."),
  p("you", "Family and work balance", "I work [hours] a day at my business and want more time with family. Suggest 5 practical changes to my routine that do not hurt sales."),
  p("you", "Habit tracker that sticks", "I want to build the habit of [habit]. Suggest a tiny version to start, a way to track it on my phone, and what to do on days I miss it."),
  p("you", "Prepare for an important meeting", "I have a meeting with [person or company] about [topic]. Help me list my goals, the questions they may ask, and short answers I can prepare."),
  p("you", "End-of-day shutdown", "Write a 5-minute end-of-day checklist for me as a [your role]: close the day's numbers, note pending work for tomorrow, and switch off from work."),
];

export const CLAUDE_PROMPT_COUNT = CLAUDE_PROMPTS_2027.length;

export function promptsInSection(id: string): SectionPrompt[] {
  return CLAUDE_PROMPTS_2027.filter((x) => x.section === id);
}

/** A stable id for a prompt, from its section and title. */
export function promptId(x: SectionPrompt): string {
  return `${x.section}-${x.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}
