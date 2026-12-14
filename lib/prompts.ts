// Prompt library (Phase 5). All 194,750 prompts are original, written for
// Indian beginners in plain English. 4,750 are free on the site (25 per
// category); 190,000 more are in the paid packs (1,000 per category). They are NEUTRAL: each one works in
// any AI chat tool (ChatGPT, Claude, Gemini, Copilot and others). Nothing
// here was copied from any other prompt site.

import type { Prompt, PromptCategory } from "./prompt-types";
export type { Prompt, PromptCategory } from "./prompt-types";

export const PROMPT_CATEGORIES: PromptCategory[] = [
  { slug: "art", label: "Art", emoji: "🎨", blurb: "Ideas, styles and inspiration for drawings, paintings and crafts.", caption: "Draw it, paint it, make it yours." },
  { slug: "business", label: "Business", emoji: "💼", blurb: "Plans, ideas and everyday help for small businesses.", caption: "Small business, big ideas." },
  { slug: "design", label: "Design", emoji: "🖌️", blurb: "Logos, posters, colours and layouts that look professional.", caption: "Make it look like a pro made it." },
  { slug: "finance", label: "Finance", emoji: "💰", blurb: "Budgets, saving, investing and money explained simply.", caption: "Money, made simple." },
  { slug: "hr", label: "HR", emoji: "👥", blurb: "Hiring, interviews, job posts and team messages.", caption: "Hire well, write it right." },
  { slug: "health", label: "Health", emoji: "💪", blurb: "Meal plans, workouts and healthy everyday habits.", caption: "Feel better, one small step at a time." },
  { slug: "learning", label: "Learning", emoji: "📚", blurb: "Study plans, simple explanations and exam practice.", caption: "Learn it once, remember it forever." },
  { slug: "legal", label: "Legal", emoji: "⚖️", blurb: "Everyday legal letters and documents, explained simply.", caption: "Paperwork, without the headache." },
  { slug: "marketing", label: "Marketing", emoji: "📣", blurb: "Ads, offers and campaigns that bring customers in.", caption: "Get noticed, get customers." },
  { slug: "seo", label: "SEO", emoji: "🔍", blurb: "Help people find your website on Google.", caption: "Be the first name on Google." },
  { slug: "social-media", label: "Social Media", emoji: "📱", blurb: "Posts, captions and reels for Instagram, YouTube and more.", caption: "Posts people actually stop for." },
  { slug: "writing", label: "Writing", emoji: "✍️", blurb: "Emails, stories, speeches and anything in words.", caption: "The right words, ready to copy." },
  { slug: "photo", label: "Photo", emoji: "📸", blurb: "Realistic AI photos and portraits — couples, family, festivals, travel and more.", caption: "Turn your photos into movie scenes." },
  { slug: "cooking", label: "Cooking", emoji: "🍳", blurb: "Recipes, meal ideas and kitchen help for everyday Indian cooking.", caption: "Cook something good today." },
  { slug: "travel", label: "Travel", emoji: "✈️", blurb: "Trip plans, packing lists and travel help for India and abroad.", caption: "Your next trip, planned in minutes." },
  { slug: "technology", label: "Technology", emoji: "💻", blurb: "Phones, apps, computers and everyday tech explained simply.", caption: "Tech, without the jargon." },
  { slug: "sports", label: "Sports", emoji: "⚽", blurb: "Training plans, match talk and sports explained for beginners.", caption: "Play smarter, cheer louder." },
  { slug: "parenting", label: "Parenting & Family", emoji: "👨‍👩‍👧", blurb: "Everyday help for parents and families with young children.", caption: "Little hands, big questions, simple answers." },
  { slug: "farming", label: "Farming & Agriculture", emoji: "🌾", blurb: "Crop plans, soil, water and selling produce, for Indian farmers.", caption: "Grow more, worry less." },
  { slug: "photography", label: "Photography", emoji: "📷", blurb: "Photo ideas, camera settings and editing for beginners.", caption: "Take photos worth keeping." },
  { slug: "music", label: "Music", emoji: "🎵", blurb: "Learning music, practice plans and songs for beginners.", caption: "Find your tune." },
  { slug: "home-living", label: "Home & Living", emoji: "🏠", blurb: "Cleaning, organising and running a home smoothly.", caption: "A home that runs itself." },
  { slug: "pets", label: "Pets & Animals", emoji: "🐶", blurb: "Everyday care, food and training for pets at home.", caption: "Happy pets, happy home." },
  { slug: "fashion", label: "Fashion & Style", emoji: "👗", blurb: "Outfits, colours and style ideas for everyday life in India.", caption: "Look good, feel good." },
  { slug: "personal-growth", label: "Personal Growth", emoji: "🌱", blurb: "Habits, confidence and becoming better every day.", caption: "A little better every day." },
  { slug: "real-estate", label: "Real Estate & Housing", emoji: "🏘️", blurb: "Buying, renting and managing a home in India.", caption: "Find your place, without the confusion." },
  { slug: "environment", label: "Environment & Gardening", emoji: "🌿", blurb: "Plants, kitchen gardens and caring for nature at home.", caption: "Grow something green." },
  { slug: "festivals", label: "Festivals & Culture", emoji: "🪔", blurb: "Festival plans, traditions and celebrations in India.", caption: "Celebrate it properly." },
  { slug: "teaching", label: "Teaching & Tutoring", emoji: "🧑‍🏫", blurb: "Lesson plans, explaining topics and running tuition classes.", caption: "Teach it so they get it." },
  { slug: "languages", label: "Languages", emoji: "🗣️", blurb: "Learning a new language, one small step at a time.", caption: "Say it in another language." },
  { slug: "science", label: "Science Explained", emoji: "🔬", blurb: "Everyday science explained in simple words, with examples.", caption: "Science, finally simple." },
  { slug: "history", label: "History & General Knowledge", emoji: "🏛️", blurb: "Indian and world history, simply told, plus GK practice.", caption: "The past, simply told." },
  { slug: "movies", label: "Movies & Entertainment", emoji: "🎬", blurb: "Films, shows and entertainment ideas for family time.", caption: "Family movie night, sorted." },
  { slug: "books", label: "Books & Reading", emoji: "📖", blurb: "Reading plans, book ideas and notes for book lovers.", caption: "Your next good read." },
  { slug: "shopping", label: "Shopping & Deals", emoji: "🛍️", blurb: "Smart shopping, comparing prices and avoiding traps.", caption: "Shop smart, spend less." },
  { slug: "vehicles", label: "Vehicles & Driving", emoji: "🚗", blurb: "Buying, driving and maintaining a car or bike in India.", caption: "Drive with confidence." },
  { slug: "weddings", label: "Weddings & Events", emoji: "💍", blurb: "Planning weddings and family functions, step by step.", caption: "Your big day, planned calmly." },
  { slug: "elder-care", label: "Elder Care", emoji: "👴", blurb: "Caring for elderly parents and grandparents at home.", caption: "Care that shows love." },
  { slug: "productivity", label: "Productivity & Habits", emoji: "⏰", blurb: "Focus, routines and getting things done without stress.", caption: "Get more done, with less stress." },
  { slug: "relationships", label: "Relationships & Communication", emoji: "💬", blurb: "Talking, listening and keeping relationships strong.", caption: "Talking, listening and keeping relationships strong." },
  { slug: "public-speaking", label: "Public Speaking", emoji: "🎤", blurb: "Speeches, stage confidence and speaking clearly.", caption: "Speak up, and be heard." },
  { slug: "coding", label: "Coding for Beginners", emoji: "⌨️", blurb: "First steps in coding, explained without jargon.", caption: "Your first line of code, explained simply." },
  { slug: "safety", label: "Safety & First Aid", emoji: "🛟", blurb: "Staying safe at home and outside, and what to do in an emergency.", caption: "Be ready before trouble comes." },
  { slug: "government-schemes", label: "Government Schemes & Documents", emoji: "📋", blurb: "Government schemes, certificates and paperwork, explained simply.", caption: "Schemes and paperwork, finally simple." },
  { slug: "home-repair", label: "Home Repair & DIY", emoji: "🔧", blurb: "Small fixes around the house, tools and finding the right help.", caption: "Fix it yourself, safely." },
  { slug: "beauty", label: "Beauty & Grooming", emoji: "💅", blurb: "Skin care, hair care and looking good on a budget.", caption: "Look good, spend less." },
  { slug: "exams", label: "Exams & Competitive Tests", emoji: "📝", blurb: "Preparing for school exams and competitive tests in India.", caption: "Study smart, score better." },
  { slug: "volunteering", label: "Volunteering & Community", emoji: "🤝", blurb: "Helping neighbours, blood donation and community service.", caption: "Small help, big difference." },
  { slug: "astrology", label: "Astrology & Horoscopes", emoji: "🔮", blurb: "Daily horoscopes, kundli basics and astrology explained simply.", caption: "Stars, signs and simple answers." },
  { slug: "ayurveda", label: "Ayurveda & Natural Wellness", emoji: "🪷", blurb: "Ayurvedic routines, home remedies and natural wellness.", caption: "Old wisdom for everyday wellness." },
  { slug: "yoga", label: "Yoga & Breathing", emoji: "🧘", blurb: "Yoga poses, breathing exercises and daily practice for beginners.", caption: "Breathe in, stretch out, feel calm." },
  { slug: "temples", label: "Temples & Darshan", emoji: "🛕", blurb: "Temple visits, darshan planning, pujas and traditions.", caption: "Plan your darshan, without the rush." },
  { slug: "career", label: "Career & Jobs", emoji: "💼", blurb: "Job search, interviews, CVs and growing at work.", caption: "Your next job, step by step." },
  { slug: "freelancing", label: "Freelancing & Gig Work", emoji: "🧑‍💻", blurb: "Earning as a freelancer, finding clients and managing gig work.", caption: "Work for yourself, on your terms." },
  { slug: "youtube", label: "YouTube & Content Creation", emoji: "▶️", blurb: "Starting a channel, video ideas and growing an audience.", caption: "Your channel, from first video to fans." },
  { slug: "podcasting", label: "Podcasting", emoji: "🎙️", blurb: "Starting a podcast, episode ideas and recording simply.", caption: "Your voice, on air." },
  { slug: "visa", label: "Visa & Travel Documents", emoji: "🛂", blurb: "Visa forms, documents and interview prep for travelling abroad.", caption: "Papers ready, trip ready." },
  { slug: "mental-health", label: "Mental Health & Calm", emoji: "🌸", blurb: "Coping with stress, anxiety and low days, in simple words.", caption: "Calm days start with small steps." },
  { slug: "baking", label: "Baking & Desserts", emoji: "🍰", blurb: "Cakes, breads and desserts, baked at home step by step.", caption: "Fresh from your own oven." },
  { slug: "dance", label: "Dance & Movement", emoji: "💃", blurb: "Learning dance, classical and folk steps, and practising at home.", caption: "Find your rhythm." },
  { slug: "videography", label: "Videography & Reels", emoji: "🎥", blurb: "Shooting videos, reels and family films with a phone.", caption: "Shoot it like a pro, on your phone." },
  { slug: "gaming", label: "Gaming & Esports", emoji: "🎮", blurb: "Games, gaming tips and esports explained for beginners.", caption: "Play better, have more fun." },
  { slug: "chess", label: "Chess & Board Games", emoji: "♟️", blurb: "Chess, carrom and board games for family game nights.", caption: "Your move, made smarter." },
  { slug: "jokes", label: "Jokes & Fun", emoji: "😄", blurb: "Clean jokes, riddles and fun for family and friends.", caption: "A laugh for every day." },
  { slug: "shayari", label: "Shayari & Poetry", emoji: "✍️", blurb: "Shayari, poems and lines for every mood and occasion.", caption: "Words that touch the heart." },
  { slug: "tax-filing", label: "Tax Filing in India", emoji: "🧾", blurb: "Income tax, ITR filing and saving tax, explained simply.", caption: "File your taxes, without the fear." },
  { slug: "investing", label: "Investing & Stocks", emoji: "📈", blurb: "Shares, mutual funds and investing basics for beginners.", caption: "Grow your money, step by step." },
  { slug: "saving-money", label: "Saving Money Daily", emoji: "💰", blurb: "Small daily habits to save money at home and while shopping.", caption: "Small savings, big difference." },
  { slug: "insurance", label: "Insurance Explained", emoji: "🛡️", blurb: "Health, life, vehicle and home insurance, simply explained.", caption: "Covered for life's surprises." },
  { slug: "loans", label: "Loans & Credit", emoji: "💳", blurb: "Personal, home and vehicle loans, EMIs and credit scores.", caption: "Borrow smart, repay on time." },
  { slug: "upi-payments", label: "UPI & Digital Payments", emoji: "📱", blurb: "UPI, wallets and paying safely online.", caption: "Pay in seconds, safely." },
  { slug: "retirement", label: "Retirement Planning", emoji: "🌄", blurb: "Planning money and life for a calm retirement.", caption: "Plan today, relax tomorrow." },
  { slug: "ecommerce", label: "Selling Online", emoji: "🛒", blurb: "Selling on Amazon, Meesho and WhatsApp, step by step.", caption: "Sell online, from your own home." },
  { slug: "gold", label: "Gold & Jewellery Buying", emoji: "🪙", blurb: "Buying gold, checking purity and caring for jewellery.", caption: "Buy gold with confidence." },
  { slug: "crypto", label: "Cryptocurrency Basics", emoji: "₿", blurb: "Bitcoin and crypto explained simply, with the risks.", caption: "Crypto, clearly explained — risks included." },
  { slug: "accounting", label: "Bookkeeping for Small Shops", emoji: "🧮", blurb: "Accounts, bills and GST basics for a small shop.", caption: "Your shop's accounts, sorted." },
  { slug: "gst", label: "GST for Small Business", emoji: "🏷️", blurb: "GST registration, filing and billing, simply explained.", caption: "GST, without the confusion." },
  { slug: "negotiation", label: "Negotiation & Persuasion", emoji: "🎯", blurb: "Getting better deals and agreements, at work and at home.", caption: "Ask better, get more." },
  { slug: "fitness", label: "Fitness & Exercise", emoji: "🏋️", blurb: "Workouts, walking plans and staying active at home.", caption: "Stronger every day." },
  { slug: "diet", label: "Diet & Healthy Eating", emoji: "🥗", blurb: "Meal plans, balanced diets and eating well on a budget.", caption: "Eat well, feel well." },
  { slug: "weight-loss", label: "Weight Loss & Management", emoji: "⚖️", blurb: "Losing weight safely and keeping it off.", caption: "Lighter, one step at a time." },
  { slug: "sleep", label: "Better Sleep", emoji: "😴", blurb: "Sleeping well, fixing sleep routines and waking fresh.", caption: "Sleep better, wake brighter." },
  { slug: "diabetes", label: "Living with Diabetes", emoji: "🩺", blurb: "Food, sugar checks and daily life with diabetes.", caption: "Living well with diabetes." },
  { slug: "pregnancy", label: "Pregnancy & New Mothers", emoji: "🤰", blurb: "Pregnancy care, food and preparing for a baby.", caption: "Nine months, step by step." },
  { slug: "baby-care", label: "Baby Care (0–1 Year)", emoji: "👶", blurb: "Feeding, sleep and care for a newborn baby.", caption: "Your baby's first year, gently guided." },
  { slug: "child-health", label: "Children's Health", emoji: "🧒", blurb: "Common childhood illness, food and doctor visits.", caption: "Healthy kids, happy home." },
  { slug: "eye-care", label: "Eye Care & Vision", emoji: "👓", blurb: "Eye strain, glasses and protecting your eyes.", caption: "See clearly, for longer." },
  { slug: "dental", label: "Dental Care", emoji: "🦷", blurb: "Teeth, brushing, dentist visits and braces.", caption: "A healthy smile, every day." },
  { slug: "interior-design", label: "Interior Design", emoji: "🛋️", blurb: "Colours, furniture and making a home look good.", caption: "A home that feels like you." },
  { slug: "vastu", label: "Vastu for Homes", emoji: "🧭", blurb: "Vastu tips for rooms, entrances and furniture placement.", caption: "A home in harmony." },
  { slug: "feng-shui", label: "Feng Shui", emoji: "☯️", blurb: "Feng shui for home, wealth and calm.", caption: "Balance your home, calm your mind." },
  { slug: "pest-control", label: "Pest Control at Home", emoji: "🐜", blurb: "Ants, cockroaches, mosquitoes and keeping them out.", caption: "Keep the bugs out, for good." },
  { slug: "plumbing", label: "Home Plumbing", emoji: "🚰", blurb: "Taps, leaks, drains and finding a plumber.", caption: "Fix the leak, find the plumber." },
  { slug: "electrical-work", label: "Home Electricals", emoji: "💡", blurb: "Switches, fans, wiring safety and finding an electrician.", caption: "Safe wiring, bright rooms." },
  { slug: "carpentry", label: "Carpentry & Woodwork", emoji: "🪵", blurb: "Woodwork, furniture repair and finding a carpenter.", caption: "Wood, done right." },
  { slug: "house-painting", label: "Painting Walls", emoji: "🖌️", blurb: "Painting rooms, choosing colours and hiring painters.", caption: "Fresh paint, fresh home." },
  { slug: "appliances", label: "Home Appliances", emoji: "🔌", blurb: "Buying, using and repairing fridges, washing machines and fans.", caption: "Buy smart, use them well." },
  { slug: "water", label: "Water at Home", emoji: "💧", blurb: "Water purifiers, storage, saving water and borewells.", caption: "Clean water, every day." },
  { slug: "solar", label: "Solar Power at Home", emoji: "☀️", blurb: "Solar panels, savings and subsidies for homes.", caption: "Sunlight into savings." },
  { slug: "security", label: "Home Security", emoji: "🔒", blurb: "Locks, cameras and keeping a home safe.", caption: "A safe home, day and night." },
  { slug: "moving-house", label: "Moving House", emoji: "📦", blurb: "Packing, movers and settling into a new home.", caption: "Move in, settle in." },
  { slug: "housewarming", label: "Housewarming & Griha Pravesh", emoji: "🎉", blurb: "Housewarming plans, pujas and hosting guests.", caption: "A warm start in a new home." },
  { slug: "street-food", label: "Street Food of India", emoji: "🌮", blurb: "Street food dishes, where to try them and making them at home.", caption: "India's best street flavours." },
  { slug: "south-indian-food", label: "South Indian Cooking", emoji: "🍛", blurb: "Dosas, idlis, sambar and South Indian meals.", caption: "Dosas, idlis and more." },
  { slug: "north-indian-food", label: "North Indian Cooking", emoji: "🍲", blurb: "Curries, rotis and North Indian meals.", caption: "Curries and comfort food." },
  { slug: "jain-food", label: "Jain Cooking", emoji: "🥬", blurb: "Jain recipes without root vegetables, for daily meals and festivals.", caption: "Jain meals, made with care." },
  { slug: "vegan-food", label: "Vegan Cooking", emoji: "🥦", blurb: "Plant-based meals without dairy or eggs.", caption: "Plant-based and delicious." },
  { slug: "tiffin", label: "Tiffin & Lunchbox Ideas", emoji: "🍱", blurb: "School and office lunchbox ideas, packed quickly.", caption: "Lunchboxes, packed with love." },
  { slug: "snacks", label: "Snacks & Tea-Time", emoji: "🍿", blurb: "Evening snacks, namkeen and tea-time treats.", caption: "Tea-time, sorted." },
  { slug: "sweets", label: "Indian Sweets & Desserts", emoji: "🍬", blurb: "Ladoos, barfis, kheer and festival sweets.", caption: "Sweet moments, homemade." },
  { slug: "pickles", label: "Pickles & Preserves", emoji: "🫙", blurb: "Mango pickle, lemon pickle and preserving food at home.", caption: "Grandma's pickle jar, at home." },
  { slug: "spices", label: "Spices & Masalas", emoji: "🌶️", blurb: "Indian spices, masala mixes and using them right.", caption: "The right masala, every time." },
  { slug: "tea-coffee", label: "Tea & Coffee", emoji: "☕", blurb: "Chai, filter coffee and making the perfect cup.", caption: "The perfect cup, every morning." },
  { slug: "juices", label: "Juices & Drinks", emoji: "🧃", blurb: "Fresh juices, lassi, buttermilk and summer drinks.", caption: "Fresh, cool and healthy." },
  { slug: "fasting-food", label: "Fasting Recipes", emoji: "🍽️", blurb: "Vrat recipes, fasting rules and foods for fast days.", caption: "Vrat meals, made simple." },
  { slug: "restaurant-food", label: "Eating Out", emoji: "🍴", blurb: "Choosing restaurants, ordering well and eating out on a budget.", caption: "Eat out well, spend less." },
  { slug: "food-storage", label: "Storing Food Right", emoji: "🧊", blurb: "Fridge storage, leftovers and keeping food fresh.", caption: "Keep food fresh, waste less." },
  { slug: "tirumala", label: "Tirumala & Tirupati", emoji: "🙏", blurb: "Tirumala darshan, tickets, rooms and planning the trip.", caption: "Darshan, planned without the rush." },
  { slug: "char-dham", label: "Char Dham Yatra", emoji: "🏔️", blurb: "Kedarnath, Badrinath, Gangotri and Yamunotri yatra planning.", caption: "Four dhams, one smooth yatra." },
  { slug: "kerala-travel", label: "Kerala Travel", emoji: "🌴", blurb: "Backwaters, hill stations and Kerala trip plans.", caption: "God's own country, planned right." },
  { slug: "goa-travel", label: "Goa Travel", emoji: "🏖️", blurb: "Beaches, stays and Goa trip plans.", caption: "Sun, sand and a plan that works." },
  { slug: "dubai-travel", label: "Dubai Travel", emoji: "🌆", blurb: "Dubai trip plans, visas, stays and Jain food.", caption: "Dubai, with Jain food sorted." },
  { slug: "singapore-travel", label: "Singapore Travel", emoji: "🇸🇬", blurb: "Singapore trip plans, Sentosa and family travel.", caption: "Singapore, family-ready." },
  { slug: "thailand-travel", label: "Thailand Travel", emoji: "🇹🇭", blurb: "Bangkok, Pattaya and Thailand trip plans.", caption: "Thailand, without the guesswork." },
  { slug: "europe-travel", label: "Europe Travel", emoji: "🇪🇺", blurb: "Europe trip plans, Schengen visa and city guides.", caption: "Europe, from visa to city walks." },
  { slug: "usa-travel", label: "USA Travel", emoji: "🇺🇸", blurb: "USA trip plans, visas and city guides.", caption: "America, planned end to end." },
  { slug: "hill-stations", label: "Hill Stations of India", emoji: "⛰️", blurb: "Ooty, Munnar, Shimla and mountain trip plans.", caption: "Cool air, clear plans." },
  { slug: "beaches", label: "Beaches of India", emoji: "🏝️", blurb: "Beach destinations, stays and beach trip plans.", caption: "Beaches, stays and sunsets." },
  { slug: "road-trips", label: "Road Trips in India", emoji: "🛣️", blurb: "Driving routes, stops and planning a road trip.", caption: "Hit the road, with a plan." },
  { slug: "train-travel", label: "Train Travel in India", emoji: "🚆", blurb: "Booking trains, Tatkal, food and sleeper tips.", caption: "Tatkal to sleeper, sorted." },
  { slug: "flight-travel", label: "Flying in India", emoji: "🛫", blurb: "Booking flights, check-in, baggage and airport tips.", caption: "Fly easy, from booking to baggage." },
  { slug: "honeymoon", label: "Honeymoon Planning", emoji: "🌹", blurb: "Honeymoon destinations and planning a first trip together.", caption: "A first trip to remember." },
  { slug: "solo-travel", label: "Solo Travel", emoji: "🎒", blurb: "Travelling alone safely, planning and packing.", caption: "Alone, but never unprepared." },
  { slug: "family-travel", label: "Family Travel with Kids", emoji: "🧳", blurb: "Trips with children, packing and keeping kids happy.", caption: "Kids happy, parents relaxed." },
  { slug: "senior-travel", label: "Senior Citizen Travel", emoji: "👵", blurb: "Travel for elderly parents, comfort and slow itineraries.", caption: "Slow trips, full comfort." },
  { slug: "budget-travel", label: "Budget Travel", emoji: "💵", blurb: "Travelling India on a small budget, stays and food.", caption: "Small budget, big trip." },
  { slug: "passport", label: "Passport in India", emoji: "📘", blurb: "Applying, renewing and correcting a passport.", caption: "Passport, without the running around." },
  { slug: "aadhaar", label: "Aadhaar & PAN", emoji: "🪪", blurb: "Aadhaar, PAN and linking documents, simply explained.", caption: "Documents, linked and done." },
  { slug: "diwali", label: "Diwali", emoji: "✨", blurb: "Diwali cleaning, gifts, puja and celebrations.", caption: "Diwali, bright and organised." },
  { slug: "holi", label: "Holi", emoji: "🌈", blurb: "Holi colours, safety, food and celebrations.", caption: "Holi, colourful and safe." },
  { slug: "christmas", label: "Christmas", emoji: "🎄", blurb: "Christmas trees, gifts, food and celebrations.", caption: "Christmas, wrapped up and ready." },
  { slug: "eid", label: "Eid", emoji: "🌙", blurb: "Eid prayers, food, gifts and celebrations.", caption: "Eid, celebrated with joy." },
  { slug: "navratri", label: "Navratri", emoji: "🎊", blurb: "Navratri fasting, garba and celebrations.", caption: "Nine nights, one celebration." },
  { slug: "ramadan", label: "Ramadan", emoji: "🤲", blurb: "Fasting, prayers and iftar during Ramadan.", caption: "Ramadan, with patience and prayer." },
  { slug: "pongal", label: "Pongal", emoji: "🍚", blurb: "Pongal festival, food and celebrations.", caption: "Pongal, sweet and simple." },
  { slug: "onam", label: "Onam", emoji: "🌺", blurb: "Onam sadhya, pookkalam and celebrations.", caption: "Onam, flowers, food and family." },
  { slug: "raksha-bandhan", label: "Raksha Bandhan", emoji: "🎀", blurb: "Rakhi, gifts and celebrating siblings.", caption: "A thread that ties siblings together." },
  { slug: "karva-chauth", label: "Karva Chauth", emoji: "🌕", blurb: "Fasting, puja and celebrating Karva Chauth.", caption: "Karva Chauth, with love and patience." },
  { slug: "ganesh-chaturthi", label: "Ganesh Chaturthi", emoji: "🐘", blurb: "Ganesh idols, puja and visarjan.", caption: "Ganesh, welcomed home with joy." },
  { slug: "janmashtami", label: "Janmashtami", emoji: "🦚", blurb: "Krishna Janmashtami, puja and celebrations.", caption: "Krishna's birthday, celebrated simply." },
  { slug: "mahashivratri", label: "Mahashivratri", emoji: "🔱", blurb: "Shiva puja, fasting and temple visits.", caption: "A night for Shiva, kept simply." },
  { slug: "bhajans", label: "Bhajans & Devotional Songs", emoji: "🎶", blurb: "Bhajans, aartis and devotional singing.", caption: "Sing it, feel it, share it." },
  { slug: "mantras", label: "Mantras & Chanting", emoji: "📿", blurb: "Daily mantras, chanting and their meanings.", caption: "Chant it right, mean it truly." },
  { slug: "meditation", label: "Meditation & Mindfulness", emoji: "🧘‍♀️", blurb: "Meditation, breathing and finding calm.", caption: "Breathe in, calm down, begin." },
  { slug: "spirituality", label: "Spirituality Basics", emoji: "🌅", blurb: "Faith, prayer and simple spiritual practice.", caption: "Faith, made simple and everyday." },
  { slug: "jainism", label: "Jainism Basics", emoji: "🕊️", blurb: "Jain principles, festivals and daily practice.", caption: "Jain living, simple and kind." },
  { slug: "hinduism", label: "Hinduism Basics", emoji: "🕉️", blurb: "Hindu gods, festivals and daily practice.", caption: "Hindu life, explained simply." },
  { slug: "islam", label: "Islam Basics", emoji: "☪️", blurb: "Islamic beliefs, prayers and festivals.", caption: "Islam, beliefs and practice, simply." },
  { slug: "christianity", label: "Christianity Basics", emoji: "✝️", blurb: "Christian beliefs, prayers and festivals.", caption: "Christian faith, explained simply." },
  { slug: "sikhism", label: "Sikhism Basics", emoji: "☬", blurb: "Sikh beliefs, prayers and festivals.", caption: "Sikh life, explained simply." },
  { slug: "buddhism", label: "Buddhism Basics", emoji: "☸️", blurb: "Buddhist beliefs, meditation and practice.", caption: "Buddhist calm, explained simply." },
  { slug: "english", label: "Spoken English", emoji: "🇬🇧", blurb: "Speaking English confidently, daily practice.", caption: "Speak English, confidently." },
  { slug: "hindi", label: "Hindi Basics", emoji: "🇮🇳", blurb: "Learning Hindi, speaking and writing simply.", caption: "Hindi, spoken and written simply." },
  { slug: "tamil", label: "Tamil Basics", emoji: "🗨️", blurb: "Learning Tamil, speaking and writing simply.", caption: "Tamil, spoken and written simply." },
  { slug: "sanskrit", label: "Sanskrit Basics", emoji: "📜", blurb: "Learning Sanskrit, shlokas and meanings.", caption: "Sanskrit, shlokas and meanings." },
  { slug: "sign-language", label: "Sign Language", emoji: "🤟", blurb: "Learning Indian Sign Language basics.", caption: "Sign it, say it, connect." },
  { slug: "maths", label: "Maths Made Simple", emoji: "🔢", blurb: "Maths for school, exams and daily life.", caption: "Numbers, finally making sense." },
  { slug: "geography", label: "Geography of India", emoji: "🗺️", blurb: "States, rivers, mountains and maps of India.", caption: "India, mapped and easy." },
  { slug: "civics", label: "Civics & Constitution", emoji: "🧑‍⚖️", blurb: "Indian Constitution, rights and duties, simply explained.", caption: "Know your rights, simply." },
  { slug: "economics", label: "Economics Basics", emoji: "📊", blurb: "Money, markets and the Indian economy, simply explained.", caption: "Money and markets, explained." },
  { slug: "typing", label: "Typing & Keyboard Skills", emoji: "⌨️", blurb: "Learning to type fast in English and Hindi.", caption: "Faster fingers, fewer mistakes." },
  { slug: "handwriting", label: "Handwriting Improvement", emoji: "✏️", blurb: "Improving handwriting for school and exams.", caption: "Neater handwriting, one page at a time." },
  { slug: "memory", label: "Memory & Focus", emoji: "🧠", blurb: "Remembering better, revision and concentration.", caption: "Remember more, forget less." },
  { slug: "debate", label: "Debating Skills", emoji: "🗯️", blurb: "Debating, arguing a point and thinking on your feet.", caption: "Make your point, win the room." },
  { slug: "quiz", label: "GK Quiz & Trivia", emoji: "❓", blurb: "GK questions, quizzes and trivia for fun and exams.", caption: "Test yourself, learn something new." },
  { slug: "calligraphy", label: "Calligraphy & Lettering", emoji: "🖋️", blurb: "Beautiful lettering, calligraphy and hand-lettered cards.", caption: "Beautiful letters, by hand." },
  { slug: "embroidery", label: "Embroidery & Stitching", emoji: "🪡", blurb: "Embroidery stitches, patterns and projects.", caption: "Stitch something beautiful." },
  { slug: "knitting", label: "Knitting & Crochet", emoji: "🧶", blurb: "Knitting, crochet and making warm things by hand.", caption: "Warm knits, made by you." },
  { slug: "pottery", label: "Pottery & Clay", emoji: "🏺", blurb: "Clay pots, pottery wheel and glazing basics.", caption: "Clay in your hands, art in the making." },
  { slug: "candle-making", label: "Candle Making", emoji: "🕯️", blurb: "Making candles at home, scents and gifting.", caption: "Light up a room, handmade." },
  { slug: "soap-making", label: "Soap Making", emoji: "🧼", blurb: "Handmade soaps, ingredients and gifting.", caption: "Handmade soap, naturally good." },
  { slug: "origami", label: "Origami & Paper Craft", emoji: "🗞️", blurb: "Paper folding, cards and paper craft.", caption: "Fold paper into art." },
  { slug: "mehndi", label: "Mehndi & Henna", emoji: "🖐️", blurb: "Henna designs for hands, weddings and festivals.", caption: "Henna, beautiful and simple." },
  { slug: "rangoli", label: "Rangoli Designs", emoji: "🌼", blurb: "Rangoli patterns for Diwali and festivals.", caption: "Colourful rangoli, step by step." },
  { slug: "flower-arrangement", label: "Flower Arrangement", emoji: "💐", blurb: "Bouquets, garlands and flower decoration.", caption: "Flowers, arranged beautifully." },
  { slug: "guitar", label: "Guitar Basics", emoji: "🎸", blurb: "Learning guitar, chords and songs.", caption: "Strum your first song." },
  { slug: "piano", label: "Piano Basics", emoji: "🎹", blurb: "Learning piano, notes and songs.", caption: "Your first notes, played right." },
  { slug: "tabla", label: "Tabla & Indian Instruments", emoji: "🥁", blurb: "Tabla, harmonium and Indian instruments.", caption: "Feel the beat, learn the tabla." },
  { slug: "blogging", label: "Blogging Basics", emoji: "🌐", blurb: "Starting a blog, writing posts and growing readers.", caption: "Your blog, your voice." },
  { slug: "storytelling", label: "Storytelling", emoji: "📚", blurb: "Telling stories, bedtime stories and story ideas.", caption: "Stories worth telling." },
  { slug: "festival-offer-post", label: "Festival Offer Posts", emoji: "🪔", blurb: "WhatsApp posts, captions and flyers for a festival offer post: Diwali, Pongal, Eid, Christmas, Onam and other shop sales.", caption: "Festival sales, ready to post." },
  { slug: "vehicle-service-schedule", label: "10,000 km Service Schedule", emoji: "🛠️", blurb: "Plan a 10,000 km service schedule for a car, bike or scooter, with a checklist and a cost estimate in rupees.", caption: "Service due, with a plan." },
];

export function getPromptCategory(slug: string): PromptCategory | undefined {
  return PROMPT_CATEGORIES.find((c) => c.slug === slug);
}

export function promptsByCategory(slug: string): Prompt[] {
  return PROMPTS.filter((p) => p.category === slug);
}

export const FREE_PROMPTS_PER_CATEGORY = 25;

export function freePromptsByCategory(slug: string): Prompt[] {
  return PROMPTS.filter(
    (p) => p.category === slug && Number(p.id.split("-").pop()) <= FREE_PROMPTS_PER_CATEGORY
  );
}

export function packPromptCount(slug: string): number {
  return PROMPTS.filter((p) => p.category === slug).length - FREE_PROMPTS_PER_CATEGORY;
}

// First few paid prompts, for the locked preview on a category page.
// Only their titles are ever shown — the text stays in the paid pack.
export function previewPromptsByCategory(slug: string, n: number = 5): Prompt[] {
  return PROMPTS.filter(
    (p) => p.category === slug && Number(p.id.split("-").pop()) > FREE_PROMPTS_PER_CATEGORY
  ).slice(0, n);
}

import { ART_PROMPTS } from "./prompts-data/art";
import { BUSINESS_PROMPTS } from "./prompts-data/business";
import { DESIGN_PROMPTS } from "./prompts-data/design";
import { FINANCE_PROMPTS } from "./prompts-data/finance";
import { HR_PROMPTS } from "./prompts-data/hr";
import { HEALTH_PROMPTS } from "./prompts-data/health";
import { LEARNING_PROMPTS } from "./prompts-data/learning";
import { LEGAL_PROMPTS } from "./prompts-data/legal";
import { MARKETING_PROMPTS } from "./prompts-data/marketing";
import { SEO_PROMPTS } from "./prompts-data/seo";
import { SOCIAL_MEDIA_PROMPTS } from "./prompts-data/social-media";
import { WRITING_PROMPTS } from "./prompts-data/writing";
import { PHOTO_PROMPTS } from "./prompts-data/photo";
import { COOKING_PROMPTS } from "./prompts-data/cooking";
import { TRAVEL_PROMPTS } from "./prompts-data/travel";
import { TECHNOLOGY_PROMPTS } from "./prompts-data/technology";
import { SPORTS_PROMPTS } from "./prompts-data/sports";
import { PARENTING_PROMPTS } from "./prompts-data/parenting";
import { FARMING_PROMPTS } from "./prompts-data/farming";
import { PHOTOGRAPHY_PROMPTS } from "./prompts-data/photography";
import { MUSIC_PROMPTS } from "./prompts-data/music";
import { HOME_LIVING_PROMPTS } from "./prompts-data/home-living";
import { PETS_PROMPTS } from "./prompts-data/pets";
import { FASHION_PROMPTS } from "./prompts-data/fashion";
import { PERSONAL_GROWTH_PROMPTS } from "./prompts-data/personal-growth";
import { REAL_ESTATE_PROMPTS } from "./prompts-data/real-estate";
import { ENVIRONMENT_PROMPTS } from "./prompts-data/environment";
import { FESTIVALS_PROMPTS } from "./prompts-data/festivals";
import { TEACHING_PROMPTS } from "./prompts-data/teaching";
import { LANGUAGES_PROMPTS } from "./prompts-data/languages";
import { SCIENCE_PROMPTS } from "./prompts-data/science";
import { HISTORY_PROMPTS } from "./prompts-data/history";
import { MOVIES_PROMPTS } from "./prompts-data/movies";
import { BOOKS_PROMPTS } from "./prompts-data/books";
import { SHOPPING_PROMPTS } from "./prompts-data/shopping";
import { VEHICLES_PROMPTS } from "./prompts-data/vehicles";
import { WEDDINGS_PROMPTS } from "./prompts-data/weddings";
import { ELDER_CARE_PROMPTS } from "./prompts-data/elder-care";
import { PRODUCTIVITY_PROMPTS } from "./prompts-data/productivity";
import { RELATIONSHIPS_PROMPTS } from "./prompts-data/relationships";
import { PUBLIC_SPEAKING_PROMPTS } from "./prompts-data/public-speaking";
import { CODING_PROMPTS } from "./prompts-data/coding";
import { SAFETY_PROMPTS } from "./prompts-data/safety";
import { GOVERNMENT_SCHEMES_PROMPTS } from "./prompts-data/government-schemes";
import { HOME_REPAIR_PROMPTS } from "./prompts-data/home-repair";
import { BEAUTY_PROMPTS } from "./prompts-data/beauty";
import { EXAMS_PROMPTS } from "./prompts-data/exams";
import { VOLUNTEERING_PROMPTS } from "./prompts-data/volunteering";
import { ASTROLOGY_PROMPTS } from "./prompts-data/astrology";
import { AYURVEDA_PROMPTS } from "./prompts-data/ayurveda";
import { YOGA_PROMPTS } from "./prompts-data/yoga";
import { TEMPLES_PROMPTS } from "./prompts-data/temples";
import { CAREER_PROMPTS } from "./prompts-data/career";
import { FREELANCING_PROMPTS } from "./prompts-data/freelancing";
import { YOUTUBE_PROMPTS } from "./prompts-data/youtube";
import { PODCASTING_PROMPTS } from "./prompts-data/podcasting";
import { VISA_PROMPTS } from "./prompts-data/visa";
import { MENTAL_HEALTH_PROMPTS } from "./prompts-data/mental-health";
import { BAKING_PROMPTS } from "./prompts-data/baking";
import { DANCE_PROMPTS } from "./prompts-data/dance";
import { VIDEOGRAPHY_PROMPTS } from "./prompts-data/videography";
import { GAMING_PROMPTS } from "./prompts-data/gaming";
import { CHESS_PROMPTS } from "./prompts-data/chess";
import { JOKES_PROMPTS } from "./prompts-data/jokes";
import { SHAYARI_PROMPTS } from "./prompts-data/shayari";
import { TAX_FILING_PROMPTS } from "./prompts-data/tax-filing";
import { INVESTING_PROMPTS } from "./prompts-data/investing";
import { SAVING_MONEY_PROMPTS } from "./prompts-data/saving-money";
import { INSURANCE_PROMPTS } from "./prompts-data/insurance";
import { LOANS_PROMPTS } from "./prompts-data/loans";
import { UPI_PAYMENTS_PROMPTS } from "./prompts-data/upi-payments";
import { RETIREMENT_PROMPTS } from "./prompts-data/retirement";
import { ECOMMERCE_PROMPTS } from "./prompts-data/ecommerce";
import { GOLD_PROMPTS } from "./prompts-data/gold";
import { CRYPTO_PROMPTS } from "./prompts-data/crypto";
import { ACCOUNTING_PROMPTS } from "./prompts-data/accounting";
import { GST_PROMPTS } from "./prompts-data/gst";
import { NEGOTIATION_PROMPTS } from "./prompts-data/negotiation";
import { FITNESS_PROMPTS } from "./prompts-data/fitness";
import { DIET_PROMPTS } from "./prompts-data/diet";
import { WEIGHT_LOSS_PROMPTS } from "./prompts-data/weight-loss";
import { SLEEP_PROMPTS } from "./prompts-data/sleep";
import { DIABETES_PROMPTS } from "./prompts-data/diabetes";
import { PREGNANCY_PROMPTS } from "./prompts-data/pregnancy";
import { BABY_CARE_PROMPTS } from "./prompts-data/baby-care";
import { CHILD_HEALTH_PROMPTS } from "./prompts-data/child-health";
import { EYE_CARE_PROMPTS } from "./prompts-data/eye-care";
import { DENTAL_PROMPTS } from "./prompts-data/dental";
import { INTERIOR_DESIGN_PROMPTS } from "./prompts-data/interior-design";
import { VASTU_PROMPTS } from "./prompts-data/vastu";
import { FENG_SHUI_PROMPTS } from "./prompts-data/feng-shui";
import { PEST_CONTROL_PROMPTS } from "./prompts-data/pest-control";
import { PLUMBING_PROMPTS } from "./prompts-data/plumbing";
import { ELECTRICAL_WORK_PROMPTS } from "./prompts-data/electrical-work";
import { CARPENTRY_PROMPTS } from "./prompts-data/carpentry";
import { HOUSE_PAINTING_PROMPTS } from "./prompts-data/house-painting";
import { APPLIANCES_PROMPTS } from "./prompts-data/appliances";
import { WATER_PROMPTS } from "./prompts-data/water";
import { SOLAR_PROMPTS } from "./prompts-data/solar";
import { SECURITY_PROMPTS } from "./prompts-data/security";
import { MOVING_HOUSE_PROMPTS } from "./prompts-data/moving-house";
import { HOUSEWARMING_PROMPTS } from "./prompts-data/housewarming";
import { STREET_FOOD_PROMPTS } from "./prompts-data/street-food";
import { SOUTH_INDIAN_FOOD_PROMPTS } from "./prompts-data/south-indian-food";
import { NORTH_INDIAN_FOOD_PROMPTS } from "./prompts-data/north-indian-food";
import { JAIN_FOOD_PROMPTS } from "./prompts-data/jain-food";
import { VEGAN_FOOD_PROMPTS } from "./prompts-data/vegan-food";
import { TIFFIN_PROMPTS } from "./prompts-data/tiffin";
import { SNACKS_PROMPTS } from "./prompts-data/snacks";
import { SWEETS_PROMPTS } from "./prompts-data/sweets";
import { PICKLES_PROMPTS } from "./prompts-data/pickles";
import { SPICES_PROMPTS } from "./prompts-data/spices";
import { TEA_COFFEE_PROMPTS } from "./prompts-data/tea-coffee";
import { JUICES_PROMPTS } from "./prompts-data/juices";
import { FASTING_FOOD_PROMPTS } from "./prompts-data/fasting-food";
import { RESTAURANT_FOOD_PROMPTS } from "./prompts-data/restaurant-food";
import { FOOD_STORAGE_PROMPTS } from "./prompts-data/food-storage";
import { TIRUMALA_PROMPTS } from "./prompts-data/tirumala";
import { CHAR_DHAM_PROMPTS } from "./prompts-data/char-dham";
import { KERALA_TRAVEL_PROMPTS } from "./prompts-data/kerala-travel";
import { GOA_TRAVEL_PROMPTS } from "./prompts-data/goa-travel";
import { DUBAI_TRAVEL_PROMPTS } from "./prompts-data/dubai-travel";
import { SINGAPORE_TRAVEL_PROMPTS } from "./prompts-data/singapore-travel";
import { THAILAND_TRAVEL_PROMPTS } from "./prompts-data/thailand-travel";
import { EUROPE_TRAVEL_PROMPTS } from "./prompts-data/europe-travel";
import { USA_TRAVEL_PROMPTS } from "./prompts-data/usa-travel";
import { HILL_STATIONS_PROMPTS } from "./prompts-data/hill-stations";
import { BEACHES_PROMPTS } from "./prompts-data/beaches";
import { ROAD_TRIPS_PROMPTS } from "./prompts-data/road-trips";
import { TRAIN_TRAVEL_PROMPTS } from "./prompts-data/train-travel";
import { FLIGHT_TRAVEL_PROMPTS } from "./prompts-data/flight-travel";
import { HONEYMOON_PROMPTS } from "./prompts-data/honeymoon";
import { SOLO_TRAVEL_PROMPTS } from "./prompts-data/solo-travel";
import { FAMILY_TRAVEL_PROMPTS } from "./prompts-data/family-travel";
import { SENIOR_TRAVEL_PROMPTS } from "./prompts-data/senior-travel";
import { BUDGET_TRAVEL_PROMPTS } from "./prompts-data/budget-travel";
import { PASSPORT_PROMPTS } from "./prompts-data/passport";
import { AADHAAR_PROMPTS } from "./prompts-data/aadhaar";
import { DIWALI_PROMPTS } from "./prompts-data/diwali";
import { HOLI_PROMPTS } from "./prompts-data/holi";
import { CHRISTMAS_PROMPTS } from "./prompts-data/christmas";
import { EID_PROMPTS } from "./prompts-data/eid";
import { NAVRATRI_PROMPTS } from "./prompts-data/navratri";
import { RAMADAN_PROMPTS } from "./prompts-data/ramadan";
import { PONGAL_PROMPTS } from "./prompts-data/pongal";
import { ONAM_PROMPTS } from "./prompts-data/onam";
import { RAKSHA_BANDHAN_PROMPTS } from "./prompts-data/raksha-bandhan";
import { KARVA_CHAUTH_PROMPTS } from "./prompts-data/karva-chauth";
import { GANESH_CHATURTHI_PROMPTS } from "./prompts-data/ganesh-chaturthi";
import { JANMASHTAMI_PROMPTS } from "./prompts-data/janmashtami";
import { MAHASHIVRATRI_PROMPTS } from "./prompts-data/mahashivratri";
import { BHAJANS_PROMPTS } from "./prompts-data/bhajans";
import { MANTRAS_PROMPTS } from "./prompts-data/mantras";
import { MEDITATION_PROMPTS } from "./prompts-data/meditation";
import { SPIRITUALITY_PROMPTS } from "./prompts-data/spirituality";
import { JAINISM_PROMPTS } from "./prompts-data/jainism";
import { HINDUISM_PROMPTS } from "./prompts-data/hinduism";
import { ISLAM_PROMPTS } from "./prompts-data/islam";
import { CHRISTIANITY_PROMPTS } from "./prompts-data/christianity";
import { SIKHISM_PROMPTS } from "./prompts-data/sikhism";
import { BUDDHISM_PROMPTS } from "./prompts-data/buddhism";
import { ENGLISH_PROMPTS } from "./prompts-data/english";
import { HINDI_PROMPTS } from "./prompts-data/hindi";
import { TAMIL_PROMPTS } from "./prompts-data/tamil";
import { SANSKRIT_PROMPTS } from "./prompts-data/sanskrit";
import { SIGN_LANGUAGE_PROMPTS } from "./prompts-data/sign-language";
import { MATHS_PROMPTS } from "./prompts-data/maths";
import { GEOGRAPHY_PROMPTS } from "./prompts-data/geography";
import { CIVICS_PROMPTS } from "./prompts-data/civics";
import { ECONOMICS_PROMPTS } from "./prompts-data/economics";
import { TYPING_PROMPTS } from "./prompts-data/typing";
import { HANDWRITING_PROMPTS } from "./prompts-data/handwriting";
import { MEMORY_PROMPTS } from "./prompts-data/memory";
import { DEBATE_PROMPTS } from "./prompts-data/debate";
import { QUIZ_PROMPTS } from "./prompts-data/quiz";
import { CALLIGRAPHY_PROMPTS } from "./prompts-data/calligraphy";
import { EMBROIDERY_PROMPTS } from "./prompts-data/embroidery";
import { KNITTING_PROMPTS } from "./prompts-data/knitting";
import { POTTERY_PROMPTS } from "./prompts-data/pottery";
import { CANDLE_MAKING_PROMPTS } from "./prompts-data/candle-making";
import { SOAP_MAKING_PROMPTS } from "./prompts-data/soap-making";
import { ORIGAMI_PROMPTS } from "./prompts-data/origami";
import { MEHNDI_PROMPTS } from "./prompts-data/mehndi";
import { RANGOLI_PROMPTS } from "./prompts-data/rangoli";
import { FLOWER_ARRANGEMENT_PROMPTS } from "./prompts-data/flower-arrangement";
import { GUITAR_PROMPTS } from "./prompts-data/guitar";
import { PIANO_PROMPTS } from "./prompts-data/piano";
import { TABLA_PROMPTS } from "./prompts-data/tabla";
import { BLOGGING_PROMPTS } from "./prompts-data/blogging";
import { STORYTELLING_PROMPTS } from "./prompts-data/storytelling";
import { FESTIVAL_OFFER_POST_PROMPTS } from "./prompts-data/festival-offer-post";
import { VEHICLE_SERVICE_SCHEDULE_PROMPTS } from "./prompts-data/vehicle-service-schedule";

export const PROMPTS: Prompt[] = [
  ...ART_PROMPTS,
  ...BUSINESS_PROMPTS,
  ...DESIGN_PROMPTS,
  ...FINANCE_PROMPTS,
  ...HR_PROMPTS,
  ...HEALTH_PROMPTS,
  ...LEARNING_PROMPTS,
  ...LEGAL_PROMPTS,
  ...MARKETING_PROMPTS,
  ...SEO_PROMPTS,
  ...SOCIAL_MEDIA_PROMPTS,
  ...WRITING_PROMPTS,
  ...PHOTO_PROMPTS,
  ...COOKING_PROMPTS,
  ...TRAVEL_PROMPTS,
  ...TECHNOLOGY_PROMPTS,
  ...SPORTS_PROMPTS,
  ...PARENTING_PROMPTS,
  ...FARMING_PROMPTS,
  ...PHOTOGRAPHY_PROMPTS,
  ...MUSIC_PROMPTS,
  ...HOME_LIVING_PROMPTS,
  ...PETS_PROMPTS,
  ...FASHION_PROMPTS,
  ...PERSONAL_GROWTH_PROMPTS,
  ...REAL_ESTATE_PROMPTS,
  ...ENVIRONMENT_PROMPTS,
  ...FESTIVALS_PROMPTS,
  ...TEACHING_PROMPTS,
  ...LANGUAGES_PROMPTS,
  ...SCIENCE_PROMPTS,
  ...HISTORY_PROMPTS,
  ...MOVIES_PROMPTS,
  ...BOOKS_PROMPTS,
  ...SHOPPING_PROMPTS,
  ...VEHICLES_PROMPTS,
  ...WEDDINGS_PROMPTS,
  ...ELDER_CARE_PROMPTS,
  ...PRODUCTIVITY_PROMPTS,
  ...RELATIONSHIPS_PROMPTS,
  ...PUBLIC_SPEAKING_PROMPTS,
  ...CODING_PROMPTS,
  ...SAFETY_PROMPTS,
  ...GOVERNMENT_SCHEMES_PROMPTS,
  ...HOME_REPAIR_PROMPTS,
  ...BEAUTY_PROMPTS,
  ...EXAMS_PROMPTS,
  ...VOLUNTEERING_PROMPTS,
  ...ASTROLOGY_PROMPTS,
  ...AYURVEDA_PROMPTS,
  ...YOGA_PROMPTS,
  ...TEMPLES_PROMPTS,
  ...CAREER_PROMPTS,
  ...FREELANCING_PROMPTS,
  ...YOUTUBE_PROMPTS,
  ...PODCASTING_PROMPTS,
  ...VISA_PROMPTS,
  ...MENTAL_HEALTH_PROMPTS,
  ...BAKING_PROMPTS,
  ...DANCE_PROMPTS,
  ...VIDEOGRAPHY_PROMPTS,
  ...GAMING_PROMPTS,
  ...CHESS_PROMPTS,
  ...JOKES_PROMPTS,
  ...SHAYARI_PROMPTS,
  ...TAX_FILING_PROMPTS,
  ...INVESTING_PROMPTS,
  ...SAVING_MONEY_PROMPTS,
  ...INSURANCE_PROMPTS,
  ...LOANS_PROMPTS,
  ...UPI_PAYMENTS_PROMPTS,
  ...RETIREMENT_PROMPTS,
  ...ECOMMERCE_PROMPTS,
  ...GOLD_PROMPTS,
  ...CRYPTO_PROMPTS,
  ...ACCOUNTING_PROMPTS,
  ...GST_PROMPTS,
  ...NEGOTIATION_PROMPTS,
  ...FITNESS_PROMPTS,
  ...DIET_PROMPTS,
  ...WEIGHT_LOSS_PROMPTS,
  ...SLEEP_PROMPTS,
  ...DIABETES_PROMPTS,
  ...PREGNANCY_PROMPTS,
  ...BABY_CARE_PROMPTS,
  ...CHILD_HEALTH_PROMPTS,
  ...EYE_CARE_PROMPTS,
  ...DENTAL_PROMPTS,
  ...INTERIOR_DESIGN_PROMPTS,
  ...VASTU_PROMPTS,
  ...FENG_SHUI_PROMPTS,
  ...PEST_CONTROL_PROMPTS,
  ...PLUMBING_PROMPTS,
  ...ELECTRICAL_WORK_PROMPTS,
  ...CARPENTRY_PROMPTS,
  ...HOUSE_PAINTING_PROMPTS,
  ...APPLIANCES_PROMPTS,
  ...WATER_PROMPTS,
  ...SOLAR_PROMPTS,
  ...SECURITY_PROMPTS,
  ...MOVING_HOUSE_PROMPTS,
  ...HOUSEWARMING_PROMPTS,
  ...STREET_FOOD_PROMPTS,
  ...SOUTH_INDIAN_FOOD_PROMPTS,
  ...NORTH_INDIAN_FOOD_PROMPTS,
  ...JAIN_FOOD_PROMPTS,
  ...VEGAN_FOOD_PROMPTS,
  ...TIFFIN_PROMPTS,
  ...SNACKS_PROMPTS,
  ...SWEETS_PROMPTS,
  ...PICKLES_PROMPTS,
  ...SPICES_PROMPTS,
  ...TEA_COFFEE_PROMPTS,
  ...JUICES_PROMPTS,
  ...FASTING_FOOD_PROMPTS,
  ...RESTAURANT_FOOD_PROMPTS,
  ...FOOD_STORAGE_PROMPTS,
  ...TIRUMALA_PROMPTS,
  ...CHAR_DHAM_PROMPTS,
  ...KERALA_TRAVEL_PROMPTS,
  ...GOA_TRAVEL_PROMPTS,
  ...DUBAI_TRAVEL_PROMPTS,
  ...SINGAPORE_TRAVEL_PROMPTS,
  ...THAILAND_TRAVEL_PROMPTS,
  ...EUROPE_TRAVEL_PROMPTS,
  ...USA_TRAVEL_PROMPTS,
  ...HILL_STATIONS_PROMPTS,
  ...BEACHES_PROMPTS,
  ...ROAD_TRIPS_PROMPTS,
  ...TRAIN_TRAVEL_PROMPTS,
  ...FLIGHT_TRAVEL_PROMPTS,
  ...HONEYMOON_PROMPTS,
  ...SOLO_TRAVEL_PROMPTS,
  ...FAMILY_TRAVEL_PROMPTS,
  ...SENIOR_TRAVEL_PROMPTS,
  ...BUDGET_TRAVEL_PROMPTS,
  ...PASSPORT_PROMPTS,
  ...AADHAAR_PROMPTS,
  ...DIWALI_PROMPTS,
  ...HOLI_PROMPTS,
  ...CHRISTMAS_PROMPTS,
  ...EID_PROMPTS,
  ...NAVRATRI_PROMPTS,
  ...RAMADAN_PROMPTS,
  ...PONGAL_PROMPTS,
  ...ONAM_PROMPTS,
  ...RAKSHA_BANDHAN_PROMPTS,
  ...KARVA_CHAUTH_PROMPTS,
  ...GANESH_CHATURTHI_PROMPTS,
  ...JANMASHTAMI_PROMPTS,
  ...MAHASHIVRATRI_PROMPTS,
  ...BHAJANS_PROMPTS,
  ...MANTRAS_PROMPTS,
  ...MEDITATION_PROMPTS,
  ...SPIRITUALITY_PROMPTS,
  ...JAINISM_PROMPTS,
  ...HINDUISM_PROMPTS,
  ...ISLAM_PROMPTS,
  ...CHRISTIANITY_PROMPTS,
  ...SIKHISM_PROMPTS,
  ...BUDDHISM_PROMPTS,
  ...ENGLISH_PROMPTS,
  ...HINDI_PROMPTS,
  ...TAMIL_PROMPTS,
  ...SANSKRIT_PROMPTS,
  ...SIGN_LANGUAGE_PROMPTS,
  ...MATHS_PROMPTS,
  ...GEOGRAPHY_PROMPTS,
  ...CIVICS_PROMPTS,
  ...ECONOMICS_PROMPTS,
  ...TYPING_PROMPTS,
  ...HANDWRITING_PROMPTS,
  ...MEMORY_PROMPTS,
  ...DEBATE_PROMPTS,
  ...QUIZ_PROMPTS,
  ...CALLIGRAPHY_PROMPTS,
  ...EMBROIDERY_PROMPTS,
  ...KNITTING_PROMPTS,
  ...POTTERY_PROMPTS,
  ...CANDLE_MAKING_PROMPTS,
  ...SOAP_MAKING_PROMPTS,
  ...ORIGAMI_PROMPTS,
  ...MEHNDI_PROMPTS,
  ...RANGOLI_PROMPTS,
  ...FLOWER_ARRANGEMENT_PROMPTS,
  ...GUITAR_PROMPTS,
  ...PIANO_PROMPTS,
  ...TABLA_PROMPTS,
  ...BLOGGING_PROMPTS,
  ...STORYTELLING_PROMPTS,
  ...FESTIVAL_OFFER_POST_PROMPTS,
  ...VEHICLE_SERVICE_SCHEDULE_PROMPTS,
];

// Free prompts only (25 per category, IDs 1-25). Defined after PROMPTS so the
// array exists when this is evaluated.
export const FREE_PROMPTS: Prompt[] = PROMPTS.filter(
  (p) => Number(p.id.split("-").pop()) <= FREE_PROMPTS_PER_CATEGORY
);

// Rebuilt 1 Dec 2026 to refresh the /prompts prerender after wave 5 (numbers fix).
