"use client";
import { useState } from "react";
import Link from "next/link";

// Buy panel for one category's 1,000-prompt pack (₹999).
// Three full prompts from the pack are shown as a free preview, plus a
// few locked titles; the other 997 paid prompts are never shown.
// Payment is by UPI; the buyer sends the payment screenshot on
// WhatsApp and Shenick shares the pack file there.
const UPI_ID = "9566977211@upi";
const UPI_LINK = "upi://pay?pa=9566977211@upi&pn=Shenick%20Jain&am=999&cu=INR";
const WHATSAPP_NUMBER = "919566977211";

// Free preview: 3 real prompts from each pack (IDs 31-33, right after
// the 5 locked-preview titles). Each sample shows in full on that
// pack's page as a free preview.
const PREVIEW_SAMPLES: Record<string, { title: string; text: string }[]> = {
  "art": [
    { title: "Continuous line drawing challenge", text: "Give me a continuous line drawing challenge where I draw [an object] without lifting my pencil from the paper. Explain how to start, where to slow down for details, and how to turn a wobbly first attempt into a confident second drawing." },
    { title: "Pencil grades explained simply", text: "Explain pencil grades from 2H to 8B in plain language for a beginner in India. Tell me which pencil to use for light sketching, dark shading and fine details, and suggest a small starter set under [₹ amount] with one practice exercise for each pencil." },
    { title: "Eraser techniques for highlights", text: "Teach me five eraser techniques to create highlights in a pencil drawing, including lifting light, shaping edges and cleaning smudges. Use [a subject] as the example, and give me a short practice task I can finish in 15 minutes at home." },
  ],
  "business": [
    { title: "Monthly profit calculation made simple", text: "Teach me how to calculate my monthly profit in a simple way, using total sales minus all costs and expenses. Use [my business] with example numbers I give, explain what to include and leave out, and show me a one-page monthly profit sheet." },
    { title: "Simple cash book for a small shop", text: "Show me how to keep a simple cash book for a small shop, with date, description, money in and money out. Give me a sample week using [my shop], explain how to close the book daily, and list three common mistakes to avoid." },
    { title: "Pricing a service for the first time", text: "Help me price a service for the first time, using my time, travel, materials and a fair profit margin. Use [my service] as the example, explain how to work out an hourly rate, and give me a simple formula I can reuse." },
  ],
  "design": [
    { title: "Graduation invitation design", text: "Design a proud graduation invitation for [name], ceremony on [date] at [place]. Suggest the colours, a cap and scroll motif, the main heading, and the exact wording with time and venue details." },
    { title: "Corporate event invitation", text: "Design a formal invitation for our company event [event name] on [date] at [venue]. Suggest a professional colour scheme, a clean layout, the headline, and the exact wording with agenda, time and dress code." },
    { title: "School admission poster", text: "Design a poster for school admissions for [school name], admissions open for classes [classes]. Describe the headline, the main photo idea, three reasons to join, the colours, and where to put the phone number." },
  ],
  "finance": [
    { title: "Budget after a salary cut", text: "My salary has dropped from ₹[old] to ₹[new] a month. Help me remake my family budget: what to cut first, what to protect, and how to manage EMIs and school fees until my income recovers." },
    { title: "Budget after a job loss", text: "I lost my job and have savings of ₹[amount] to live on. Help me make a tight monthly budget for the next three months, what to pause, and how to stretch the money while I look for work." },
    { title: "Budget for irregular income", text: "I earn different amounts each month, usually between ₹[low] and ₹[high]. Help me make a budget that works on my lowest month, how to save in good months, and what to do in a slow month." },
  ],
  "hr": [
    { title: "Job ad for a security guard", text: "Write a job ad for a security guard for a [shop / office / apartment] in [area]. Mention day or night shift, uniform, duties at the gate, salary, and weekly off. Ask for age, height and previous experience if any." },
    { title: "Job ad for a data entry operator", text: "Write a job ad for a data entry operator who can type in English and [Hindi / Tamil] and use Excel. Mention the work (bills, stock lists, customer records), office hours, salary, and a short typing test at interview." },
    { title: "Job ad for a telecaller", text: "Write a job ad for a telecaller to call existing customers about [offers / orders / reminders] from our office in [area]. Mention languages needed, calling hours, salary plus incentive, and that no field work is involved." },
  ],
  "health": [
    { title: "Fibre-rich Indian foods", text: "List 12 fibre-rich Indian foods and how to add them to daily meals without changing the menu too much. Explain in simple words why fibre helps digestion. This is general food information, not medical advice." },
    { title: "Foods for healthy skin", text: "List 12 everyday Indian foods that generally support healthy skin, with one line each on why they help. Add 3 daily habits like water and sleep. This is general food information, not medical advice." },
    { title: "Foods for strong hair", text: "List 12 everyday Indian foods that generally support strong hair, with one line each on the nutrient they give. Add 3 simple hair care habits. This is general food information, not medical advice." },
  ],
  "learning": [
    { title: "Learn Bengali basics", text: "Teach me Bengali basics for beginners, including greetings, numbers, and simple sentences for daily life in West Bengal. Explain the pronunciation in English letters, give examples I can use at home, and finish with a small quiz using [topic] as the theme." },
    { title: "Learn Gujarati phrases", text: "Teach me useful Gujarati phrases for daily conversation in Gujarat, including greetings, asking for prices, and ordering vegetarian food. Write each phrase in English letters with its meaning, and create a short market dialogue I can practise with [family member]." },
    { title: "Learn Punjabi basics", text: "Teach me Punjabi basics for beginners, including greetings, polite words, and simple sentences used in Punjab homes. Explain the pronunciation in English letters, give me a daily practice list, and add five easy questions to test myself after learning [topic]." },
  ],
  "legal": [
    { title: "Ancestral property basics", text: "Explain ancestral property basics in India in simple words, including what ancestral property means, who can claim a share, and how it is different from self-acquired property. Use a simple family example, and note that the rules can vary by religion and state. This is general information only, not legal advice." },
    { title: "Property partition basics family", text: "Explain property partition basics for a family in India in simple words, including how family members can divide a shared property by agreement or through court. Explain the common steps, the documents usually needed, and why a written agreement matters. This is general information only, not legal advice." },
    { title: "Property gift deed basics", text: "Explain a property gift deed in simple words, including what it is, when people use it, and the usual steps like preparing the deed, paying stamp duty, and registering it. Explain the difference from a sale in plain words, and remind me to get legal help before signing. This is general information only, not legal advice." },
  ],
  "marketing": [
    { title: "Pamphlet distribution plan", text: "Plan how to distribute 2,000 pamphlets for my [business] in [area] in one week. Say which streets, housing societies and shops to cover, the best time of day, and how to track which areas bring the most customers." },
    { title: "Shop board wording that sells", text: "My shop board only has my shop name. Suggest 5 short lines to add underneath for a [shop type] in [area] that tell passers-by what I sell, one special offer, and why they should stop. Each line must be under 8 words." },
    { title: "Newspaper ad for a local shop", text: "Write a small newspaper ad for my [business] in [local newspaper name]. Keep it under 60 words, include the offer, address, phone number and timings, and make the headline clear enough to read at a glance." },
  ],
  "seo": [
    { title: "Hindi keyword ideas", text: "My website is in English but many customers search in Hindi. Give me 15 Hindi search phrases for [topic / product] in simple Hindi words, with the English meaning, and say which pages could use them." },
    { title: "Tamil keyword ideas for local business", text: "My shop is in Tamil Nadu and serves Tamil-speaking customers. List 15 Tamil search phrases for [product / service] in simple Tamil, with the English meaning, and say where to use them on my website." },
    { title: "Seasonal keyword calendar", text: "My website sells [products]. Make a 12-month keyword calendar: which search terms rise in each month — Diwali, summer, exams, weddings — and what page or post I should prepare one month before each peak." },
  ],
  "social-media": [
    { title: "GRWM reel for a function", text: "Plan a get-ready-with-me reel for [a wedding / a festival / a family function]. List the clips in order from outfit to final look, the on-screen text for each clip, and one tip to keep the whole reel under 45 seconds." },
    { title: "Q and A reel with followers", text: "Help me plan a question-and-answer reel for my page about [topic]. Give me 8 questions followers often ask, a one-line answer for each, and the order to ask them so the reel stays fun and fast." },
    { title: "Myth-busting reel", text: "Write a short myth-busting reel script about [topic, e.g. homemade food / skincare / studying]. Pick 3 common myths, give the true fact for each in one line, and end with a line that invites viewers to share their own myth." },
  ],
  "writing": [
    { title: "Email to a courier company about a late parcel", text: "Write a polite email to a courier company about my parcel [tracking number] that was due on [date] but has not arrived. Ask for the current status, the new delivery date, and a reply by email today." },
    { title: "Email to electricity board about a wrong bill", text: "Write a polite email to the electricity board about a wrong bill for [month]. My consumer number is [number], the bill shows ₹[amount] but my usual bill is about ₹[amount]. Ask them to check the meter reading and send a corrected bill." },
    { title: "Email to internet provider about slow connection", text: "Write a polite email to my internet provider about very slow internet for the last [number] days. Give my customer ID, my plan speed, and the speed I am actually getting, and ask them to fix it or send a technician." },
  ],
  "photo": [
    { title: "Metro ride home in the rain", text: "Using the uploaded couple photo, create an ultra-realistic cinematic portrait (4:5). Preserve both faces exactly as they are in the original image, with no change to eyes, nose, mouth, jawline, skin tone or expressions. No face replacement, no face morphing, no facial modifications. Place the couple sitting together in a city metro train on a rainy evening, rain drops sliding down the window beside them and city lights blurring past outside. The man wears a light blue formal shirt with sleeves rolled up and the woman wears a peach coloured office kurta, her wet hair tucked behind one ear. They smile at each other over the top of a shared phone, tired after work but happy to be heading home together. Cool blue evening light mixes with the warm glow of the metro interior. Shallow depth of field, dreamy blurred background, professional DSLR photography quality, 8K resolution, sharp focus on faces, realistic skin details and natural color grading. Add a small elegant semi-transparent watermark text 'Shenick7' subtly blended into the design (around 40% visibility), positioned naturally within the scene." },
    { title: "Green fields passing the window", text: "Create an ultra-realistic cinematic wide scene (16:9) using the uploaded couple photo. Keep both faces exactly as in the uploaded image, with the same eyes, nose, mouth, facial structure, skin tone and expressions. Do not alter, beautify, reshape or regenerate the faces. Place the couple seated by the large window of a daytime train, watching bright green paddy fields and palm trees slide past under a clear blue sky. The man wears a beige linen shirt and the woman wears a light green cotton saree with a simple silver necklace. Fresh morning sunlight fills the compartment and lights up their relaxed faces as they point at something interesting outside. Capture the calm joy of a slow countryside journey, the open sky and the green land stretching to the horizon. Bright natural light, soft shadows, shallow depth of field, professional DSLR photography quality, 8K resolution, sharp focus on faces, realistic skin details and natural color grading. Add a small elegant semi-transparent watermark text 'Shenick7' subtly blended into the design (around 40% visibility), positioned naturally within the scene." },
    { title: "First train trip at sunrise", text: "Create an ultra-realistic cinematic Facebook post size (1:1) romantic portrait using the uploaded couple photo. Extract only the faces of both individuals from the uploaded image and seamlessly integrate them into a new scene while preserving their original face identity exactly. The eyes, nose, mouth, facial structure, skin tone, expressions, and unique facial features must remain completely unchanged. Do not alter, beautify, reshape, or regenerate the faces. Place the couple on a quiet railway platform at sunrise, standing close with their backpacks, the first light of the day painting the sky in soft orange and pink. The man wears a rust coloured t-shirt and the woman wears a white kurta with a denim jacket. They hold paper tickets and smile at each other with the excitement of their first trip together, a train waiting in the background with its lights still on. Capture the beginning of a journey and the happiness of starting it side by side. Premium cinematic photography, 8K resolution, sharp focus on faces, realistic skin details, magazine-quality editing, high dynamic range and natural color grading. Add a small elegant semi-transparent watermark text 'Shenick7' subtly blended into the design (around 40% visibility), positioned naturally within the scene." },
  ],
  "cooking": [
    { title: "Idli batter plan for the whole week", text: "Plan idli batter for the whole week for a family of 4, so we can steam fresh idli on busy mornings. Tell me how much rice and urad dal to soak, how to store the batter, and how many days it stays good. Keep the steps simple, use everyday utensils, and note one way to save time on [a weekday]." },
    { title: "Idli with sambar for Sunday breakfast", text: "Make a Sunday breakfast of idli with hot sambar for 5 people, with the sambar cooked while the idlis steam. List the sambar vegetables, the tempering steps, and the order to cook everything so both are ready together. Use ingredients from [your kitchen] and keep the cost under ₹[amount] for the whole family." },
    { title: "Fixing hard idli at home", text: "Help me fix idli that turns out hard and dry, even though I follow the recipe every time. Explain the likely reasons in simple words, the correct batter consistency, and one test to try before steaming the full batch. Add a [tip] for [your family] and a simple serving idea for [a busy morning]." },
  ],
  "travel": [
    { title: "Plan a trip around a festival", text: "We want to plan a [number]-day trip around [festival name] in [month]. Tell me which city celebrates it best, what happens on each day, where to stay nearby, what to eat, and how early we should book travel and rooms so we do not miss the main events." },
    { title: "Choose a destination for a friends trip", text: "Four friends want a fun [number]-day trip from [your city] with a budget of ₹[amount] each. We like [adventure / food / music / sightseeing]. Suggest three places that suit a young group, with the cheapest way to reach each one, fun activities, and a rough daily cost per person." },
    { title: "Pick a quiet place for a relaxing break", text: "I need a quiet, relaxing break for [number] days and want to avoid crowded tourist spots. Suggest three calm places in India with clean air, slow mornings, simple food and short walks. Include how to reach each place from [your city] and the best month to visit." },
  ],
  "technology": [
    { title: "Understand RAM on a phone", text: "Explain what RAM means on a phone in very simple words, like you are telling a beginner. Tell me the difference between 4 GB, 6 GB and 8 GB RAM, how it affects speed, and how much RAM I need for daily use and light games." },
    { title: "New phone or second-hand phone", text: "Should I buy a new phone or a second-hand phone with a budget of [₹10,000]? List the advantages and risks of each choice in simple words. Tell me what to check before buying a used phone and when a new phone is the safer choice." },
    { title: "Checklist before buying a phone", text: "Give me a simple checklist to use before buying a new phone from a shop. Include what to check on the bill, warranty card, box seal, screen, camera and battery. Tell me which questions to ask the shopkeeper so I do not get cheated." },
  ],
  "sports": [
    { title: "Play the cut shot well", text: "Teach me how to play the cut shot in cricket. Explain the right ball to cut, the footwork, the bat angle and the follow-through. Give me a simple drill I can do with a tennis ball and a friend in [your area]." },
    { title: "Play the sweep against spin", text: "Explain how to play the sweep shot against spin bowling in simple steps. Tell me when to sweep, how to get down low, and how to keep the ball on the ground. Give me two practice drills and the mistakes to avoid." },
    { title: "Bat against fast bowling confidently", text: "Give me simple tips for batting against fast bowling as a beginner. Explain how to watch the ball early, keep my head still and play late. Include ways to build confidence and a short net practice plan for [two days a week]." },
  ],
  "parenting": [
    { title: "Sterilising bottles and feeding equipment", text: "Give me a simple daily routine for cleaning and sterilising my baby's bottles, teats and bowls. Explain boiling, steam steriliser and cold-water methods in plain words. Tell me how often to replace teats and when sterilising can stop." },
    { title: "Night feeds without losing sleep", text: "Give me a calm night-feed routine for my [age]-old baby that helps us both get back to sleep quickly. Cover dim lights, quiet feeding, changing the nappy only when needed, and settling the baby down again. Add tips for parents who take turns." },
    { title: "My baby spits up after feeds", text: "Explain why babies spit up milk after feeds and when it is normal. Tell me the difference between simple spitting up and reflux that needs a doctor. Give me feeding positions and habits that reduce spitting up in a [age]-old baby." },
  ],
  "farming": [
    { title: "Compare paddy and maize for my field", text: "Compare paddy and maize for my [3-acre] field in [your district] where I have canal water in kharif season. Compare water needs, growing days, labour, cost and income, and tell me which crop fits better if I have only two workers at home." },
    { title: "Choose between cotton and groundnut this season", text: "Help me decide between cotton and groundnut for this season on my [4-acre] field in [your state]. My soil is [describe it] and I have [borewell / rain only] water. Compare cost, risk, market price and work, then give a clear final suggestion." },
    { title: "Best short duration crop after paddy harvest", text: "After my paddy harvest in [month], I have [2 acres] free for about three months before the next season. Suggest short duration crops I can grow in that gap, with sowing dates, water needs and expected income for each option in simple words." },
  ],
  "photography": [
    { title: "Try time lapse video for beginners", text: "Explain time lapse video in simple words and help me record one of [clouds moving / traffic at a signal / a sunset]. Tell me how long to record, where to keep the phone steady, and what to check before starting." },
    { title: "Explore manual mode without fear", text: "Explain manual mode on my phone camera for a complete beginner. Describe ISO, shutter speed and white balance in simple words, then give me one safe setting to try first for [an indoor room / an evening garden]." },
    { title: "Use macro mode for tiny details", text: "Teach me to use macro mode to photograph [a flower / a coin / a ring]. Tell me how close to go, how to keep the phone steady, and why good daylight matters more than zoom for tiny subjects." },
  ],
  "music": [
    { title: "First instrument for a shy six-year-old", text: "My child is shy and quiet, and I want a first instrument for my 6-year-old son. Compare the drums, flute and guitar for confidence, solo practice at [your home], and playing with others later. Suggest the kindest starting point and how to keep lessons fun." },
    { title: "Best first instrument for small flats", text: "We live in a small flat in [your city] and want a first instrument for my retired father. Compare the drums, flute and guitar for space, noise, storage and cost. Recommend the best fit and explain how to practise quietly without disturbing neighbours." },
    { title: "First instrument for a college student", text: "We live in a small flat in [your city] and want a first instrument for me, a college student. Compare the keyboard, guitar and flute for space, noise, storage and cost. Recommend the best fit and explain how to practise quietly without disturbing neighbours." },
  ],
  "home-living": [
    { title: "Weekday cleaning plan for a single person living alone", text: "Make a weekday cleaning plan for a single person living alone in a [1-bedroom flat]. It should take 15 minutes a day, cover the kitchen and bathroom, and include one small extra job each day so the flat stays clean all week." },
    { title: "Daily cleaning checklist for a home with a pet dog", text: "Create a daily cleaning checklist for a home with a pet dog. Include sweeping up fur, cleaning the dog's bowls and bed, mopping muddy paw marks, and a quick weekly wash of the dog's blankets and toys." },
    { title: "Quick 15-minute tidy-up routine before guests arrive", text: "Give me a quick 15-minute tidy-up routine to do before guests arrive. Tell me what to clean first, how to make the living room and bathroom look fresh, and where to hide clutter quickly without making a mess elsewhere." },
  ],
  "pets": [
    { title: "Dog breeds that are good with children", text: "My children are aged [ages]. Which dog breeds are known to be patient and gentle with children? Give me four options with temperament, size, playfulness and safety tips for the first month together at home." },
    { title: "Low shedding dog breeds explained simply", text: "Someone in our home has dust allergies, so we need a low-shedding dog in [your city]. Explain what low shedding really means, list four suitable breeds, and tell me how much grooming, brushing and cleaning each one still needs every week." },
    { title: "Choosing between a puppy and adult dog", text: "Should I adopt a puppy or an adult dog? I live in [your city], work [hours] a day and have [children / no children]. Compare training time, cost, patience needed and bonding, then help me decide which suits my daily routine better." },
  ],
  "fashion": [
    { title: "Pick colours that suit warm skin tones", text: "Explain in simple words which colours suit a warm skin tone and which colours to avoid. Give examples of everyday tops, kurtas and dresses in those colours. Tell me how to test a colour against my skin at home using natural light and a mirror." },
    { title: "Pick colours that suit cool skin tones", text: "Explain in simple words which colours suit a cool skin tone and which colours to avoid. Give examples of everyday tops, kurtas and dresses in those colours. Tell me how to test a colour against my skin at home using natural light and a mirror." },
    { title: "Dress for a humid monsoon day", text: "Suggest what to wear on a humid monsoon day in [your city] when it may rain at any time. I need clothes that dry fast, do not stick to the skin and stay comfortable on a crowded bus. List the outfit, colours and fabrics, and what to avoid." },
  ],
  "personal-growth": [
    { title: "Start a new habit in 30 days", text: "I want to build the habit of [your chosen habit] but I always quit after a few days. Make me a 30-day plan that starts very small, grows slowly each week and includes a daily tick box, a weekly reward and a plan for days when I feel lazy or busy." },
    { title: "Break the late night phone habit", text: "I scroll on my phone till 1 am and then wake up tired. Help me break this habit in 30 days. Give me a night routine, a phone-free bedroom plan, replacement activities for the last hour before bed and a way to measure my progress each week in [your city]." },
    { title: "Morning routine for students before school", text: "My child is [age] years old and struggles to wake up for school at [school time]. Design a morning routine that starts the night before, includes a fixed wake-up time, breakfast ideas and a calm way to revise for ten minutes, without rushing or scolding." },
  ],
  "real-estate": [
    { title: "Understand the total cost of buying", text: "Explain the total cost of buying a home in [your city] in simple words. Apart from the flat price, what other costs come up, like registration, stamp duty, society charges and moving costs? Give a simple example with a home of [amount]." },
    { title: "Check water supply before buying", text: "Tell me how to check the water supply of a flat before buying it in [your city]. What questions should I ask about borewell water, municipal water, tanker supply and storage tanks? Explain what answers should worry me and what is normal." },
    { title: "Visit a home in the evening", text: "Tell me why I should visit a home in the evening as well as in the daytime. What can I learn about noise, water, power, parking and safety after dark? Give me a short list of things to notice on an evening visit to [area name]." },
  ],
  "environment": [
    { title: "Control Pests on Tomatoes Naturally", text: "I found whiteflies on my tomatoes in [your city] and want to save the crop for my family. Give me three natural remedies I can make at home, explain how to apply each one safely, and tell me how to check after three days whether the pests are gone." },
    { title: "Fix Weak Tomato Plants Fast", text: "My tomato plants look weak, with yellow leaves and slow growth, in [your city]. Ask me three simple questions about water, sunlight and soil, then explain the likely causes, what to change first, and how long it should take for new green leaves to appear." },
    { title: "Feed Tomatoes With Homemade Fertiliser", text: "I grow tomatoes in [your city] and want a monthly feeding plan using kitchen waste and compost costing under ₹[amount]. List what to add each week, how much to use for one 12-inch pot, and how to tell if the leaves turn greener and growth improves." },
  ],
  "festivals": [
    { title: "Make a Diwali cleaning checklist for family", text: "Make a Diwali cleaning checklist for a family of [four people]. Divide the work by room and by person, including children with small safe jobs. Add a tick box style list we can print and finish over [five days] before the festival." },
    { title: "Clean the bathroom before Diwali guests arrive", text: "Give me a quick plan to clean two bathrooms before Diwali in [your city] guests arrive. Cover tiles, taps, mirrors, drains and the floor. List safe cleaners I can buy locally and tell me how to remove hard water marks without strong chemicals." },
    { title: "Organise the store room before Diwali", text: "Help me organise my messy store room before Diwali in [your city]. Suggest how to sort boxes, label them clearly, and use shelves and old bags for storage. Tell me what to keep for the festival and what to move out so the room looks tidy." },
  ],
  "teaching": [
    { title: "Simple Lesson Plan For Slow Learners", text: "Plan a 30 minutes lesson on [a topic they find hard] for slow learners in a small group in a quiet tuition room. Give a clear aim, a short opening, three steps, one activity, and a quick closing check. Use simple words, keep steps short, and add one example from cooking at home that learners will recognise." },
    { title: "Simple Lesson Plan For A Mixed Class", text: "Plan a 40 minutes lesson on [a new topic] for a mixed class of 30 pupils in a school classroom. Give a clear aim, a short opening, three steps, one activity, and a quick closing check. Use simple words, keep steps short, and add one example from a school garden that learners will recognise." },
    { title: "Simple Lesson Plan For Young Children", text: "Plan a 25 minutes lesson on [a simple topic] for children aged 6 to 8 in a morning class. Give a clear aim, a short opening, three steps, one activity, and a quick closing check. Use simple words, keep steps short, and add one example from a family function that learners will recognise." },
  ],
  "languages": [
    { title: "Speak English at the vegetable shop", text: "Write a short English conversation for buying vegetables at a shop in [your area]. Include asking prices, asking for [1 kg tomatoes], and asking for change. Keep every sentence short and simple, and give me 5 extra sentences I can use at any shop." },
    { title: "Describe my family in English simply", text: "Help me describe my family in simple English. Ask me about [number] family members, their work and their hobbies, one question at a time. After my answers, write my family description in 10 easy sentences I can read aloud and practise every morning." },
    { title: "Talk about the weather in English", text: "Give me 15 short English sentences to talk about the weather in [your city] in [summer / monsoon]. Include hot days, rain, and cool mornings. Add 5 questions I can ask a friend about the weather, and a short two-person chat to practise." },
  ],
  "science": [
    { title: "How a magnifying glass works", text: "Explain how a magnifying glass makes small print look bigger. Tell me what the curved glass does to light, why we must hold it at the right distance, and how people use it to read [a newspaper] at home." },
    { title: "Why a spoon looks bent in water", text: "Explain why a spoon in a glass of water looks bent at the surface. Tell me how light changes direction when it moves from air into water, and give two more daily examples of this effect in [your kitchen]." },
    { title: "White light and seven colours", text: "Explain how white sunlight is made of seven colours. Tell me what happens when sunlight passes through a prism or raindrops, name the colours in order, and give a simple way to show this to a child at [home]." },
  ],
  "history": [
    { title: "The Great Bath of Mohenjo-daro", text: "Describe the Great Bath of Mohenjo-daro in simple words. Tell me its size, how it was built to hold water, and why historians think people used it. Finish with two ideas for a school chart about it for [my class]." },
    { title: "Indus Valley crafts and workers", text: "List the main crafts of the Indus Valley, such as pottery, bead making, metal work and weaving. For each craft, explain what the worker made and which material they used, in simple words a [class 6 student] can understand." },
    { title: "How Indus cities got water", text: "Explain how Indus Valley cities managed water in simple words. Cover wells, drains, baths and the Great Bath, and tell me what modern Indian towns can still learn from them today. Keep the answer short and clear for a [school project]." },
  ],
  "movies": [
    { title: "Classic family film for a first watch", text: "Suggest a classic family film that [our children aged 10 and 13] have never seen before. It should still feel fresh today, with a strong story and memorable characters. Explain what makes it a classic and what to talk about after watching it." },
    { title: "Film about friendship for the whole family", text: "Find a family film about friendship that we can watch with [our 8-year-old daughter]. It should show kind friends helping each other, with funny moments and a sweet ending. Tell me the story briefly and one good question to ask her after the film." },
    { title: "Family film with a kind moral lesson", text: "Recommend a family film with a clear, kind lesson about honesty or helping others. It should suit [children aged 6 to 11] and teach without sounding like a school lesson. Give the name, the story in short, and the lesson it teaches." },
  ],
  "books": [
    { title: "Choose a book to read with my mother", text: "My mother and I want to read the same book and talk about it every Sunday. She likes [family stories] and prefers [Tamil] books. Suggest 5 books we can both enjoy, tell me what each book is about in simple words, and pick the best one for us." },
    { title: "Find a short book for a busy week", text: "I am very busy this week and I only have [15 minutes] a day to read. I want a short book I can finish in [7 days]. Suggest 5 books under [150 pages], tell me how many pages to read each day, and say which one is the easiest to finish." },
    { title: "Pick a book for my holiday in Goa", text: "I am going on holiday to [Goa] for [5 days] and I want a light book for the beach. I like [travel and sea stories] and I want something relaxing. Suggest 5 books, tell me the mood of each one, and choose the best book for a slow holiday." },
  ],
  "shopping": [
    { title: "Buy clothes for a growing child", text: "Help me buy clothes for my [age]-year-old child who is growing fast. Tell me how much bigger to buy, which clothes are worth buying bigger, and which ones should fit exactly now. Give me a simple checklist for school and daily wear." },
    { title: "Check a dress fit properly", text: "Help me check if a dress fits me properly in the trial room. Tell me what to look at around the shoulders, waist, chest and hem. Explain how to move, sit and raise my arms to test comfort, and when the dress needs a different size." },
    { title: "Choose clothes for a tall person", text: "Help me choose clothes that fit a tall person well. My height is [height]. Tell me which shirt lengths, trouser lengths and sleeve lengths to look for, and which styles to avoid. Suggest simple tailoring fixes for sleeves and hems that are too short." },
  ],
  "vehicles": [
    { title: "Comparing two vehicles fairly for family trips", text: "Compare two popular electric scooter models that cost around ₹1 lakh in Jaipur. I will use it mainly for long highway trips every month. Compare price, comfort, safety, boot space and after-sales service. End with a clear suggestion for a family buyer." },
    { title: "Comparing two vehicles fairly on a tight budget", text: "Compare two popular premium bike models that cost around ₹2 lakh in Indore. I will use it mainly for short city rides and market runs. Compare price, comfort, safety, boot space and after-sales service. End with a clear suggestion for a family buyer." },
    { title: "Comparing two vehicles fairly for new buyers", text: "Compare two popular hatchback models that cost around ₹7 lakh in Kochi. I will use it mainly for daily college travel of 15 km. Compare price, comfort, safety, boot space and after-sales service. End with a clear suggestion for a family buyer." },
  ],
  "weddings": [
    { title: "Find hidden wedding costs before they surprise you", text: "List the hidden costs many Indian families forget when planning a wedding for [number] guests. Include small things like transport, tips, extra chairs and last-minute shopping. Give a rough ₹ amount for each one so we can plan better." },
    { title: "Save money on your wedding without cutting joy", text: "Give me twenty practical ways to save money on a wedding in [your city] for [number] guests. Focus on smart choices, not on cutting the fun. For each idea, say roughly how much money it can save." },
    { title: "Build a monthly saving plan for the wedding", text: "Our wedding is in [number] months and we need to save [amount]. Make a simple monthly saving plan for our family. Show how much to set aside each month and suggest easy ways to cut daily spending till the wedding." },
  ],
  "elder-care": [
    { title: "Hair wash day routine for my grandmother", text: "Plan a hair wash day routine for my [grandmother] with long hair. Explain how often to wash it, how to wet, soap and rinse it gently, and how to dry it without tiring her. Add tips for combing and oiling her hair afterwards." },
    { title: "How to keep bath time calm and private", text: "Suggest ways to make bath time calm and private for my [elderly father]. Explain how to close the door, keep only the needed items nearby, talk softly, and let him do what he can himself. Add ideas for days when he feels shy or upset." },
    { title: "A simple bath checklist for daily care", text: "Make a simple daily bath checklist for caring for my [elderly mother] at home. List everything to prepare before the bath, the steps during the bath, and what to check afterwards. Keep it short enough to stick on the bathroom wall." },
  ],
  "productivity": [
    { title: "A task list for a student before exams", text: "Make a task list for a school student in [class] who has exams in [number] weeks. Include revision, sample papers, and rest breaks, spread across the day. Keep the list simple, with no more than eight tasks, and add a tick box beside each one." },
    { title: "A list for a homemaker's full day at home", text: "Make a task list for a homemaker in [your city] for a full day at home. Cover cooking, cleaning, children's school work, and one hour of rest. Put the tasks in time order, keep them short, and leave one free hour in the afternoon." },
    { title: "A task list for a farmer's market day", text: "Make a task list for a farmer going to the mandi in [your town] tomorrow. Include loading the produce, checking prices, carrying cash and bags, selling, and buying seeds on the way back. Order the tasks by time and keep the list short and clear." },
  ],
  "relationships": [
    { title: "Plan a simple date night at home", text: "Help me plan a simple date night at home with my [partner] on [Saturday]. Suggest a cosy dinner idea, a fun activity we can enjoy together, and 3 sweet conversation starters to make the evening feel special and relaxed." },
    { title: "Talk about feeling tired after work every day", text: "Help me tell my [partner] that I feel tired and stressed after work every day. Write simple words to explain my feelings honestly, ask for their understanding, and suggest small changes that can help us both feel better." },
    { title: "Say thank you for small daily support", text: "Help me thank my [partner] for the small things they do every day, like [cooking and looking after the children]. Write a short, warm thank-you message in simple words that shows I notice and truly appreciate their efforts." },
  ],
  "public-speaking": [
    { title: "Talking about my hobby in front of class", text: "I have to talk about my hobby [the hobby] in front of my class for 2 minutes. Help me start with something interesting, explain why I love it, and end with one thing I learned from it. Keep the words simple and the tone relaxed." },
    { title: "A speech on respecting elders", text: "Write a respectful 2-minute speech on respecting elders for [the occasion]. Include one short story about my grandparent, two simple ways students can show respect, and a closing line that feels sincere. Keep the language easy for school students." },
    { title: "Introducing my team in a college seminar", text: "I have to introduce my team of [number] members at a college seminar on [the topic]. Write a short introduction that names each member, says what each one did, and sets up our main point. Keep it smooth, quick and confident." },
  ],
  "coding": [
    { title: "Should I learn the best first language for a future job in technology first", text: "Help me decide if I should learn the best first language for a future job in technology first for my goal of [making a small website]. Close with a tip for learning this without fast internet." },
    { title: "The best first language for a student in India with a real life story", text: "Tell me a short simple story that explains the best first language for a student in India using a vegetable market list with quantities. End with a short story about a student who learned this." },
    { title: "Learn learning coding without knowing much English step by step", text: "Teach me learning coding without knowing much English step by step as a total beginner. Start with the simplest idea, then add one small idea at a time, give a tiny example after each step, and finish with a short checklist so I can see what I have learned today. End by suggesting one YouTube search phrase for this topic." },
  ],
  "safety": [
    { title: "Help now with an adult choking on food", text: "Give me clear, practical help with an adult choking on food. Give steps in order, what NOT to do, and the warning signs that mean I must call 108 or 112 or see [our doctor] immediately. Say this is general information only, not a substitute for medical help." },
    { title: "Prepare at home for an adult choking on food", text: "List everything [my elderly parent] should keep ready at home for an adult choking on food, where to store each item, and how often to check it is still usable. Add the first step if it happens and when to call 108 or 112. Say this is general information only." },
    { title: "Explain an adult choking on food in simple words to an elderly parent", text: "Explain in very simple words how to handle an adult choking on food to [an elderly parent]. Use short steps, a calm tone, and one everyday example. End with when to call 108 or 112 or see a doctor at once, and note this is general information only." },
  ],
  "government-schemes": [
    { title: "Check my PAN application status — clear up misunderstandings", text: "Clear up the common misunderstandings about check my pan application status for [myself]. Take each wrong idea, say what is actually true in simple words, and explain where the confusion comes from. End by checking the official government website for the most recent guidance." },
    { title: "Update my address on my PAN card — what I wish I knew", text: "Tell me five things people wish they had known before starting update my address on my pan card for [myself]. For each one, give a plain example and one small tip that saves time. End by checking the official government website for the most recent guidance." },
    { title: "Update my photo and signature on PAN for myself", text: "I need simple help with update the photo and signature on a PAN card for [myself]. Tell me how the new photo and signature are collected. Explain the documents to keep ready and the steps. Remind me to verify everything on the official government website, since rules change." },
  ],
  "home-repair": [
    { title: "Fix a dripping garden tap outside", text: "Show me how to fix a dripping tap outside [my house]. Explain how to switch off the water, check the washer and spindle, and tighten the gland nut. Add tips to protect the tap from dust and rust in the rainy season." },
    { title: "Unblock a drain with a plunger", text: "Explain how to use a plunger to clear a blocked drain in [my bathroom]. Tell me how to seal the overflow, plunge with steady strokes, and test the flow. Warn me to wear gloves and call a plumber if the water does not move." },
    { title: "Clear hair from a bathroom drain", text: "Help me clear hair and soap from the drain in [my shower]. Explain how to lift the cover, pull out the hair safely with gloves, and flush with hot water. Add simple habits to stop the drain blocking again every month." },
  ],
  "beauty": [
    { title: "Skincare order: what goes first in the morning", text: "I own a cleanser, toner, serum, moisturiser and sunscreen but I do not know the right order. Explain the correct morning order for [my skin type] in simple words, why order matters, and how long to wait between steps." },
    { title: "Morning routine for dull skin that needs a glow", text: "My skin looks dull every morning. Give me a gentle morning routine for [my skin type] that adds glow using affordable products from India. Explain which steps brighten skin, how often to exfoliate, and what results to expect in 4 weeks." },
    { title: "Skincare before makeup in the morning", text: "I wear light makeup daily and my skin is [my skin type]. Give me a morning skincare routine that sits well under makeup using budget products from India. Explain how to avoid pilling, how long to wait before makeup, and one primer-free trick." },
  ],
  "exams": [
    { title: "Top chapters to prioritise in [30-day] for [Class 10 board exams]", text: "Which chapters should I prioritise in my [30-day] preparation for [Class 10 board exams]? Cover one chapter a day and tick it off on a calendar. Add a simple way to track whether I am improving." },
    { title: "Smart split of [30-day] study time for [Class 12 board exams]", text: "How should I split my [30-day] study time for [Class 12 board exams]? Finish the hardest subject first, while my energy is high. Make sure I get enough sleep every night." },
    { title: "Weekly [30-day] mock-test plan for [my school final exams]", text: "Give me a [30-day] mock-test plan for [my school final exams] that I can follow until the exam. Use short breaks between sessions so my mind stays fresh. End each week with a quick review of everything I learned." },
  ],
  "volunteering": [
    { title: "Help seniors learn to use smartphones", text: "Help me teach seniors in [my area] to use smartphones confidently. Plan simple lessons on calls, WhatsApp, photos and online payments, with large-print notes and plenty of patient practice time." },
    { title: "Start a neighbourhood WhatsApp help group", text: "Help me start a neighbourhood help group on WhatsApp for [my area]. Suggest clear rules, useful categories like lifts, medicine and tools, and how to keep the group helpful and free from spam." },
    { title: "Check on neighbours during a heatwave", text: "During a heatwave in [my city], help me check on elderly and unwell neighbours safely. List warning signs of heat illness, what to carry, and when to call a doctor or emergency services for help." },
  ],
  "astrology": [
    { title: "Checklist: How to explain astrology to a sceptic colleague", text: "Make a short checklist for how to explain astrology to a sceptic colleague, as fun and general guidance only. List five quick things to try or notice during [the day], one line each. Keep it simple, cheerful, and easy for a beginner to follow. Touch on prove, argument, cannot, talking, points and chat in short lines." },
    { title: "Seven-day plan: Horoscope for students: a fun guide for results day", text: "Build a gentle seven-day practice plan around horoscope for students, a fun guide for results day, as fun and general guidance only. Give one small five-minute activity for each day, starting [Monday], and one short note on what to notice. Touch on study, confidence, effort, rest, focus and matters in short lines." },
    { title: "Recipe: Horoscope for job seekers: a hopeful guide for interview week", text: "Write horoscope for job seekers, a hopeful guide for interview week as a simple recipe with ingredients and steps, as fun and general guidance only. List four ingredients, give five short method steps, add one serving tip for [your family], and one line on what to enjoy. Touch on realistic, patience, confidence, preparation, colour and encouraging in short lines." },
  ],
  "ayurveda": [
    { title: "Seasonal routines for winter", text: "Explain seasonal routines for winter for [a beginner with little time]. Give clear steps in plain words, why each step helps, and common mistakes to avoid. Keep it simple for Indian beginners. Add a note to ask a qualified Ayurvedic doctor before trying it, especially if pregnant, a child, or taking medicines." },
    { title: "Cumin uses in daily cooking", text: "Give me a simple plan for cumin uses in daily cooking for [someone with a desk job]. List what to do, when to do it, and what to skip. Use plain words and short steps. Add a note to ask a qualified Ayurvedic doctor before trying it, especially if pregnant, a child, or taking medicines." },
    { title: "A gentle start with Turmeric Milk for Beginners", text: "Walk [a busy office worker] through turmeric milk for beginners as if teaching a friend over chai. Use short steps, warm plain language, and pause points where a beginner should check how they feel. Get guidance from a licensed Ayurvedic doctor in advance, especially during pregnancy, childhood, or ongoing treatment." },
  ],
  "yoga": [
    { title: "Morning yoga after a bad night of sleep", text: "Give me a soft morning yoga routine after a bad night of sleep, with [8 minutes] of gentle moves, slow breathing, and no strain at all. If anything hurts, stop at once, and check with a doctor first for back, neck, heart or pregnancy concerns." },
    { title: "A morning breathing and stretching combo", text: "Combine gentle stretching and breathing into a [10-minute] morning routine for a beginner, with clear steps, slow counts, and a calm finish. Stop if you feel pain, and get a doctor's okay first if you have back or neck trouble, a heart condition, or are pregnant." },
    { title: "Morning yoga for desk workers at home", text: "Plan a morning yoga routine for someone who sits all day, with [12 minutes] of back, neck and hip stretches, slow breathing, and easy posture moves. Stop if anything hurts, and check with a doctor first if you have back or neck pain, a heart condition, or are pregnant." },
  ],
  "temples": [
    { title: "Plan a temple trip with my family to Tirumala", text: "Help me plan a temple trip for [2 people] from [Ambur] to [Tirumala]. Suggest travel, darshan timings, food and a relaxed pace that suits everyone. Remind me to check the temple's official website for the latest timings and rules." },
    { title: "Plan a temple trip with my family to Madurai Meenakshi", text: "Help me plan a temple trip for [4 people] from [Chennai] to [Madurai Meenakshi]. Suggest travel, darshan timings, food and a relaxed pace that suits everyone. Remind me to check the temple's official website for the latest timings and rules." },
    { title: "Plan a temple trip with my family to Palani Murugan", text: "Help me plan a temple trip for [3 people] from [Coimbatore] to [Palani Murugan]. Suggest travel, darshan timings, food and a relaxed pace that suits everyone. Remind me to check the temple's official website for the latest timings and rules." },
  ],
  "career": [
    { title: "Write a short cover letter for a hotel front desk job", text: "Help me write a short cover letter for [a hotel front desk job]. Explain it in simple plain English, step by step, with a short example I can copy and change for my own details. Keep it honest, practical for India, and easy for a beginner to follow without confusing words." },
    { title: "Step by step: Write a cover letter with no experience for a receptionist job", text: "I feel unsure where to begin, so I need a friendly walkthrough. Help me build confidence around [a receptionist job] with clear, honest advice. Give me wording that sounds polite without sounding stiff. Add a short checklist at the end so I can tick each step off. Keep it short, clear, and useful for someone with no experience." },
    { title: "How to begin: Write a cover letter that shows my interest for a shop assistant job", text: "I have never done this before and want to begin the right way. Give me wording that sounds polite without sounding stiff. Coach me through [a shop assistant job] with short tasks I can finish one by one. Add a seven-day practice plan with one small task for each day." },
  ],
  "freelancing": [
    { title: "A beginner data entry worker — tracking without fancy apps", text: "Help me build a simple daily sheet for a beginner data entry worker so I always know whether I am truly earning. Add a simple formula: income minus costs equals real earning, with an example using [my situation]. Finish with a monthly review ritual: ten minutes, three questions, one decision about [my situation]." },
    { title: "A beginner data entry worker — three numbers to watch monthly", text: "I want to track money, time, and progress in my freelance work around a beginner data entry worker without fancy apps. Show me how. Add a simple formula: income minus costs equals real earning, with an example using [my situation]. Close with a tip for keeping records safe, and what to keep for a full year." },
    { title: "A beginner data entry worker — a simple daily money sheet", text: "Make me a weekly tracker for a beginner data entry worker with columns I can fill in on paper or on my phone. Add a simple formula: income minus costs equals real earning, with an example using [my situation]. Wrap up with a small celebration rule for weeks when the sheet shows real profit." },
  ],
  "youtube": [
    { title: "Ask viewers to subscribe without begging", text: "Give me five natural ways to ask viewers to subscribe to my devotional songs YouTube channel. Each one should fit a different part of the video, sound friendly rather than pushy, and give viewers a real reason to come back for the next video." },
    { title: "Record and review: learning to write a funny video about family life (cricket)", text: "Give me a record-and-review routine for learning to write a funny video about family life on my cricket channel. Tell me what to film, how to watch it back with fresh eyes, and what three things to note down each time. Add a simple scoring trick so I can see my progress over [four weekends of practice]." },
    { title: "Light my videos well without buying lights", text: "Show me how to light my study tips YouTube videos well without buying any lights. Explain how to use window light, the best time of day to film, what to avoid, and one free trick for dull rooms. Keep it simple for a beginner filming at home." },
  ],
  "podcasting": [
    { title: "Everyday Stories Indian Listeners Love", text: "Indian listeners in [city] enjoy shows that feel close to home. Help me gather five everyday stories, festivals, or local habits linked to [podcast topic] that I can turn into episodes. For each one, add a question I can ask listeners so they feel part of the show." },
    { title: "Topics Indian Listeners Love Step by Step", text: "Give me honest, kind feedback prompts for topics Indian listeners love for my podcast on [podcast topic]. List five questions I can ask a friend after they listen, so I learn what worked and what to improve next time. I record at home in [city]." },
    { title: "A Festival Calendar For Episode Topics", text: "Festivals and seasons change what people want to hear. Build me a twelve-month calendar for [podcast topic] that matches one episode idea to each major Indian season or festival, with a note on why that timing fits and what to record first for [upcoming festival]." },
  ],
  "visa": [
    { title: "What a visa sticker in a passport means", text: "Draft a short, plain-English answer about what a visa sticker in a passport means that a beginner in India can use straight away. Centre the answer on [my trip with my wife and kids], and end with a quick summary of the key points. Remind me to check the official embassy or government website for the current rules." },
    { title: "E-visa meaning in simple words", text: "Walk me through the meaning of an e-visa in simple words in easy steps, as if you are explaining it to a friend. Use [my two-week holiday] to show how it works in real life, and keep every step short and clear. End with a reminder to check the official embassy website, since rules can change." },
    { title: "Group visa for family travel", text: "Make a simple beginner guide for a group visa for family travel, with short steps and easy words. Work through [my honeymoon trip] as the example, and give me practical tips I can use right away. End with a reminder to check the official embassy website, since rules can change." },
  ],
  "mental-health": [
    { title: "What to do when worry stops me from starting", text: "I feel so worried about [the task] that I cannot start it. Give me a tiny first step that takes only two minutes, and a kind reminder that starting small is enough. This is general information, not medical advice — talk to a doctor or counsellor if you need support." },
    { title: "A calm breathing count for anxious moments", text: "Teach me a simple breathing count I can use when I feel anxious. Explain how many seconds to breathe in, hold, and breathe out, and how many rounds to try. Try it with [your worry]. Please note this is general information, not medical advice — speak to a doctor or counsellor if you need support." },
    { title: "Why worrying thoughts feel so loud at night", text: "At night my worries feel louder and harder to ignore. Explain in simple words why this happens, and give me two gentle ways to quiet my mind before sleep. Try it with [your worry]. This is only general information, not medical advice — please talk to a doctor or counsellor if you need support." },
  ],
  "baking": [
    { title: "Eggless Coconut Cake", text: "Turn eggless coconut cake into a simple weekend bake for [occasion]. Use flour, honey, nuts and milk, cover toasting, mixing and baking in plain steps, and end with a way to use leftover pieces so it stays fresh and looks homemade in the best way. Keep it eggless and Jain-friendly, with no egg and no gelatin." },
    { title: "Eggless Pineapple Cake", text: "Draft a step-by-step plan for eggless pineapple cake for [flavour you like]. Start from flour, curd, sugar and butter, explain weighing, mixing and testing with timings, and include a simple check for doneness so a beginner in India can bake it with a basic oven. Keep it eggless and Jain-friendly, with no egg and no gelatin." },
    { title: "Eggless Marble Cake", text: "I am new to baking and want eggless marble cake for [tin size]. Use oats, honey, milk and nuts, show me timing, temperature and checking doneness in clear order, tell me how to test it, and add a storage tip for the next day for a happy first bake. Keep it eggless and Jain-friendly, with no egg and no gelatin." },
  ],
  "dance": [
    { title: "Classical dance greetings", text: "List everything I need before starting classical dance greetings — space, clothes, shoes, music — plus a low-cost way to arrange each item in India, mentioning [a family member or friend]. Ask a family member to watch and tell you which move looks smoothest. Warm your muscles gently, avoid wet or polished floors, and halt if discomfort starts." },
    { title: "Breathing while dancing", text: "Invent a seven-day challenge for breathing while dancing with one small task per day, each slightly harder than the last, ending with a mini performance for [a cousin or sibling]. Hum the tune while stepping so the music and feet stay together. Loosen up beforehand, choose a grippy surface, and pause the moment a joint aches." },
    { title: "A beginner classical sequence", text: "Show me how to film myself doing beginner classical sequence, watch the recording, and pick two things to improve next time, using [your phone camera] as my camera setup. Pair each new move with one you already know so the sequence flows. Ease in with soft stretches, pick a steady floor, and stop if your knees or ankles complain." },
  ],
  "videography": [
    { title: "Shoot a close-up that feels warm", text: "Use simple composition to film [your grandmother smiling] at [your garden] with [a calm and balanced frame] as the focus. Place your subject off-centre using the grid lines on your phone. Ask before filming others, especially children, and respect a no. Take a test photo first to check the framing." },
    { title: "Frame a group video on your phone", text: "Set up a balanced frame for [your friend cooking] at [a plain wall] that highlights [a warm and natural portrait]. Check the edges of the frame for anything unwanted before recording. Ask before filming others, especially children, and respect a no. Keep the horizon straight when you film outdoors." },
    { title: "Use leading lines in your video", text: "Compose a shot of [your child dancing] at [your balcony] where [a clear view of the hands] catches the eye first. Avoid cutting off hands at the edge of the frame. Ask before filming others, especially children, and respect a no. Move closer instead of zooming so the picture stays sharp." },
  ],
  "gaming": [
    { title: "Play Games on Mobile Data Safely", text: "I often play [game name] using mobile data. Explain how much data a typical game uses per hour, how to check my data usage, and how to set a limit so I do not run out of data or get a big bill by mistake." },
    { title: "Adjust Game Graphics for My Phone", text: "The graphics settings in [game name] confuse me. My phone is a [phone model]. Explain each setting like frame rate and resolution in simple words, recommend the best balance of smooth play and good looks, and tell me what to change first." },
    { title: "Keep My Game Account Safe on Mobile", text: "I play [game name] on my phone and I am worried about losing my account. Explain how to link my account to an email, turn on extra security, and what to do if I lose my phone or someone tries to log in without my permission." },
  ],
  "chess": [
    { title: "The Opera Game explained for beginners — Step-by-Step Guide", text: "Give me a simple overview of the Opera Game explained for beginners, then zoom in on the part beginners usually find confusing. Famous games are best learned slowly, one key moment at a time. Add a short exercise with [my current level] in mind, something I can repeat twice this week." },
    { title: "How the striker works in carrom — Step-by-Step Guide", text: "Teach how the striker works in carrom using questions and answers, so I can check my understanding as I read. The queen needs a cover, so plan your shot before you pocket her. Finish by asking me to try the idea once in [my next game] and notice what happens." },
    { title: "A gentle carrom shot for beginners — Step-by-Step Guide", text: "Outline a gentle carrom shot for beginners for a beginner, starting from what to notice first and ending with what to try next. Aim at the coin, not the pocket, and let the angle do the work. Include a two-minute warm-up using [piece or token] that prepares me for the main idea." },
  ],
  "jokes": [
    { title: "School Assembly Songs", text: "Ask the AI for a funny short clean joke about school assembly songs for [a long train journey]. Start with a question everyone asks, add a witty but kind reply, and leave it smiling. End with a punchline that is easy to understand and fun to tell again at home." },
    { title: "Tiffin Sharing Friends", text: "Write a simple short clean joke about tiffin sharing friends that works for [a weekend get-together]. Use easy English, gentle humour, and a calm rhythm from start to finish. End with a playful line that feels like a warm hug at the end of the story." },
    { title: "School Sports Day Race", text: "Ask the AI for a funny short clean joke about school sports day race for [a long train journey]. Use plain, friendly language and a light touch, so the joke feels made for everyone. Finish with a memorable last line that brings the joke home with a smile." },
  ],
  "shayari": [
    { title: "Father's Sacrifice Family Shayari in Hindi — eight lines", text: "Give [name] a joyful Hindi shayari about a father's quiet sacrifice for [a long-awaited meeting], built around [a cup of chai] and [a childhood summer], in eight lines, with simple words, a gentle beat, and a final line that leaves the reader smiling and thinking." },
    { title: "Passing a Big Exam Success Shayari in Urdu — four short lines", text: "Turn passing a big exam into a heartfelt Urdu shayari for [name], using [a garden in bloom] as the opening picture and [a birthday surprise] as its heart, across four short lines, keeping the language plain, the feeling real, and the ending soft, hopeful, and memorable." },
    { title: "Patience in Hard Times Patience Shayari in Hinglish — six short lines", text: "Ask the AI to write a gentle Hinglish shayari on patience in hard times for [name] to share at [a reunion], drawing on [old photographs] and [a family dinner], in six short lines, with clear images, sincere emotion, and a closing line that feels warm rather than grand." },
  ],
  "tax-filing": [
    { title: "Walk me through a what-if scenario donations under 80g for a senior citizen", text: "Walk me through a what-if scenario claiming deduction for donations under 80G for a senior citizen. Take my [situation] and show what changes if my income rises or falls. Use my [income] of [amount] where a number helps, and end with one clear next step I can take this week." },
    { title: "List the documents I need zero tax return for a salaried employee", text: "List the documents I need filing a nil return when income is below the limit. I am a salaried employee. List every document I need, where to get it, and what to check on it. Keep it simple enough for a beginner, use my [salary] of [amount] in any example, and finish with a short summary." },
    { title: "Give me a checklist tax on inheritance for a new parent", text: "Give me a checklist understanding tax on inherited property for a new parent. Make a simple checklist I can tick off, in the order I should do things. Add a small example using [my rent] of [amount] per month, and warn me about one costly mistake." },
  ],
  "investing": [
    { title: "Explain in simple words investment for students for someone earning a small salary", text: "Explain in simple words starting to invest as a student for someone earning a small salary. Use plain language, no jargon, and give one short example. Use my [monthly amount] of [amount] where a number helps, and end with one clear next step I can take this week." },
    { title: "Show me a worked example kvp for a homemaker", text: "Show me a worked example investing in KVP. I am a homemaker. Use my [monthly amount] of [amount] and show the maths step by step. Keep it simple enough for a beginner, use my [monthly income] of [amount] in any example, and finish with a short summary." },
    { title: "Help me decide asset allocation for a complete beginner", text: "Help me decide deciding my asset allocation for a complete beginner. Ask me 5 simple questions, then tell me which option fits my answers best. Add a small example using [amount] a month, and warn me about one costly mistake." },
  ],
  "saving-money": [
    { title: "Shifting house: a simple step-by-step plan", text: "Help me make a simple step-by-step plan for shifting to a new house for my family of [family size] in [my city]. Include easy daily habits, a weekly savings target in rupees, and one small change I can start today without feeling deprived." },
    { title: "Petrol and diesel: a simple step-by-step plan", text: "Help me make a simple step-by-step plan for petrol and diesel for my vehicle for my family of [family size] in [my city]. Include easy daily habits, a weekly savings target in rupees, and one small change I can start today without feeling deprived." },
    { title: "Carpooling: a simple step-by-step plan", text: "Help me make a simple step-by-step plan for carpooling to work for my family of [family size] in [my city]. Include easy daily habits, a weekly savings target in rupees, and one small change I can start today without feeling deprived." },
  ],
  "insurance": [
    { title: "Travel insurance: explained simply", text: "Explain travel insurance in simple words for a complete beginner in India. Use everyday examples, avoid jargon, and finish with three questions I should ask before I buy anything. Please note this is general information only, not professional advice." },
    { title: "Schengen travel cover: explained simply", text: "Explain Schengen travel insurance in simple words for a complete beginner in India. Use everyday examples, avoid jargon, and finish with three questions I should ask before I buy anything. Please note this is general information only, not professional advice." },
    { title: "Student travel cover: explained simply", text: "Explain travel insurance for students abroad in simple words for a complete beginner in India. Use everyday examples, avoid jargon, and finish with three questions I should ask before I buy anything. Please note this is general information only, not professional advice." },
  ],
  "loans": [
    { title: "Repay a stock loan for my shop faster", text: "Help me repay a loan to buy stock for my shop faster without hurting my monthly budget. My income is [monthly income] and my EMI is [monthly amount]. Suggest small extra payments, a part-payment plan, and simple habits that cut the interest I pay." },
    { title: "After a rejection for a tailoring unit loan", text: "My application for a loan for a tailoring unit was rejected. Help me understand the likely reasons, what to check in my credit report, and the steps to fix the problem. Give me a simple plan to reapply after [3 months] without making the same mistakes." },
    { title: "Calculate the total cost of a bakery loan", text: "Help me calculate the total cost of a loan for a bakery in India. My loan amount is [amount], the interest rate is [rate] and the tenure is [years]. Show me the EMI, the total interest and the total amount I will pay, with each step explained simply." },
  ],
  "upi-payments": [
    { title: "Receive money with Google Pay", text: "Show me how to receive money from [a customer] using Google Pay. Explain what details to share, how to check the money arrived, and what to do if it is delayed. Keep the steps simple and safe for a first-time user." },
    { title: "Check before I pay with flight tickets with UPI", text: "What should I check before booking flight tickets with UPI? Give me a quick 5-point check I can do in 30 seconds, covering the name, the amount, the QR code and my balance. Explain each check in one short line, in plain words." },
    { title: "Questions to ask my bank about house cleaning with UPI", text: "Give me 10 smart questions to ask my bank about paying for house cleaning with UPI. Cover limits, charges, refunds and what happens if a payment fails. Explain why each question matters in one short line, in plain words a beginner can follow." },
  ],
  "retirement": [
    { title: "Understand saving for retirement from age 45", text: "Help me understand how much to save each month when I start saving for retirement at age 45. Explain it in simple words with an example using [my monthly income] and [my age], and tell me the first three steps I should take this month." },
    { title: "Plan saving for retirement from age 45", text: "Make a simple plan for how much to save each month when I start saving for retirement at age 45. Break it into small monthly steps for [my situation], show me how much to set aside, and warn me about the common mistakes beginners make." },
    { title: "Work out the numbers for saving for retirement from age 45", text: "Work out the numbers for how much to save each month when I start saving for retirement at age 45. Use [my monthly expenses] and [my savings so far] to show me a clear example, and explain what changes if I start five years later." },
  ],
  "ecommerce": [
    { title: "Start selling on WhatsApp Business", text: "Help me start selling my products through WhatsApp Business. Explain the first steps in simple words for a beginner in [my city], and tell me what I need before I spend any money." },
    { title: "Plan selling on WhatsApp Business", text: "Make a step-by-step plan for selling my products through WhatsApp Business. Break it into small weekly tasks, show me the costs involved, and warn me about the common mistakes new sellers make." },
    { title: "Work out costs and profit for selling on WhatsApp Business", text: "Work out the costs and profit for selling my products through WhatsApp Business. Use [my selling price] and [my product cost] in a clear example, and show me what happens if I offer a discount." },
  ],
  "gold": [
    { title: "Gold jewellery with gemstones: a simple checklist for student learning with no money yet", text: "Make a simple checklist for buying gold jewellery with gemstones for a student learning with no money to invest yet. Cover stone quality, certification, setting and fair pricing, add a tick box for each point, use an example with a ruby-studded gold pendant, and end with the three things I must never skip." },
    { title: "Checking gold weight and wastage: a safe first-time plan for student learning with no money yet", text: "Give me a safe first-time plan for checking gold weight and wastage charges for a student learning with no money to invest yet. Cover net weight, stone weight, wastage percent and the bill, start with the smallest safe step, use an example with a stone-studded gold necklace." },
    { title: "Caring for gold while travelling: a simple beginner's guide for shop owner in a tier-2 city", text: "Explain caring for gold jewellery while travelling in simple words for a shop owner in a tier-2 city. Cover safe packing, wearing less, hotel lockers and insurance, give one clear example with a holiday with gold jewellery, and end with a simple tip I can follow this week. Use plain English and no jargon." },
  ],
  "crypto": [
    { title: "Two-factor authentication for crypto: how to teach it to my family for beginner on a small budget", text: "Help me explain two-factor authentication for crypto accounts to my family in simple words, as a beginner with a small monthly budget. Cover authenticator apps, backup codes and never sharing OTPs, use a daily-life example with securing an exchange account, answer two questions my family will ask, and end with one line they will remember." },
    { title: "Buying my first crypto: a simple checklist for student learning with no money yet", text: "Make a simple checklist for buying my first cryptocurrency for a student learning with no money to invest yet. Cover small amounts, choosing a coin, fees and safe first steps, add a tick box for each point, use an example with a first buy of 500 rupees, and end with the three things I must never skip." },
    { title: "Trading versus holding crypto: common mistakes to avoid for student learning with no money yet", text: "List the common mistakes beginners make with trading crypto versus holding it long term when they are a student learning with no money to invest yet. Cover fees, stress, time needed and which suits a beginner, explain each mistake in simple words, use an example with a beginner choosing a style, and end with one safe habit to build." },
  ],
  "accounting": [
    { title: "Lower my break-even point", text: "My break-even sales are too high at [my shop name]. Help me find three practical ways to lower it, like cutting a cost or raising the margin on a fast-selling item. Use simple words and one clear example with [₹amount] so I can follow it easily. Give me steps I can follow today." },
    { title: "Digitise my paper bills", text: "Show me a simple way to digitise paper bills at [my shop name] using my phone camera. Include naming, folders and a weekly habit so nothing is missed. Keep the answer short, practical and in plain English I can use today. Make it easy enough for a beginner." },
    { title: "Split sales by cash, UPI and credit", text: "Show me how to split each day's sales at [my shop name] into cash, UPI and credit. Explain why this split helps me check my cash and follow up on credit sales. Keep the answer short, practical and in plain English I can use today. Make it easy enough for a beginner." },
  ],
  "gst": [
    { title: "Add GST details to my invoice format for beginners", text: "Help me add GST details to the invoice format of [my shop name]. Cover GSTIN, place of supply, HSN code and tax breakup, with a small sample invoice using [₹amount]. Explain it like I am new to this, with a small worked example. Keep it simple and practical." },
    { title: "Pay monthly tax under QRMP", text: "Show me how to pay the monthly GST of [₹amount] under the QRMP scheme for [my shop name]. Explain the two payment methods and how to pick the simpler one. Explain it like I am new to this, with a small worked example. Give me steps I can follow today." },
    { title: "Give a free item with a sale", text: "I gave a free item worth [₹amount] with a sale at [my shop name]. Explain the GST treatment of the free item simply and how to show it on the bill. Use Indian examples with rupees and mention what applies to a small shop. Use plain English, no heavy jargon." },
  ],
  "negotiation": [
    { title: "Handle a firm no for job offer pay", text: "Show me what to say when the other side says a firm no while I negotiate better pay in a new job offer. Give me three polite replies that keep the talk open, one question that finds out why they said no, and a simple way to ask for a smaller win instead of walking away upset." },
    { title: "Ask open questions for job offer pay", text: "Give me 10 open questions I can ask while negotiating better pay in a new job offer. Include questions about their needs, their limits and what matters most to them. Keep each question short and polite, and explain how listening to the answers helps me find a deal both sides can accept." },
    { title: "Trade, do not just give in for job offer pay", text: "Teach me how to trade instead of giving in when I negotiate better pay in a new job offer. List five things I can offer that cost me little but matter to them, and five things I can ask for in return. Show me how to phrase each trade so it feels fair to both sides." },
  ],
  "fitness": [
    { title: "Make it fun at home for morning stretching", text: "Give me 10 fun ways to practise a gentle morning stretching routine at home without fancy equipment. Use everyday things like a chair, a wall and a towel, and add one game or music idea to keep it enjoyable. Make each idea easy to try in under 15 minutes." },
    { title: "Set a realistic goal for morning stretching", text: "Help me set a realistic four-week goal for a gentle morning stretching routine. Show me how to pick a small starting point, measure progress without a smartwatch, and celebrate small wins. Add one line to use when I feel like giving up." },
    { title: "Track progress simply for morning stretching", text: "Show me how to track my progress in a gentle morning stretching routine with a simple notebook. Give me five things to write down each week, a one-line weekly check-in, and a clear sign that I am improving. Keep the system easy enough for a busy beginner." },
  ],
  "diet": [
    { title: "Handle cravings with millet-based meals for my family of [four]", text: "Help me handle cravings while following millet-based meals with my family of [four] while recovering from a cold. Suggest five satisfying options using ragi, jowar and bajra instead of rice sometimes, explain why cravings happen in simple words, and give a calm plan for festival days and weddings. Note: this is general information only, not medical advice." },
    { title: "Beginner guide to summer meals for my family of [four]", text: "Write a beginner guide to summer meals for my family of [four] in [my town]. Explain the basics in simple words, list everyday Indian foods that fit, especially cooling foods like curd, buttermilk and melons, and give a sample day of meals from morning to night. Note: this is general information only, not medical advice." },
    { title: "Party menu for fruits every day for my teenage son", text: "Give me ideas for a healthy lunch party menu for my teenage son that follows fruits every day in [my town]. Use one or two seasonal fruits every day, keep the dishes familiar and tasty, and add one light sweet that guests will enjoy. Note: this is general information only, not medical advice." },
  ],
  "weight-loss": [
    { title: "Daily schedule for weight loss for teenagers for a new mother", text: "Design a daily schedule for me, a new mother that supports weight loss for teenagers in [my town]. Include meal times, a walk, water breaks and sleep, using healthy habits for a teenager, without strict dieting, and keep the schedule flexible for busy or tiring days. Note: this is general information only, not medical advice." },
    { title: "Plan belly fat habits for a night-shift worker", text: "Help me plan a three-day routine for belly fat habits for me, a night-shift worker with a budget of [₹ 1000 a week]. Include food, movement and sleep, use daily habits like walking, less sugar and better sleep, and keep every step small, safe and easy to follow each day. Note: this is general information only, not medical advice." },
    { title: "Plan keeping weight off for a new mother", text: "Help me plan a weekly routine for keeping weight off for me, a new mother in [my town]. Include food, movement and sleep, use habits that help me stay at my weight after losing it, and keep every step small, safe and easy to follow each day. Note: this is general information only, not medical advice." },
  ],
  "sleep": [
    { title: "A 7-day routine for Falling asleep faster", text: "Create a simple 7-day routine for falling asleep faster at night with one small task each day. Make every day easy to finish in under 20 minutes, and add a short check-in to see what worked. Keep this general information only, not medical advice, and remind me to ask my doctor about anything worrying." },
    { title: "Track my progress with Falling asleep faster", text: "Show me how to track progress with falling asleep faster at night in a notebook. Tell me what to record each day, how often to review it, and how to spot improvements to celebrate. Give general information only, not medical advice, and suggest I check with my doctor if something worries me." },
    { title: "Compare options for Falling asleep faster", text: "Compare the common options for falling asleep faster at night, with the pros and cons of each. Use examples available in India, keep the prices in rupees, and help me pick what suits [my budget]. This is general information, not medical advice, so add a reminder to speak to my doctor about anything unusual." },
  ],
  "diabetes": [
    { title: "A 7-day routine for Checking sugar at home", text: "Create a simple 7-day routine for checking blood sugar at home with one small task each day. Make every day easy to finish in under 20 minutes, and add a short check-in to see what worked. Keep this general information only, not medical advice, and remind me to ask my doctor before changing anything about my care." },
    { title: "Track my progress with Checking sugar at home", text: "Show me how to track progress with checking blood sugar at home in a notebook. Tell me what to record each day, how often to review it, and how to spot improvements to celebrate. Give general information only, not medical advice, and remind me never to change my medicine dose without my doctor's advice." },
    { title: "Compare options for Checking sugar at home", text: "Compare the common options for checking blood sugar at home, with the pros and cons of each. Use examples available in India, keep the prices in rupees, and help me pick what suits [my budget]. This is general information, not medical advice, so add a reminder to check with my doctor about anything that worries me." },
  ],
  "pregnancy": [
    { title: "Questions to ask about dry fruits", text: "Write 10 simple questions I can ask about dry fruits in pregnancy for a pregnant woman. Cover almonds, dates and raisins in the right daily amount and the things a new parent often forgets to ask. Make the questions short enough to ask on a phone call. Note: general information only, not medical advice; ask your doctor." },
    { title: "A gentle plan for protein needs", text: "Make a gentle, low-stress plan for protein needs in pregnancy for a pregnant woman. Cover dal, paneer, milk and other protein foods for each meal with small steps I can do a little each day. Add ways to rest and ask family for help when I feel tired. Note: general information only, not medical advice; ask your doctor." },
    { title: "A gentle plan for telling family", text: "Make a gentle, low-stress plan for telling family about the pregnancy for a pregnant woman. Cover warm ways to share the news with parents and in-laws with small steps I can do a little each day. Add ways to rest and ask family for help when I feel tired. Note: general information only, not medical advice; ask your doctor." },
  ],
  "baby-care": [
    { title: "Everyday tips for weaning", text: "Give me 10 everyday tips for weaning a baby from breast milk for a baby under one year. Cover a slow, gentle plan to move from breast to food with tips that take less than five minutes each. Make every tip practical for a home in [my city]. Note: general information only, not medical advice; ask your doctor." },
    { title: "A family guide to avocado for babies", text: "Write a guide to avocado for babies for the whole family of a baby under one year. Cover mashed avocado for healthy fats and vitamins and explain how grandparents and partners can help. Add one small job each family member can do every day. Note: general information only, not medical advice; ask your doctor." },
    { title: "Budget-friendly ideas for rice cereal", text: "Give me budget-friendly ideas for rice cereal for babies for a baby under one year. Cover how to make thin, smooth rice cereal at home and suggest low-cost or free options that still work well. Keep the total spend under [my budget] for the whole month. Note: general information only, not medical advice; ask your doctor." },
  ],
  "child-health": [
    { title: "Warning signs of loose motions", text: "List the warning signs of loose motions that need quick medical attention, using [the child's age and daily routine] as the example. Explain each sign simply and say what to do next. Note: general information only, not medical advice." },
    { title: "Food and nutrition for loose motions", text: "Suggest simple Indian food ideas for loose motions, based on [the child's age and daily routine]. Include everyday vegetarian options, foods to prefer, foods to limit, and a sample day plan. Note: general information only, not medical advice." },
    { title: "Write a school note about loose motions", text: "Help me write a short polite note to school about loose motions, using [the child's age and daily routine] as the background. Explain the situation simply and ask for any support needed. Note: general information only, not medical advice." },
  ],
  "eye-care": [
    { title: "Warning signs of red eyes", text: "List the warning signs of red eyes that need quick medical attention, using [hours of screen time daily] as the example. Explain each sign simply and say what to do next. Note: general information only, not medical advice." },
    { title: "Food and nutrition for red eyes", text: "Suggest simple Indian food ideas for red eyes, based on [hours of screen time daily]. Include everyday vegetarian options, foods to prefer, foods to limit, and a sample day plan. Note: general information only, not medical advice." },
    { title: "Write a school note about red eyes", text: "Help me write a short polite note to school about red eyes, using [hours of screen time daily] as the background. Explain the situation simply and ask for any support needed. Note: general information only, not medical advice." },
  ],
  "dental": [
    { title: "A beginner's guide to dental care for college students", text: "I am new to looking after my teeth and want to understand dental care for college students. Explain cheap, quick dental habits for hostel life and a student budget in plain English, suggest 3 easy daily habits, and tell me one common mistake people make. Note: this is general information, not medical advice." },
    { title: "Plan dental anxiety step by step", text: "Write a friendly beginner's guide to dental anxiety. Explain ways to feel calmer before a dental visit, from breathing to talking with your dentist, list the do's and don'ts, and give me simple questions to ask my dentist next time. Note: this is general information, not medical advice." },
    { title: "Choose well for dental care for acid reflux", text: "I want a practical plan for dental care for acid reflux that fits a busy Indian lifestyle. Explain protecting teeth when stomach acid reaches the mouth and habits that help, give me a 10-minute daily version and a deeper weekly version, and tell me how to know it is working. Note: this is general information, not medical advice." },
  ],
  "interior-design": [
    { title: "A beginner's guide to home for a teacher", text: "Give me a beginner-friendly guide to home for a teacher. Cover a teacher's corner with a desk, shelves and a quiet space for planning lessons, suggest colours and materials that work well in Indian homes, and add a simple step-by-step plan I can follow." },
    { title: "Plan kids art display step by step", text: "Give me ideas for kids art display that suit Indian weather and daily life. Explain displaying children's art proudly with clipboards, wires and frames, suggest materials that handle heat, dust and monsoon well, and add easy cleaning tips." },
    { title: "Start with window treatments today", text: "Help me fix a common problem with window treatments. Explain blinds, curtains and sheers for privacy, light and easy cleaning, tell me why the problem happens, and give me 3 practical fixes I can try at home before calling a professional." },
  ],
  "vastu": [
    { title: "Vastu for my home's main entrance ventilation", text: "Explain how to improve ventilation in my main entrance in a rented home using Vastu ideas: window direction, exhaust fans, plants and keeping air paths clear, so the room feels fresh and supports more peace at home. My rent is [amount] per month." },
    { title: "Fix the Vastu of my dining area without breaking walls", text: "My dining area does not follow Vastu and I cannot break any walls in my small flat. My home is [number] square feet. Give me 7 simple changes using furniture, colours, plants and lighting that can improve the room and bring better sleep, with the cheapest change first. Note: general information, not medical advice." },
    { title: "Place furniture in my guest room the Vastu way", text: "Show me how to arrange the furniture in my guest room using simple Vastu ideas. My guests are coming on [date]. Tell me where the biggest piece should go, what to keep near the door, what to avoid, and how the layout can help with positive energy in my new flat." },
  ],
  "feng-shui": [
    { title: "Feng shui for my bedroom facing north", text: "Explain simple feng shui ideas for a bedroom that faces north in my independent house. My home is [number] square feet. Tell me the best layout, where to place the main furniture, which colours suit it, and one small change I can make this week for better sleep. Note: general information, not medical advice." },
    { title: "Feng shui for my home's living room with a bamboo plant", text: "I want a lucky bamboo plant in my living room in a independent house. I live in [my city]. Explain the best place for it, how many stalks suit a beginner, how to care for it in water, and how it is believed to support a happier relationship." },
    { title: "Feng shui for my home's bathroom with a vision board", text: "Help me make a vision board in my bathroom in a village home as per feng shui: where to hang it, what images to choose, and how to look at it daily so it supports better sleep for the family. My home is [number] square feet. Note: general information, not medical advice." },
  ],
  "pest-control": [
    { title: "Control mosquitoes during the monsoon in my living room", text: "During the monsoon, mosquitoes increase in my living room. Give me a monsoon plan to control them, covering damp corners, standing water and entry points. Include safe remedies, cleaning habits and when I should call a professional in [my city]." },
    { title: "Control rats in summer in my store room", text: "rats increase in my store room every summer. Give me a summer plan to control them, covering water sources, food waste and cool hiding spots. Include safe remedies and cleaning habits that work in hot weather for [my family]." },
    { title: "Safe home remedies for silverfish in the balcony", text: "Suggest safe home remedies to control silverfish in my balcony without strong chemicals. Use things I can find at home or in a nearby shop, and explain how to use each one step by step. Warn me about anything unsafe for children, pets or food areas in [my home]." },
  ],
  "plumbing": [
    { title: "clogged toilet checklist before the rainy season in my terrace", text: "Make me a checklist to prepare my terrace for the rainy season so a clogged toilet does not get worse. Include checking pipes, drains and the water tank, plus simple fixes I can do now. Keep it short and practical for [my home]." },
    { title: "Prevent a low water pressure in the future in my toilet", text: "Help me prevent a low water pressure in my toilet from happening again. Give me simple habits and regular checks, like what to look at every month. Keep the plan easy for a beginner and budget-friendly for [my home]." },
    { title: "Monthly checks to avoid a leaking washbasin tap in my ground floor", text: "Make me a simple monthly checklist to avoid a leaking washbasin tap in my ground floor. Include quick checks for taps, drains and pipes that take only a few minutes. Keep it easy enough for the whole family to follow in [our home]." },
  ],
  "electrical-work": [
    { title: "Understand exhaust fan in simple words", text: "Explain in simple words how exhaust fan works in an Indian home in [my city]. Describe what it does, its main parts, and how it connects to the power supply. Use everyday examples from [my home], and end with three signs that it may need attention from a licensed electrician." },
    { title: "Do a small exhaust fan job safely at home", text: "Give me a safe step-by-step guide to do a small exhaust fan job at home in [my room]. Start with switching off the power at the main switch, list the tools I need, and explain each step in order. Add safety warnings, and tell me when to stop and call a licensed electrician instead." },
    { title: "Fix a exhaust fan problem step by step", text: "Help me find out why exhaust fan is not working properly in [my room]. Ask me simple questions about the symptoms, any sound or smell, and when the problem started. Then give me safe checks I can do, and clear signs that I must call a licensed electrician." },
  ],
  "carpentry": [
    { title: "Understand wardrobe in simple words", text: "Explain in simple words what wardrobe is made of and how it is built, for a beginner in [my city]. Describe the wood or board used, the main joints and fittings, and how it is fixed in place. Use everyday examples from [my home], and end with three signs it needs a skilled carpenter." },
    { title: "Do a small wardrobe job safely at home", text: "Give me a safe step-by-step guide to do a small wardrobe job at home in [my room]. List the tools I need, explain how to measure and mark first, and describe each step in order. Add safety warnings for sharp tools and dust, and tell me when to stop and call a skilled carpenter instead." },
    { title: "Fix a wardrobe problem step by step", text: "Help me find out why wardrobe is giving trouble in [my room]. Ask me simple questions about what is loose, broken, noisy or stuck, and when the problem started. Then give me safe checks and simple fixes I can try, and clear signs that I must call a skilled carpenter." },
  ],
  "house-painting": [
    { title: "Choose a colour for the kitchen \\u2014 budget and costs", text: "Help me plan the money for choosing a paint colour for the kitchen. Break the cost into materials, labour and extras, use [budget in rupees] as my limit, and explain where I can save without spoiling the result. Mention the walls get oil stains near the stove when it changes the cost." },
    { title: "Choose a colour for the kitchen \\u2014 hire help wisely", text: "I am thinking of hiring someone for choosing a paint colour for the kitchen. Tell me what to ask before hiring, how to check their past work, what a fair price looks like, and what to put in writing. Use the walls get oil stains near the stove as the situation and keep the advice simple." },
    { title: "Choose a colour for the kitchen \\u2014 do it myself safely", text: "Show me how to do choosing a paint colour for the kitchen myself at home, step by step. List the tools I need, the safety steps like ventilation and switching off power where needed, and the order of work. Mention the walls get oil stains near the stove and keep it doable in one weekend." },
  ],
  "appliances": [
    { title: "Choose a double-door fridge \\u2014 budget and costs", text: "Help me plan the money for choosing a double-door fridge for a big family. Break the cost into the item, fitting and running costs, use [budget in rupees] as my limit, and explain where I can save without buying a poor product. Mention we store lots of vegetables and milk daily when it changes the cost." },
    { title: "Choose a double-door fridge \\u2014 hire help wisely", text: "I am thinking of hiring someone for choosing a double-door fridge for a big family. Tell me what to ask before hiring, how to check their past work, what a fair price looks like, and what to put in writing. Use we store lots of vegetables and milk daily as the situation and keep the advice simple." },
    { title: "Choose a double-door fridge \\u2014 do it myself safely", text: "Show me how to do choosing a double-door fridge for a big family myself at home, step by step. List the tools I need, the safety steps like switching off the power first and keeping hands dry, and the order of work. Mention we store lots of vegetables and milk daily and keep it doable in one day." },
  ],
  "water": [
    { title: "Choosing a UV water purifier: fix common problems", text: "Help me fix common problems with choosing a uv water purifier at home. The issue is choosing a UV purifier when the tap water is already clear. List the likely causes in order, simple checks I can do safely myself, and clear signs that I should call a trained technician in [city] instead of trying more. This is general information." },
    { title: "Choosing a UV water purifier: maintenance schedule", text: "Make a simple maintenance schedule for choosing a uv water purifier for one full year. Base it on choosing a UV purifier when the tap water is already clear and my home in [city]. Say what to clean, check or replace each month, how much it may cost, and how to remember each task without much effort. This is general." },
    { title: "Choosing a UV water purifier: questions to ask an expert", text: "Give me 10 smart questions to ask an expert about choosing a uv water purifier before I spend money. The questions should cover choosing a UV purifier when the tap water is already clear, cost, warranty, installation, and after-sales service in [city]. Add notes on what a good answer sounds like for each question. This is general information only, not." },
  ],
  "solar": [
    { title: "On-grid solar system: fix common problems", text: "Help me fix common problems with on-grid solar system at home. The issue is an on-grid solar system connected to the electricity board. List the likely causes in order, simple checks I can do safely myself, and clear signs that I should call a trained technician in [city] instead of trying more." },
    { title: "On-grid solar system: maintenance schedule", text: "Make a simple maintenance schedule for on-grid solar system for one full year. Base it on an on-grid solar system connected to the electricity board and my home in [city]. Say what to clean, check or replace each month, how much it may cost, and how to remember each task without much effort." },
    { title: "On-grid solar system: questions to ask an expert", text: "Give me 10 smart questions to ask an expert about on-grid solar system before I spend money. The questions should cover an on-grid solar system connected to the electricity board, cost, warranty, installation, and after-sales service in [city]. Add notes on what a good answer sounds like for each question. For electrical or roof work, seek help from a trained." },
  ],
  "security": [
    { title: "Door chain and latch: questions to ask a professional", text: "I want to hire someone to help with a door chain and latch at my home. Give me 10 smart questions to ask before I agree, covering cost, experience, guarantee and safety. Add 3 warning signs that tell me to walk away and find someone else." },
    { title: "Door chain and latch: 7 common mistakes to avoid", text: "List the 7 most common mistakes Indian families make with a door chain and latch at home. Explain each mistake in one simple line, say why it is risky, and give one easy fix for it. Keep the language plain so even my elderly parents can understand it." },
    { title: "Door chain and latch: budget-friendly ideas", text: "Show me budget-friendly ways to improve a door chain and latch at home without spending a lot of money. Give me 5 low-cost ideas under [₹1,000] each, 2 free habits, and one small upgrade worth saving for. Keep everything practical for a middle-class Indian family." },
  ],
  "moving-house": [
    { title: "Decluttering before the move: questions to ask a professional", text: "I want to hire someone to help with decluttering before the move for my move. Give me 10 smart questions to ask before I agree, covering cost, experience, insurance and timing. Add 3 warning signs that tell me to walk away and find someone else." },
    { title: "Decluttering before the move: 7 common mistakes to avoid", text: "List the 7 most common mistakes Indian families make with decluttering before the move when moving house. Explain each mistake in one simple line, say why it causes trouble, and give one easy fix for it. Keep the language plain and practical." },
    { title: "Decluttering before the move: budget-friendly ideas", text: "Show me budget-friendly ways to handle decluttering before the move when moving house without spending a lot of money. Give me 5 low-cost ideas under [₹1,000] each, 2 free ideas, and one small upgrade worth saving for. Keep everything practical for a middle-class Indian family." },
  ],
  "housewarming": [
    { title: "Make the guest list step by step", text: "Help me make a guest list for our housewarming party, including close family, neighbours and friends, and decide who to invite first when space is limited. Break it into clear steps in order, with an approximate time for each step so I can follow it easily. Tailored for [my family]." },
    { title: "Make the guest list for [number] guests", text: "Help me make a guest list for our housewarming party, including close family, neighbours and friends, and decide who to invite first when space is limited. Plan it for about [number] guests, with enough food, seating and time for everyone to enjoy comfortably." },
    { title: "Make the guest list in [city]", text: "Help me make a guest list for our housewarming party, including close family, neighbours and friends, and decide who to invite first when space is limited. Tailor the plan for [city], including local customs, nearby shops and the best time of year to do it." },
  ],
  "street-food": [
    { title: "Make vada pav at home in [city]", text: "Help me make Mumbai-style vada pav at home, including the potato vada, garlic chutney and soft pav, with easy steps and tips to get the street taste right. Tailor the plan for [city], including local customs, nearby shops and the best time of year to do it." },
    { title: "Make vada pav at home with photos and memories", text: "Help me make Mumbai-style vada pav at home, including the potato vada, garlic chutney and soft pav, with easy steps and tips to get the street taste right. Add ideas for photos, videos and small keepsakes so we can remember the day happily for years. Tailored for [my family]." },
    { title: "Make vada pav at home the eco-friendly way", text: "Help me make Mumbai-style vada pav at home, including the potato vada, garlic chutney and soft pav, with easy steps and tips to get the street taste right. Suggest eco-friendly choices, like reusable plates, natural decorations and less plastic waste, that still look beautiful. Tailored for [my family]." },
  ],
  "south-indian-food": [
    { title: "Shopping list for masala dosa", text: "Write a shopping list for making Masala dosa for a festival lunch for [number of people]. Group the items by shop section, give rough quantities, mark what I may already have at home, and add two cheaper swaps if any ingredient is costly or hard to find nearby." },
    { title: "Fix my failed masala dosa", text: "My Masala dosa did not turn out well for a light dinner. Ask me [three questions] about what went wrong, then give me the most likely reasons and a fix for each one, plus a simple test I can do next time before serving it to my family." },
    { title: "Five variations of masala dosa", text: "Give me [five tasty variations] of Masala dosa for a school lunchbox using different vegetables, spices or fillings. For each variation, give a one-line idea, the main change from the basic recipe, and who it suits best, such as kids, guests or someone who likes mild food." },
  ],
  "north-indian-food": [
    { title: "Shopping list for dal makhani", text: "Write a shopping list for making Dal makhani for a festival lunch for [number of people]. Group the items by shop section, give rough quantities, mark what I may already have at home, and add two cheaper swaps if any ingredient is costly or hard to find nearby." },
    { title: "Fix my failed dal makhani", text: "My Dal makhani did not turn out well for a light dinner. Ask me [three questions] about what went wrong, then give me the most likely reasons and a fix for each one, plus a simple test I can do next time before serving it to my family." },
    { title: "Five variations of dal makhani", text: "Give me [five tasty variations] of Dal makhani for a school lunchbox using different vegetables, spices or fillings. For each variation, give a one-line idea, the main change from the basic recipe, and who it suits best, such as kids, guests or someone who likes mild food." },
  ],
  "jain-food": [
    { title: "Poha with peas for daily dinner", text: "Give me a simple Jain recipe for poha with peas for a weekday family dinner. Use only Jain-friendly ingredients with no root vegetables, onion or garlic, and list exact quantities for [number of people]. Explain each step in plain words, add cooking time, and share one tip to keep it tasty. Focus on a filling, balanced plate." },
    { title: "Upma with vegetables for daily dinner", text: "Plan a Jain meal around upma with vegetables for a weekday family dinner. Choose dishes that go well with it, keep every item free of root vegetables, onion and garlic, and give a shopping list for [number of people]. Add serving order, cooking time and one make-ahead tip. Focus on a filling, balanced plate." },
    { title: "Idli with sambar for daily dinner", text: "Teach me to cook idli with sambar at home for a weekday family dinner as a beginner. Use Jain-friendly ingredients only, no onion, garlic or root vegetables, and explain every step slowly with [cooking time] in mind. List the utensils I need and one common mistake to avoid. Focus on a filling, balanced plate." },
  ],
  "vegan-food": [
    { title: "Oats porridge for daily dinner", text: "Give me a simple vegan recipe for oats porridge for a weekday family dinner. Use only plant-based ingredients with no dairy, eggs, honey or ghee, and list exact quantities for [number of people]. Explain each step in plain words, add cooking time, and share one tip to keep it tasty. Focus on a filling, balanced plate." },
    { title: "Chia pudding for daily dinner", text: "Plan a vegan meal around chia pudding for a weekday family dinner. Choose dishes that go well with it, keep every item free of dairy and eggs, and give a shopping list for [number of people]. Add serving order, cooking time and one make-ahead tip. Focus on a filling, balanced plate." },
    { title: "Fruit smoothie bowl for daily dinner", text: "Teach me to cook fruit smoothie bowl at home for a weekday family dinner as a beginner. Use plant-based ingredients only, no dairy or eggs, and explain every step slowly with [cooking time] in mind. List the utensils I need and one common mistake to avoid. Focus on a filling, balanced plate." },
  ],
  "tiffin": [
    { title: "Teach my child to pack their own Paneer paratha tiffin", text: "Help me teach [my 9-year-old] to pack their own Paneer paratha tiffin safely. Give me simple steps they can follow, a checklist described in words, and one easy job they can own each morning, so they feel proud and I save time." },
    { title: "Paneer paratha tiffin with a healthy side and a small treat", text: "Plan a balanced Paneer paratha tiffin for [my child] with a healthy side and one small treat. Suggest what to put in each box compartment, how much of each item to pack, and a fun note or surprise I can add to make lunch happy." },
    { title: "Quick Gobi paratha tiffin for a busy school morning", text: "Help me pack a quick Gobi paratha tiffin for [my child] on a busy school morning. Give me a simple recipe using [ingredients I already have at home], one time-saving shortcut, and a small fruit or salad to add on the side, so I can finish packing in [15 minutes]." },
  ],
  "snacks": [
    { title: "Teach my child to make simple Kachori", text: "Help me teach [my 10-year-old] to make a simple version of Kachori safely in the kitchen. Give me easy steps they can follow, clear safety rules about [heat and knives], and one job they can own so they feel proud of the result." },
    { title: "A light, low-sugar Kachori for healthy evenings", text: "Suggest a light, low-sugar version of Kachori for healthy evenings at [home], with more vegetables and less oil. Keep the recipe simple and the taste good, and tell me one easy swap for each heavy ingredient. This is general information only, not medical advice." },
    { title: "Make crispy Aloo tikki at home for tea-time", text: "Show me how to make crispy Aloo tikki at home for evening tea with [my family]. Give me a simple recipe with [ingredients I already have], tips to keep it crunchy, and the best chutney or dip to serve with it while it is still hot." },
  ],
  "sweets": [
    { title: "Fix my coconut ladoo that turned out not setting", text: "I tried making coconut ladoo and it turned out not setting. Tell me what went wrong in simple words, how I can fix this batch if possible, and what to change next time so it turns out right. Keep the advice practical for a home cook." },
    { title: "Plan jalebi in bulk for a wedding", text: "Help me plan jalebi for a wedding with a small batch. Work out the ingredients in bulk, the number of people needed to make it, and a simple day-by-day plan so everything is ready on time." },
    { title: "Fix my sattu ladoo that turned out grainy", text: "I tried making sattu ladoo and it turned out grainy. Tell me what went wrong in simple words, how I can fix this batch if possible, and what to change next time so it turns out right. Keep the advice practical for a home cook." },
  ],
  "pickles": [
    { title: "Sell imli pickle from home in small batches", text: "Help me plan selling imli pickle from home in small batches. Work out the cost per jar, a fair selling price in rupees, simple labelling, and how to take orders on WhatsApp. Keep the plan small and practical." },
    { title: "Balance salt, sour and spice in amla murabba", text: "Teach me how to balance salt, sour and spice in amla murabba. Explain what each one does, how to taste and adjust as I go, and how to fix the balance if one flavour is too strong." },
    { title: "Compare dried mango pickle and mixed fruit jam for a beginner", text: "Compare dried mango pickle and mixed fruit jam for a beginner. Explain which is easier to make, which costs less, which keeps longer, and which one I should try first. End with a clear recommendation for a first pickle." },
  ],
  "spices": [
    { title: "Toast cinnamon sticks for soup without burning", text: "Teach me how to toast cinnamon sticks in a pan for soup without burning it. Give me the heat level, the time, and the smell or colour change to watch for. Add what to do if it burns and how to start again quickly Adjust it to [your own taste] before serving." },
    { title: "Fix a dish with too much garam masala", text: "Help me fix vegetable curry that has too much garam masala in it for a festival meal. Give me three gentle ways to balance the flavour, like adding curd, potatoes or more of the base dish. Tell me which fix works best and what to avoid Adjust it to [your own taste] before serving." },
    { title: "Use chaat masala in soups and dals", text: "Show me how to use chaat masala in chutney to make it comforting on a busy weekday. Explain the tempering step, the order of adding spices, and how to adjust the heat for [your children]. Add a tip to make the dish taste fresh the next day." },
  ],
  "tea-coffee": [
    { title: "Make turmeric milk in a moka pot for a weekend brunch", text: "Show me how to make turmeric milk in a moka pot at [your home] for a weekend brunch. Explain how to fill it, the heat level to use, and when to take it off the stove. Add a tip for a smooth cup without bitterness." },
    { title: "Make chamomile tea without sugar after a long day", text: "Show me how to make chamomile tea taste good without sugar after a long day. Suggest natural ways to add sweetness or flavour, like spices or fruit, and how much to use. Add a note for people who must watch their sugar intake Adjust it to [your own taste] before serving." },
    { title: "Make lemon tea without sugar after a long day", text: "Show me how to make lemon tea taste good without sugar after a long day. Suggest natural ways to add sweetness or flavour, like spices or fruit, and how much to use. Add a note for people who must watch their sugar intake Adjust it to [your own taste] before serving." },
  ],
  "juices": [
    { title: "Fresh rose sharbat recipe at home", text: "Give me a simple recipe for fresh rose sharbat at home for [number] people. List the ingredients with quantities, the steps in order, and the total time needed. Tell me how to pick ripe ingredients at the market and how to serve it chilled for [occasion]." },
    { title: "Fresh khus sharbat recipe at home", text: "Give me a simple recipe for fresh khus sharbat at home for [number] people. List the ingredients with quantities, the steps in order, and the total time needed. Tell me how to pick ripe ingredients at the market and how to serve it chilled for [occasion]." },
    { title: "Fresh bel sharbat recipe at home", text: "Give me a simple recipe for fresh bel sharbat at home for [number] people. List the ingredients with quantities, the steps in order, and the total time needed. Tell me how to pick ripe ingredients at the market and how to serve it chilled for [occasion]." },
  ],
  "fasting-food": [
    { title: "Simple curd rice recipe for a fast day", text: "Give me a simple step-by-step recipe for curd rice for [number] people during a fast. List the ingredients with quantities, the cooking steps in order, and the total time. Tell me how to serve it hot with curd or chutney." },
    { title: "Simple peanut salad recipe for a fast day", text: "Give me a simple step-by-step recipe for peanut salad for [number] people during a fast. List the ingredients with quantities, the cooking steps in order, and the total time. Tell me how to serve it hot with curd or chutney." },
    { title: "Simple cucumber raita recipe for a fast day", text: "Give me a simple step-by-step recipe for cucumber raita for [number] people during a fast. List the ingredients with quantities, the cooking steps in order, and the total time. Tell me how to serve it hot with curd or chutney." },
  ],
  "restaurant-food": [
    { title: "Save money on a restaurant for a business meeting this weekend", text: "Show me simple ways to save money on a restaurant for a business meeting this weekend without cutting comfort or food quality. Pick a quiet place with good phone signal, clean tables, quick service and food that is easy to eat while talking. Keep it short enough to read in two minutes." },
    { title: "Handle a restaurant with a view for a Jain diet", text: "Help me handle a small problem with a restaurant with a view for a Jain diet calmly and politely, without spoiling the day. Choose a place with a pleasant view, clean windows, good food and seating that lets everyone enjoy it. Give me three clear options to pick from." },
    { title: "Handle a pet-friendly cafe this weekend", text: "Help me handle a small problem with a pet-friendly cafe this weekend calmly and politely, without spoiling the day. Check if pets are allowed outdoors, ask about water bowls and pick a calm table away from crowds. Keep it short enough to read in two minutes." },
  ],
  "food-storage": [
    { title: "Write cleaning the fridge with elderly parents", text: "Help me write a short, polite message to cleaning the fridge with elderly parents asking about timings, food and seating. Empty the fridge weekly, wipe shelves with warm soapy water, dry them and throw out old food. Include questions I can ask politely without feeling awkward." },
    { title: "Write chocolate in summer for a special occasion", text: "Help me write a short, polite message to chocolate in summer for a special occasion asking about timings, food and seating. Store chocolate in a cool, dry cupboard or the fridge door, wrapped well so it picks up no smell. Add a note on what to avoid." },
    { title: "Explain eggs in the fridge with [number] people", text: "Explain in simple words how eggs in the fridge with [number] people works for a beginner who has never tried it before. Keep eggs in their tray on a fridge shelf, never in the door, and check the date before cooking. If anyone feels unwell, seek professional help quickly and do not wait." },
  ],
  "tirumala": [
    { title: "Packing list for TTD website booking at Tirumala", text: "Make a packing list for booking on the TTD website during a [number]-day Tirumala trip for [number] people in [month]. Include clothes, footwear, medicines, snacks, documents and phone chargers. Keep the list light and practical for travelling by train from [city]." },
    { title: "Best time for free darshan at Tirumala", text: "Tell me the best time of year for free Sarva Darshan at Tirumala. Compare the crowd, weather and ticket availability across [month] and two other months, and suggest the best week for a family of [number] people travelling from [city]." },
    { title: "Book Padmavathi temple visit step by step", text: "Give me a clear step-by-step guide to book a visit to the Padmavathi temple in Tiruchanur for Tirumala for [number] people. Start from the official website or app, list the details I need ready, and explain the payment and confirmation steps. Add tips to avoid common mistakes." },
  ],
  "char-dham": [
    { title: "Costs of oxygen support on the Char Dham yatra", text: "Break down the likely costs of oxygen support on the high-altitude trek for a Char Dham yatra for [number] people from [city]. Include travel, stay, food, darshan and small extras. Give a total for a budget yatra and a comfortable yatra, and add one money-saving tip. This is general information only, not medical advice." },
    { title: "Costs of first aid on the trek on the Char Dham yatra", text: "Break down the likely costs of first aid on the trek for a Char Dham yatra for [number] people from [city]. Include travel, stay, food, darshan and small extras. Give a total for a budget yatra and a comfortable yatra, and add one money-saving tip. In an emergency, seek professional help immediately." },
    { title: "Mistakes to avoid with weather on the yatra on Char Dham", text: "List the common mistakes people make with the weather on the Char Dham route on the Char Dham yatra and how to avoid each one. Cover booking, timing, packing, food and the walk. Keep each point short and practical for a first-time pilgrim from [city]. In an emergency, seek professional help immediately." },
  ],
  "kerala-travel": [
    { title: "Alleppey on a budget of ₹15,000 per person", text: "Show me how to enjoy Alleppey on a budget of ₹15,000 per person for a couple on holiday. Suggest cheap stays, free or low-cost places to see, local transport and affordable food. Keep the trip fun and comfortable without spending on anything unnecessary. Use [my travel dates] when planning this trip." },
    { title: "Kochi on a budget of ₹10,000 per person", text: "Show me how to enjoy Kochi on a budget of ₹10,000 per person for a group of four friends. Suggest cheap stays, free or low-cost places to see, local transport and affordable food. Keep the trip fun and comfortable without spending on anything unnecessary. Tailor it to [my budget and travel dates]." },
    { title: "Varkala on a budget of ₹8,000 per person", text: "Show me how to enjoy Varkala on a budget of ₹8,000 per person for two friends on a budget trip. Suggest cheap stays, free or low-cost places to see, local transport and affordable food. Keep the trip fun and comfortable without spending on anything unnecessary. Plan it for [my travel dates]." },
  ],
  "goa-travel": [
    { title: "Baga Beach on a budget of ₹10,000 per person", text: "Show me how to enjoy Baga Beach on a budget of ₹10,000 per person for a group of four friends. Suggest cheap stays, free or low-cost places to see, local transport and affordable food. Keep the trip fun and comfortable without spending on anything unnecessary. Use [my travel dates] when planning this trip." },
    { title: "Candolim on a budget of ₹8,000 per person", text: "Show me how to enjoy Candolim on a budget of ₹8,000 per person for two friends on a budget trip. Suggest cheap stays, free or low-cost places to see, local transport and affordable food. Keep the trip fun and comfortable without spending on anything unnecessary. Tailor it to [my budget and travel dates]." },
    { title: "Palolem on a budget of ₹30,000 per person", text: "Show me how to enjoy Palolem on a budget of ₹30,000 per person for a family with two kids. Suggest cheap stays, free or low-cost places to see, local transport and affordable food. Keep the trip fun and comfortable without spending on anything unnecessary. Plan it for [my travel dates]." },
  ],
  "dubai-travel": [
    { title: "Dubai water parks: family with kids", text: "Plan a Dubai trip about Dubai water parks for a family with two young children. Suggest kid-friendly timings, rest breaks, food stops and activities that keep children happy, plus what to pack for them. Keep the pace slow and the day short, with costs in rupees." },
    { title: "Dubai with a toddler: honeymoon version", text: "Plan a romantic Dubai trip about Dubai with a toddler for a newly married couple. Suggest quiet spots, a nice dinner, photo places and one special experience, with a day-wise plan and costs in rupees. Keep it relaxed, private and easy to follow." },
    { title: "A Dubai stopover: photo spots", text: "List the best photo spots in Dubai for a Dubai stopover. For each spot, tell me the best time of day, what to capture, and one simple tip for a good picture with a phone. Add a note on any photo rules or fees, and suggest a route covering them in one day." },
  ],
  "singapore-travel": [
    { title: "Chinatown: mistakes to avoid", text: "List the common mistakes Indian travellers make when visiting Singapore for Chinatown, Little India and Kampong Glam. For each mistake, explain what goes wrong and what to do instead. Keep it practical, honest and kind, so a first-time visitor can avoid wasting money or time." },
    { title: "Singapore adventure: weekend plan", text: "Plan a quick weekend trip to Singapore focused on Singapore adventure and water fun. I leave on Friday evening and return on Sunday night, so fit the best experiences into two days. Include flights, stay, food and tickets in rupees, with a simple hour-by-hour plan." },
    { title: "Singapore during Great Singapore Sale: visa and documents", text: "Explain the visa and documents I need for a Singapore trip about Singapore during the Great Singapore Sale. List each document, where to get it, how long it takes, and the common mistakes Indian travellers make. Add a simple checklist I can tick off before I apply." },
  ],
  "thailand-travel": [
    { title: "Thailand cultural trip for a family with two young kids", text: "Plan a cultural Thailand trip for a family with two young kids over 5 days focused on temples, museums, local crafts and traditional shows. Include one hands-on activity like cooking or weaving, and a quiet evening at a local market. Add tips on respectful dress and behaviour." },
    { title: "Koh Phi Phi 7-day trip plan for elderly parents", text: "Plan a 7-day trip to Koh Phi Phi in Thailand for elderly parents. Give a simple day-by-day plan with one main sight, one food stop and one relaxed evening activity each day. Keep travel time short, add a rest break after lunch, and suggest a calm place to stay near the centre." },
    { title: "Pattaya 5-day trip plan for a solo traveller", text: "Plan a 5-day trip to Pattaya in Thailand for a solo traveller. Give a simple day-by-day plan with one main sight, one food stop and one relaxed evening activity each day. Keep travel time short, add a rest break after lunch, and suggest a calm place to stay near the centre." },
  ],
  "europe-travel": [
    { title: "Europe trip for a traveller with asthma in June in Vienna", text: "I have asthma and I am visiting Vienna in Europe in June. Give me practical tips on cold air, dust, and carrying inhalers and medicines. Add what to discuss with my doctor first. This is general information only, not medical advice; check with a doctor before you travel." },
    { title: "Best of Paris in 3 days", text: "I have 3 days in Paris and want to see the best of it without rushing. Make a relaxed plan with two sights a day, a good lunch spot, and one evening activity. Tell me what to skip if I feel tired, and how much time to keep free each day." },
    { title: "Europe trip for a traveller with a gluten allergy in December in Barcelona", text: "I have a gluten allergy and I am visiting Barcelona in Europe in December. Teach me how to explain it in the local language, which dishes are usually safe, and how to check labels. Add tips on carrying snacks and medicine. This is general information only, not medical advice; check with a doctor before you travel." },
  ],
  "usa-travel": [
    { title: "Where to stay in Los Angeles", text: "Help me choose where to stay for a first trip to Los Angeles in [travel month] with a budget of [budget in rupees] per night. Compare hotels, homestays and rentals near Hollywood, Santa Monica beach, and the Griffith Observatory, and list what to check before booking." },
    { title: "Getting around Los Angeles", text: "Plan my local travel for a first trip to Los Angeles in [travel month]. Compare a rental car, taxis and public transport for reaching Hollywood, Santa Monica beach, and the Griffith Observatory, with rough costs in rupees, and say which option suits a family best." },
    { title: "Mistakes to avoid in Los Angeles", text: "List the common mistakes first-timers make on a first trip to Los Angeles and how to avoid each one. Cover bookings, weather, money and timing, and add a warning about Hollywood, Santa Monica beach, and the Griffith Observatory that most people miss. Keep the advice simple and practical." },
  ],
  "hill-stations": [
    { title: "Where to stay in Munnar", text: "Help me choose where to stay for a trip to Munnar in [travel month] with a budget of [budget in rupees] per night. Compare hotels, homestays and rentals near tea gardens, the Eravikulam National Park, and a tea factory visit, and list what to check before booking." },
    { title: "Getting around Munnar", text: "Plan my local travel for a trip to Munnar in [travel month]. Compare a rental car, taxis and public transport for reaching tea gardens, the Eravikulam National Park, and a tea factory visit, with rough costs in rupees, and say which option suits a family best." },
    { title: "Mistakes to avoid in Munnar", text: "List the common mistakes first-timers make on a trip to Munnar and how to avoid each one. Cover bookings, weather, money and timing, and add a warning about tea gardens, the Eravikulam National Park, and a tea factory visit that most people miss. Keep the advice simple and practical." },
  ],
  "beaches": [
    { title: "Water sports at Palolem Beach", text: "Tell me about the water sports available at Palolem Beach in Goa. List the popular activities, their usual prices, which ones are safe for beginners, what safety gear to check, and the best time of day to try them with [my family]." },
    { title: "Staying safe while swimming at Palolem Beach", text: "Explain how to stay safe while swimming at Palolem Beach in Goa. Tell me how to read the sea, spot strong currents, choose a safe area, and what to do in an emergency. Add tips for children, and note that this is general information, not professional safety advice, so follow the lifeguards and local guidance." },
    { title: "Packing list for Palolem Beach", text: "Make a packing list for a day trip to Palolem Beach in Goa. Include clothes, sun protection, water, snacks, a first-aid kit and things for children. Add what not to carry, and a simple checklist I can tick off before leaving [home] in the morning." },
  ],
  "road-trips": [
    { title: "Best time for a Delhi to Jaipur road trip", text: "Tell me the best time of year for a road trip from Delhi to Jaipur. Explain the weather in each season, which months to avoid, how the road conditions change, and how crowds and hotel prices vary. End with a clear recommendation for a first-time driver with [family]." },
    { title: "Packing list for a Delhi to Jaipur road trip", text: "Make a packing list for a road trip from Delhi to Jaipur for [four people]. Include clothes, food, water, medicines, a first-aid kit, car tools, chargers and things for children. Add what not to carry, and a simple checklist to tick off before leaving [home]." },
    { title: "Photo stops on a Delhi to Jaipur road trip", text: "Suggest the best photo stops on a road trip from Delhi to Jaipur. List five scenic spots along the way, the best time of day for each, simple tips for taking good photos on [my phone], and safe places to park while I take pictures." },
  ],
  "train-travel": [
    { title: "Find the right platform at a big station - station guide", text: "Guide me through the station steps for finding the right platform at a big station when I travel from [departure city] to [arrival city]. Tell me when to reach the station, where to wait, how to find my coach, and what to do if my platform changes at the last minute." },
    { title: "Book a Tatkal ticket - weekend plan", text: "Plan a relaxed weekend train trip from [departure city] to [arrival city] that includes booking a Tatkal ticket. Give me a simple hour-by-hour plan for [number] people, include food and rest breaks, and keep the total cost within [amount in rupees]." },
    { title: "Handle motion sickness on a train - festival rush plan", text: "Help me plan handling motion sickness on a train during the busy festival season for a train trip from [departure city] to [arrival city]. Tell me how early I should book, what backup plans to keep ready, and how to stay calm if tickets are full or trains run late. Note: this is general information only, not medical advice." },
  ],
  "flight-travel": [
    { title: "Ask for wheelchair help at the airport - save money", text: "Show me smart ways to save money while asking for wheelchair help at the airport for a flight from [departure city] to [arrival city]. Compare the cheaper choices with the comfortable ones, tell me when booking early helps, and warn me about hidden charges I might miss." },
    { title: "Pack a cabin bag for a short flight - solo trip plan", text: "Help me plan packing a cabin bag for a short flight for my first solo flight from [departure city] to [arrival city] on [travel date]. Cover safety, food, luggage and what to do at the airport, and give me the confidence to fly alone without worry." },
    { title: "Ask for wheelchair help at the airport - weekend plan", text: "Plan a relaxed weekend trip by flight from [departure city] to [arrival city] that includes asking for wheelchair help at the airport. Give me a simple hour-by-hour plan for [number] people, include food and rest breaks, and keep the total cost within [amount in rupees]." },
  ],
  "honeymoon": [
    { title: "3-day itinerary for a Bali honeymoon", text: "Plan 3-day itinerary for a honeymoon in Bali. We start on [date], stay [number of days], and our budget is [budget in rupees]. Explain a relaxed day-by-day plan with one main activity each morning, free time each afternoon and a quiet evening together." },
    { title: "3-day itinerary for a Dubai honeymoon", text: "I need 3-day itinerary for our honeymoon in Dubai. We leave on [date] for [number of days] and can spend [budget in rupees]. Please cover a relaxed day-by-day plan with one main activity each morning, free time each afternoon and a quiet evening together in simple steps." },
    { title: "3-day itinerary for a Thailand honeymoon", text: "Make 3-day itinerary for a couple honeymooning in Thailand on [date] for [number of days], with a budget of [budget in rupees]. Include a relaxed day-by-day plan with one main activity each morning, free time each afternoon and a quiet evening together." },
  ],
  "solo-travel": [
    { title: "Budget plan for a solo trip to Rishikesh", text: "Plan budget plan for a solo trip to Rishikesh. I start on [date], stay [number of days], and my budget is [budget in rupees]. Explain a simple budget for stay, food, transport and activities, with a daily limit and a small buffer for surprises." },
    { title: "Budget plan for a solo trip to Varanasi", text: "I need budget plan for a solo trip to Varanasi. I leave on [date] for [number of days] and can spend [budget in rupees]. Please cover a simple budget for stay, food, transport and activities, with a daily limit and a small buffer for surprises in simple steps." },
    { title: "Budget plan for a solo trip to Hampi", text: "Make budget plan for a solo traveller visiting Hampi on [date] for [number of days], with a budget of [budget in rupees]. Include a simple budget for stay, food, transport and activities, with a daily limit and a small buffer for surprises." },
  ],
  "family-travel": [
    { title: "Plan Goa trip with kids", text: "Help me plan a Goa trip for our family trip to [destination] with our [child's age] child. Cover the best time to go, how many days we need, and safe beaches, water sports for older kids and family stays. Keep the plan simple, relaxed and realistic for Indian families." },
    { title: "Plan Kerala trip with kids", text: "Help me plan a Kerala trip for our family trip to [destination] with our [child's age] child. Cover the best time to go, how many days we need, and houseboats, backwaters, spice gardens and gentle walks. Keep the plan simple, relaxed and realistic for Indian families." },
    { title: "Plan Rajasthan trip with kids", text: "Help me plan a Rajasthan trip for our family trip to [destination] with our [child's age] child. Cover the best time to go, how many days we need, and palaces, forts, camel rides and desert evenings. Keep the plan simple, relaxed and realistic for Indian families." },
  ],
  "senior-travel": [
    { title: "Plan Sleep on trips for seniors", text: "Help me plan sleeping well on trips for my [age]-year-old [parent] travelling to [destination] for [number of days] days. Cover the best time to go, a gentle daily pace, and familiar pillows, quiet rooms, regular bedtime and avoiding late nights. Keep the plan calm, comfortable and easy to follow." },
    { title: "Plan Rest days for seniors", text: "Help me plan planning rest days for my [age]-year-old [parent] travelling to [destination] for [number of days] days. Cover the best time to go, a gentle daily pace, and a full day off, reading, gentle walks and doing nothing happily. Keep the plan calm, comfortable and easy to follow." },
    { title: "Plan Sightseeing at a slow pace for seniors", text: "Help me plan slow sightseeing for my [age]-year-old [parent] travelling to [destination] for [number of days] days. Cover the best time to go, a gentle daily pace, and one sight a day, sitting breaks and enjoying the view. Keep the plan calm, comfortable and easy to follow." },
  ],
  "budget-travel": [
    { title: "Bargain and shop wisely in Kodaikanal", text: "Teach me how to bargain and shop wisely in the markets of Kodaikanal on a budget of ₹10,000. List what is worth buying, fair prices for common souvenirs, polite bargaining lines and the tourist traps I should walk away from." },
    { title: "Budget group trip to Mysore with friends", text: "Plan a budget group trip to Mysore for 4 friends over 5 days. Show how to split costs fairly, book group stays, share transport, collect money without arguments and keep one person from paying for everyone." },
    { title: "Slow budget trip to Hampi for seniors", text: "Plan a slow, comfortable budget trip to Hampi for senior citizens over 2 days. Suggest stays with lifts and ground-floor rooms, short travel days, nearby medical help, simple food and sights that need very little walking or climbing." },
  ],
  "passport": [
    { title: "Step-by-step guide for address update", text: "Explain step by step how to apply for updating my address in my passport in India as a first-time applicant. List the documents I need, where to apply, the fees, how long it takes and the common mistakes that delay the application." },
    { title: "Document checklist for NRI renewal", text: "Help me prepare for renewing my passport as an NRI. Give me a checklist of documents, explain which ones need originals and which need photocopies, and tell me what to do if one document has a small spelling mistake." },
    { title: "Fresh passport when pages run out for old handwritten passport", text: "Tell me how to get a fresh passport for renewing a passport issued long ago by hand if my old one has no blank pages left. Explain whether this counts as reissue, which form to use, the fees, and whether my valid visas can be transferred or carried with the old passport." },
  ],
  "aadhaar": [
    { title: "Understand correcting my name in Aadhaar simply", text: "Explain correcting the spelling of my name in Aadhaar to me in very simple words, as if I am hearing about it for the first time. Tell me what it means, why it matters for a common person in India, and what I should do first. Keep the answer short, clear and easy to follow." },
    { title: "Step-by-step guide to correcting my name in Aadhaar", text: "Give me a clear step-by-step guide for correcting the spelling of my name in Aadhaar. List each step in order, tell me what I need to keep ready before I start, and say how long each step usually takes. Add one tip to avoid the most common mistake beginners make." },
    { title: "Checklist for correcting my name in Aadhaar", text: "Make a simple checklist for correcting the spelling of my name in Aadhaar that I can tick off one by one. Include everything I must carry, check or confirm, and leave space for notes after each item. Keep the list short enough to finish in a single visit or sitting." },
  ],
  "diwali": [
    { title: "Understand making a rangoli for Diwali simply", text: "Explain making a rangoli for Diwali to me in very simple words, as if I am hearing about it for the first time. Tell me what it means, why it matters for a common person in India, and what I should do first. Keep the answer short, clear and easy to follow." },
    { title: "Step-by-step guide to making a rangoli for Diwali", text: "Give me a clear step-by-step guide for making a rangoli for Diwali. List each step in order, tell me what I need to keep ready before I start, and say how long each step usually takes. Add one tip to avoid the most common mistake beginners make." },
    { title: "Checklist for making a rangoli for Diwali", text: "Make a simple checklist for making a rangoli for Diwali that I can tick off one by one. Include everything I must carry, check or confirm, and leave space for notes after each item. Keep the list short enough to finish in a single visit or sitting." },
  ],
  "holi": [
    { title: "Use pre-Holi coconut oil shield for kids", text: "Explain pre-Holi coconut oil shield to me in plain words for Holi. Tell me what to do, what to avoid, and how to use it safely for [kids and elders]. Keep it simple and practical. Note: this is general information only, not medical advice — seek professional help for serious problems." },
    { title: "Use aloe vera care after Holi for kids", text: "Help me use aloe vera care after Holi at home with my family of [number of people] for Holi. Give me a simple step-by-step plan, a short list of things I need, and easy tips for a beginner. Note: this is general information only, not medical advice — seek professional help for serious problems." },
    { title: "Use gentle colour removal balm for kids", text: "Explain gentle colour removal balm to me in plain words for Holi. Tell me what to do, what to avoid, and how to use it safely for [kids and elders]. Keep it simple and practical. Note: this is general information only, not medical advice — seek professional help for serious problems." },
  ],
  "christmas": [
    { title: "Buy Christmas gift for mother for kids", text: "Help me buy Christmas gift for mother at home with my family of [number of people] for Christmas. Give me a simple step-by-step plan, a short list of things I will need, and easy tips for a beginner. Keep the words plain and the steps short enough to follow without stress." },
    { title: "Buy Christmas gift for father for kids", text: "Explain Christmas gift for father to me like I am new to Christmas. Tell me what it is, why people love it, and how to buy it safely for [kids and elders at home]. Include common mistakes to avoid, a quick checklist, and one simple tip I can remember easily on the day." },
    { title: "Buy Christmas gift for siblings for kids", text: "Give me a budget-friendly plan to buy Christmas gift for siblings for Christmas this year. My budget is [amount] and I have [number of days] to prepare. Compare two simple options, tell me which one is easiest for a beginner, and add a short shopping list." },
  ],
  "eid": [
    { title: "Arrange henna for Eid", text: "Show me how to arrange henna designs for Eid in [my city] without spending too much. Cover simple floral patterns for hands, a realistic budget, and a simple timetable for the day so nothing feels rushed or confusing for a first-timer." },
    { title: "Arrange Eid clothes shopping", text: "Show me how to arrange new Eid clothes for the family in [my city] without spending too much. Cover kurta sets, shoes and accessories, a realistic budget, and a simple timetable for the day so nothing feels rushed or confusing for a first-timer." },
    { title: "Arrange home decoration for Eid", text: "Show me how to arrange Eid decorations at home in [my city] without spending too much. Cover lights, lanterns and banners, a realistic budget, and a simple timetable for the day so nothing feels rushed or confusing for a first-timer." },
  ],
  "navratri": [
    { title: "Arrange nine forms of Durga", text: "Show me how to arrange the nine forms of Durga in [my city] without spending too much. Cover one goddess for each day, a realistic budget, and a simple timetable so the days feel organised and peaceful for a first-timer." },
    { title: "Arrange colour of the day", text: "Show me how to arrange Navratri colours for each day in [my city] without spending too much. Cover nine colours and outfit ideas, a realistic budget, and a simple timetable so the days feel organised and peaceful for a first-timer." },
    { title: "Arrange home rangoli", text: "Show me how to arrange a Navratri rangoli at home in [my city] without spending too much. Cover flowers, colours and patterns, a realistic budget, and a simple timetable so the days feel organised and peaceful for a first-timer." },
  ],
  "ramadan": [
    { title: "Fasting while pregnant for a busy week", text: "Help me with fasting while pregnant for a busy week. Rest often, eat iron-rich foods, and watch for dizziness or very low energy. Keep it simple, give me three easy steps, and one tip to get started today. Note: this is general information only, not medical advice. Please check with a doctor for personal guidance." },
    { title: "Healthy fasting tips with simple ingredients", text: "Help me with healthy fasting with simple ingredients. Eat balanced meals, avoid too much fried food, and drink water slowly after sunset. Keep it simple, give me three easy steps, and one tip to get started today. Note: this is general information only, not medical advice. Please check with a doctor for personal guidance." },
    { title: "Intention for fasting for beginners", text: "Write a friendly beginner's guide to the intention for fasting for a beginner. Learn the niyyah, say it before dawn, and teach children its simple meaning. Cover the basics first, then add three practical tips, and finish with a short list of common mistakes to avoid." },
  ],
  "pongal": [
    { title: "Bhogi festival for a small family", text: "Help me with the Bhogi festival for a small family. Clean the house, burn old unwanted things safely, and light a small bonfire at dawn. Keep it simple, give me three easy steps, and one tip to get started today. If anyone is seriously hurt or unwell, seek professional help right away." },
    { title: "Pongal home decorations step by step", text: "Write a friendly beginner's guide to Pongal home decorations step by step. Hang mango leaves, marigolds and sugarcane at the door and in the puja room. Cover the basics first, then add three practical tips, and finish with a short list of common mistakes to avoid." },
    { title: "Pongal music playlist for beginners", text: "Write a friendly beginner's guide to a Pongal music playlist for a beginner. Make a list of folk and film songs about harvest, sun and village life. Cover the basics first, then add three practical tips, and finish with a short list of common mistakes to avoid." },
  ],
  "onam": [
    { title: "Onam sadhya menu planning — messages to share", text: "Write 5 warm and simple messages about Onam sadhya menu planning that I can send to [my family] on WhatsApp. Mention a grand vegetarian feast served on a banana leaf with many small dishes, rice and payasam, keep each message short and kind, and make them suitable for elders, friends and children alike." },
    { title: "Onam sadhya menu planning — a plan on a small budget", text: "Help me enjoy Onam sadhya menu planning on a small budget of [₹amount]. Suggest low-cost ways to cover a grand vegetarian feast served on a banana leaf with many small dishes, rice and payasam, what to skip without losing the joy, and how to share costs fairly with [my family] so everyone feels included." },
    { title: "Onam sadhya menu planning — common mistakes to avoid", text: "Tell me the common mistakes beginners make with Onam sadhya menu planning and how to avoid them. Explain a grand vegetarian feast served on a banana leaf with many small dishes, rice and payasam, give a better way for each mistake, and end with a short reminder I can check on [the day]." },
  ],
  "raksha-bandhan": [
    { title: "Decorating a rakhi thali — messages to share", text: "Write 5 warm and simple messages about decorating a rakhi thali that I can send to [my family] on WhatsApp. Mention a decorated plate with rakhi, kumkum, rice, diya, sweets and flowers for the ceremony, keep each message short and kind, and make them suitable for elders, friends and children alike." },
    { title: "Decorating a rakhi thali — a plan on a small budget", text: "Help me enjoy decorating a rakhi thali on a small budget of [₹amount]. Suggest low-cost ways to cover a decorated plate with rakhi, kumkum, rice, diya, sweets and flowers for the ceremony, what to skip without losing the joy, and how to share costs fairly with [my family] so everyone feels included." },
    { title: "Decorating a rakhi thali — common mistakes to avoid", text: "Tell me the common mistakes beginners make with decorating a rakhi thali and how to avoid them. Explain a decorated plate with rakhi, kumkum, rice, diya, sweets and flowers for the ceremony, give a better way for each mistake, and end with a short reminder I can check on [the day]." },
  ],
  "karva-chauth": [
    { title: "Pick from six gifts for my wife on Karva Chauth with my grandmother", text: "Help me pick a thoughtful Karva Chauth gift for my wife with help from my grandmother. Suggest six ideas across budgets, from jewellery and sarees to a handwritten letter. Add tips to wrap it nicely and present it after the fast is broken." },
    { title: "Make my first Karva Chauth special for myself", text: "Give me ideas to make myself first Karva Chauth feel special. Suggest a small surprise, a thoughtful gift and a sweet note, plus a simple plan for the evening together. Keep everything warm, personal and easy to arrange at home." },
    { title: "Plan Karva Chauth with my sister with my grandmother", text: "Help me plan a Karva Chauth celebration with my sister and my grandmother. Suggest how to do the puja together, share the katha, and enjoy the evening as a family. Add ideas for a small gift exchange after the fast is broken." },
  ],
  "ganesh-chaturthi": [
    { title: "Visit a Ganesh pandal in Chennai with my school friends", text: "Help me plan a visit to a famous Ganesh pandal in Chennai with my school friends. Suggest the best time to go, what to carry, and how to enjoy the darshan peacefully in a crowd. Add tips to keep children close and stay hydrated." },
    { title: "Choose from four Ganesh Chaturthi gifts with my friends", text: "Help me choose thoughtful Ganesh Chaturthi gifts with my friends. Suggest four ideas, from small idols and sweets to useful home gifts, across budgets. Add tips to wrap them nicely and give them with a warm wish." },
    { title: "Make a toran with six designs for Ganesh Chaturthi with my society", text: "Teach me to make a pretty toran for Ganesh Chaturthi with my society. Suggest six easy designs using mango leaves, marigold and ribbon, and explain each step for a beginner. Add tips to hang it safely at the front door." },
  ],
  "janmashtami": [
    { title: "Capture memories of a dahi handi celebration", text: "Help me save the memories of a dahi handi celebration in a simple, lovely way. Suggest five photo ideas, one short video to record, and a fun way to display the pictures at home. Add tips for natural light, and a quick idea for a small album I can make with [my family]." },
    { title: "The deeper meaning of a dahi handi celebration", text: "Help me understand the deeper meaning behind a dahi handi celebration and how it can guide my daily life. Explain the values it teaches in simple words, give two small ways I can practise them this week, and end with a short thought I can reflect on quietly." },
    { title: "Plan a Krishna bhajan playlist", text: "Help me plan a Krishna bhajan playlist step by step. Give me a simple timeline, a short list of things I need, and easy instructions I can follow without any prior experience. Keep it beginner-friendly and end with a small checklist I can tick off as I go." },
  ],
  "mahashivratri": [
    { title: "Capture memories of the four prahars of Mahashivratri night", text: "Help me save the memories of the four prahars of Mahashivratri night in a simple, lovely way. Suggest five photo ideas, one short video to record, and a fun way to display the pictures at home. Add tips for natural light, and a quick idea for a small album I can make with [my family]." },
    { title: "The deeper meaning of the four prahars of Mahashivratri night", text: "Help me understand the deeper meaning behind the four prahars of Mahashivratri night and how it can guide my daily life. Explain the values it teaches in simple words, give two small ways I can practise them this week, and end with a short thought I can reflect on quietly." },
    { title: "Plan Mahashivratri fasting rules", text: "Help me plan Mahashivratri fasting rules step by step. Give me a simple timeline, a short list of things I need, and easy instructions I can follow without any prior experience. Please note this is general information only, not medical advice; check with your doctor before fasting." },
  ],
  "bhajans": [
    { title: "Ask the AI to explain bhajan words", text: "Ask the AI to explain the hard words in a Ayyappa bhajan I love. Tell it to give simple meanings, the story behind the words, and an easy English version of the chorus, so I can sing with full understanding at [occasion]." },
    { title: "Practise bhajan singing every day", text: "Make me a simple seven-day plan to practise singing Sai Baba bhajans for fifteen minutes a day. Include warm-ups, one song per day, a rhythm exercise with a [instrument], and a small test on day seven before I sing at an anniversary celebration." },
    { title: "Learn the meaning of a Vitthal bhajan", text: "Explain the meaning of a well-known Vitthal bhajan in simple English, line by line, so I can understand every word before I sing it. Include the story behind the song, the feeling it carries, and one easy way to remember its main message for [occasion]." },
  ],
  "mantras": [
    { title: "Chant Om Sri Ram Jai Ram Jai Jai Ram for a new beginning", text: "Help me begin a new chapter of life by chanting the Om Sri Ram Jai Ram Jai Jai Ram every [time of day]. Suggest a simple thirty-day plan, how many rounds to start with, and a small ritual, like lighting a lamp, to mark the start of the practice." },
    { title: "Combine Om Shani Devaya Namah with meditation", text: "Show me how to combine chanting the Om Shani Devaya Namah with five minutes of quiet meditation at [time of day]. Give me the order of steps, how to breathe, how to move from chanting to silence, and a simple way to end the session peacefully." },
    { title: "Chant Om Tat Sat for letting go of stress", text: "Give me a simple evening routine using the Om Tat Sat to let go of the day's stress, chanting at [time of day]. Suggest slow chanting, deep breaths, and a quiet moment after the last round. This is general information only, not medical advice." },
  ],
  "meditation": [
    { title: "Loving-kindness meditation explained simply", text: "Explain loving-kindness meditation in simple words for a complete beginner in India. Tell me what it is, why people practise it, and how to start today with [time available] and [place]. Give me three easy first steps and one simple sign that I am doing it right." },
    { title: "Sending kind thoughts explained simply", text: "Explain sending kind thoughts to others in simple words for a complete beginner in India. Tell me what it is, why people practise it, and how to start today with [time available] and [place]. Give me three easy first steps and one simple sign that I am doing it right." },
    { title: "Forgiveness meditation explained simply", text: "Explain a forgiveness meditation in simple words for a complete beginner in India. Tell me what it is, why people practise it, and how to start today with [time available] and [place]. Give me three easy first steps and one simple sign that I am doing it right." },
  ],
  "spirituality": [
    { title: "Daily spiritual routine explained simply", text: "Explain a daily spiritual routine in simple words for a complete beginner in India. Tell me what it is, why people practise it, and how to start today with [time available] and [place]. Give me three easy first steps and one simple sign that I am doing it right." },
    { title: "Weekly spiritual routine explained simply", text: "Explain a weekly spiritual routine in simple words for a complete beginner in India. Tell me what it is, why people practise it, and how to start today with [time available] and [place]. Give me three easy first steps and one simple sign that I am doing it right." },
    { title: "Spiritual practice for beginners explained simply", text: "Explain spiritual practice for beginners in simple words for a complete beginner in India. Tell me what it is, why people practise it, and how to start today with [time available] and [place]. Give me three easy first steps and one simple sign that I am doing it right." },
  ],
  "jainism": [
    { title: "Pratikraman: Meaning and practice", text: "Help me celebrate pratikraman, the Jain practice of reflection and repentance with [my family] this year in a simple and meaningful way. Suggest decorations, food ideas, a short story to share, and one kind act we can do together for someone in need." },
    { title: "Parsvanatha: A simple plan", text: "Write ten short affirmations based on Lord Parsvanatha, the twenty-third Tirthankara that I can read each morning before [work]. Keep each one to a single line, use simple hopeful words, and make them easy to remember without a book." },
    { title: "Dilwara Temples: A beginner guide", text: "Give me seven small habits based on the Dilwara temples of Mount Abu that I can build into my day without changing my routine much. For each habit, tell me when to do it, how long it takes, and how it helps me and [my family]." },
  ],
  "hinduism": [
    { title: "Hindu Symbols: Explained simply", text: "Help me plan a small family activity around Hindu symbols and their meanings for [Sunday afternoon]. Include what we need, how long it takes, a short story to share, and a simple discussion question for everyone at the table." },
    { title: "Guru Tradition: A beginner guide", text: "Write ten short affirmations based on the guru tradition in Hinduism that I can read each morning before [work]. Keep each one to a single line, use simple hopeful words, and make them easy to remember without a book." },
    { title: "Hindu Art: Daily practice for beginners", text: "Explain the history behind Hindu art and temple sculpture in simple words, from how it began to how people practise it today in [India]. Add three interesting facts, one common misunderstanding, and a short timeline I can remember." },
  ],
  "islam": [
    { title: "Talk to my child about Morning and evening Adhkar (remembrances)", text: "Help me talk to [my child] about morning and evening Adhkar (remembrances) in a simple, honest way. Give me easy words to use, three questions they might ask with kind answers, and a way to end the talk warmly." },
    { title: "Build a daily routine around Eid al-Adha celebrations", text: "Give me a simple daily routine for Eid al-Adha celebrations that fits into [my busy schedule]. Include morning and evening steps, how much time each step takes, and a gentle reminder to keep it going." },
    { title: "Explain Islamic etiquette and manners (Adab) to a friend", text: "Write a short note I can send to [a friend] explaining Islamic etiquette and manners (Adab) and why it matters to me. Keep the tone warm and respectful, use simple words, and invite them to ask questions if they are curious." },
  ],
  "christianity": [
    { title: "Tell a simple story about The Holy Spirit", text: "Tell me a short, easy story about the Holy Spirit that I can share with [my 8-year-old child]. Use simple words, add one kind lesson at the end, and suggest two questions to ask after the story." },
    { title: "Talk to my child about The importance of the church", text: "Help me talk to [my child] about the importance of the church in a simple, honest way. Give me easy words to use, three questions they might ask with kind answers, and a way to end the talk warmly." },
    { title: "Explain Palm Sunday to a friend", text: "Write a short note I can send to [a friend] explaining Palm Sunday and why it matters to me. Keep the tone warm and respectful, use simple words, and invite them to ask questions if they are curious." },
  ],
  "sikhism": [
    { title: "Guru Gobind Singh its festivals and celebrations", text: "Explain how the life of Guru Gobind Singh is celebrated, for a beginner in India. Describe what happens, what people eat and wear, how families prepare at home, and one respectful way a beginner can join in or observe." },
    { title: "Guru Gobind Singh visiting a place of worship", text: "Guide me on visiting a place connected with the life of Guru Gobind Singh for the first time. Tell me what to wear, what to expect inside, the basic etiquette to follow, and what to do if I feel unsure." },
    { title: "Guru Gobind Singh a morning practice to try", text: "Give me a calm ten-minute morning practice based on the life of Guru Gobind Singh that a beginner can do at home. Include what to sit or stand like, what to focus on, and how to end the practice peacefully." },
  ],
  "buddhism": [
    { title: "Four Noble Truths its festivals and celebrations", text: "Explain how the Four Noble Truths is celebrated, for a beginner in India. Describe what happens, what people eat and wear, how families prepare at home, and one respectful way a beginner can join in or observe." },
    { title: "Four Noble Truths visiting a place of worship", text: "Guide me on visiting a place connected with the Four Noble Truths for the first time. Tell me what to wear, what to expect inside, the basic etiquette to follow, and what to do if I feel unsure." },
    { title: "Four Noble Truths a morning practice to try", text: "Give me a calm ten-minute morning practice based on the Four Noble Truths that a beginner can do at home. Include what to sit or stand like, what to focus on, and how to end the practice peacefully." },
  ],
  "english": [
    { title: "Prepare a 1-minute talk on Self-introduction", text: "Help me prepare a simple 1-minute talk on introducing myself confidently while travelling. Give me an opening line, 3 main points in easy words, and a closing line. Keep the language simple enough for a beginner to speak slowly and clearly." },
    { title: "Ask and answer questions about Self-introduction", text: "Give me 8 questions and short sample answers about introducing myself confidently at a wedding. Make the questions easy, the answers 1 or 2 sentences long, and add one follow-up question for each answer so the conversation keeps going naturally." },
    { title: "Learn polite phrases for Self-introduction", text: "Give me 10 polite English phrases for introducing myself confidently with a friend. For each phrase, show one real situation where I can use it, and one rude or awkward version I should avoid. Keep the tone warm and respectful." },
  ],
  "hindi": [
    { title: "Prepare a 1-minute Hindi talk on Hindi greetings", text: "Help me prepare a simple 1-minute talk in Hindi on greeting people in Hindi while travelling. Give me an opening line, 3 main points in easy Hindi, and a closing line. Show everything in Devanagari and Roman letters so I can read it aloud." },
    { title: "Ask and answer questions in Hindi about Hindi greetings", text: "Give me 8 easy questions and short sample answers in Hindi about greeting people in Hindi at a wedding. Show each one in Devanagari and Roman letters with the English meaning, and keep every answer to 1 or 2 short sentences." },
    { title: "Learn polite Hindi phrases for Hindi greetings", text: "Give me 10 polite Hindi phrases for greeting people in Hindi with a friend. For each phrase, show the Devanagari and Roman spelling, the English meaning, and one real situation where I can use it. Keep the tone warm and respectful." },
  ],
  "tamil": [
    { title: "Learn introducing myself in Tamil the simple way", text: "Explain introducing myself in Tamil to me in very simple English, as if I am a complete beginner. Give me 7 easy examples I can use with [my family] at home, explain what each one means in plain words, and add one small memory trick so I never forget it. Keep the answer short and friendly." },
    { title: "Practise introducing myself in Tamil with a 7-day plan", text: "Make me a simple 7-day practice plan to learn introducing myself in Tamil step by step. Give me one small task for each day, using [my daily routine] as the setting, and add a quick 5-minute revision at the end of every day. Keep the tasks easy, fun and possible for a busy beginner." },
    { title: "Ask and answer about introducing myself in Tamil", text: "Write a short and simple question-and-answer practice set about introducing myself in Tamil for a beginner like me. Include 5 easy questions I might hear from [a friend], give a simple answer for each one, and add a tip on how to reply politely. Use plain words throughout." },
  ],
  "sanskrit": [
    { title: "Learn Sanskrit numbers 1 to 10 the simple way", text: "Explain Sanskrit numbers from 1 to 10 to me in very simple English, as if I am a complete beginner. Give me 7 easy examples I can use with [my family] at home, explain what each one means in plain words, and add one small memory trick so I never forget it. Keep the answer short and friendly." },
    { title: "Practise Sanskrit numbers 1 to 10 with a 7-day plan", text: "Make me a simple 7-day practice plan to learn Sanskrit numbers from 1 to 10 step by step. Give me one small task for each day, using [my daily routine] as the setting, and add a quick 5-minute revision at the end of every day. Keep the tasks easy, fun and possible for a busy beginner." },
    { title: "Ask and answer about Sanskrit numbers 1 to 10", text: "Write a short and simple question-and-answer practice set about Sanskrit numbers from 1 to 10 for a beginner like me. Include 5 easy questions I might hear from [a friend], give a simple answer for each one, and add a tip on how to reply politely. Use plain words throughout." },
  ],
  "sign-language": [
    { title: "Practise my mother and father with a friend", text: "Plan a fun 30-minute practice session for two beginners learning to sign talking about parents in Indian Sign Language [ISL] together. Include a warm-up game, a turn-taking exercise, a mini quiz and a simple way to check each other's hand shapes." },
    { title: "A story using praying", text: "Write a short, warm story in simple English that uses signs for talking about prayer in Indian Sign Language again and again. After the story, list each sign used with a one-line description, so [a beginner] can retell the story using signs." },
    { title: "Build vocabulary around morning and evening", text: "Build a starter vocabulary list of 15 signs connected to talking about the time of day in Indian Sign Language. For each sign, give a one-line description of the hand movement and one short example sentence where I would use it in [my daily life]." },
  ],
  "maths": [
    { title: "Explain pie charts without formulas", text: "Explain pie charts to me without using any formula first, using only pictures in words and everyday examples like [cutting a chapati] or [sharing a pizza]. Once the idea is clear, introduce the formula gently and show one easy example." },
    { title: "A 7-day plan to learn recurring deposits", text: "Make a 7-day plan to learn recurring deposits from scratch, studying only 30 minutes a day. Give one small goal per day, a short practice task, a quick self-test, and a simple final test on day seven to check what I have learned. Track it in [my notebook]." },
    { title: "Estimate with compound interest in daily life", text: "Teach me how to estimate quickly using compound interest in [my daily life] in India, like guessing the total at the vegetable market or the time for a bus trip. Give 5 estimation tricks, a worked example for each, and tell me when an estimate is good enough." },
  ],
  "geography": [
    { title: "Draw a labelled map of the Himalayas", text: "Describe how to draw a simple labelled map of the Himalayas on paper for [my school project]. Tell me what to draw first, which places or features to label, and which colours to use. Keep the steps in order and easy for a beginner to follow." },
    { title: "Causes and effects of the Himalayas", text: "Explain the main causes and effects of the Himalayas in India in simple words. List 4 causes and 4 effects in short bullet points, give one real example from [my state], and end with one line on why it matters to ordinary people." },
    { title: "A 7-day plan to learn the Himalayas", text: "Make a simple 7-day study plan to learn the Himalayas well for [my exam]. Give me one small topic to study each day, one quick revision task, and one short quiz question for the day. Keep each day's work under 30 minutes." },
  ],
  "civics": [
    { title: "How Fundamental Rights in India works, step by step", text: "Explain step by step how Fundamental Rights in India works in India, in simple words. List each step in order, say who is involved at each step, and give one real example from [recent news]. Keep the steps short and easy for a beginner to follow. Not legal advice; general information only." },
    { title: "What a citizen can do about Fundamental Rights in India", text: "Explain what an ordinary citizen can do about Fundamental Rights in India in India, in simple words. List 4 or 5 practical steps, say which office in [my city] to approach first, and add one line on what to do if nobody responds. Keep it clear and practical. Not legal advice; general information only." },
    { title: "Why Fundamental Rights in India matters for ordinary people", text: "Explain why Fundamental Rights in India matters for ordinary people in India, in simple words. Give 4 clear reasons, one real example from [my state], and one line on what happens when it does not work well. Keep the language plain and easy to follow. Not legal advice; general information only." },
  ],
  "economics": [
    { title: "Story that teaches GDP and economic growth", text: "Tell me a short story set in [my town] that teaches GDP and economic growth through everyday life, using India's total output of goods and services in the plot. Make the characters ordinary people, show the idea through what they do, and end the story with a clear one-line lesson I can remember and retell." },
    { title: "Pros and cons of GDP and economic growth", text: "List the pros and cons of GDP and economic growth in plain English for a beginner, using India's total output of goods and services as the running example. Give four points on each side, explain each point in one sentence, and finish with a balanced view for [my situation] without telling me what to choose." },
    { title: "What if GDP and economic growth changes", text: "Explain what would happen if GDP and economic growth changed suddenly in India, using India's total output of goods and services to show the effect. Describe three short-term effects and three long-term effects in simple words, and tell me how an ordinary family in [my city] might feel each change first." },
  ],
  "typing": [
    { title: "Practice story for finger placement", text: "Write a short practice passage about finger placement that I can type to improve, using which finger presses each key on the keyboard as the theme. Keep the words simple, use everyday Indian scenes, and mark the tricky parts. Make the passage suit [my typing level] and take about three minutes to type." },
    { title: "Pros and cons of finger placement", text: "List the pros and cons of finger placement in plain English for a beginner, using which finger presses each key on the keyboard as the running example. Give four points on each side, explain each point in one sentence, and finish with a balanced view for [my situation] without telling me what to choose." },
    { title: "What if I struggle with finger placement", text: "Explain what to do if I keep struggling with finger placement, using which finger presses each key on the keyboard as the problem. Give three reasons beginners get stuck, three gentle fixes to try this week, and a simple way to tell if I am improving. Relate the advice to [my practice time] and my patience level." },
  ],
  "handwriting": [
    { title: "Practise writing on graph paper for my school exams", text: "Give me a morning routine for writing on graph paper for my school exams. Include a hand warm up, one focused exercise, and a short copying task, all finished in under 15 minutes." },
    { title: "Practise writing capital I neatly", text: "Give me a step by step lesson on writing capital I for a complete beginner. Start with posture and grip, then move to strokes and shapes, and end with a short copying exercise I can practise daily." },
    { title: "Write small letters neatly", text: "Show me how to combine small letters step by step with my daily diary. Give me a short writing prompt, a neatness checklist, and a way to review my diary pages each week." },
  ],
  "memory": [
    { title: "Remember biology diagrams and labels", text: "Help me remember biology diagrams using only a notebook and pen with flashcards. Tell me how to make the cards, how many to review each day, and when to shuffle in the hard ones again." },
    { title: "Remember things under pressure", text: "Teach me how to remember how to remember under pressure as a fun daily habit under exam pressure. Give me a calm breathing routine, a quick recall trick, and a simple plan for the first five minutes of the exam. This is general information only, not medical advice." },
    { title: "Remember my packing checklist", text: "Help me remember my packing checklist for my school exams with a journal. Give me a short daily writing prompt, tell me what to record, and show me how to review my journal every Sunday." },
  ],
  "debate": [
    { title: "Judges perspective on school uniforms should be compulsory", text: "Explain what judges look for in a school debate on school uniforms should be compulsory, and help me score well while arguing against the motion. Cover content, delivery, listening, and teamwork, with one practical tip for each area in simple words." },
    { title: "Argument structure on reservation in jobs should continue", text: "Show me how to structure my argument for against the motion on reservation in jobs should continue in a a family gathering debate. Give me a claim, a reason, one piece of evidence, and a link back to the main point for each of my 3 arguments, explained in simple words." },
    { title: "Argument structure on cleanliness drives work only when people change habits", text: "Show me how to structure my argument for against the motion on cleanliness drives work only when people change habits in a a community event debate. Give me a claim, a reason, one piece of evidence, and a link back to the main point for each of my 3 arguments, explained in simple words." },
  ],
  "quiz": [
    { title: "Rapid-fire quiz about famous Indian rivers: the Yamuna", text: "Create a rapid-fire quiz of 20 short questions on famous Indian rivers: the Yamuna for adults at a family gathering. Each question should have a one-word or short-phrase answer, listed right after the question, so it works well in a fast game round." },
    { title: "Daily quiz challenge about Indian languages", text: "Create a 7-day daily quiz challenge on Indian languages for friends at a weekend get-together. Give 5 questions per day with answers, make each day a little harder than the last, and add a small reward idea for finishing all 7 days." },
    { title: "Daily quiz challenge about famous Indian women", text: "Create a 7-day daily quiz challenge on famous Indian women for college students. Give 5 questions per day with answers, make each day a little harder than the last, and add a small reward idea for finishing all 7 days." },
  ],
  "calligraphy": [
    { title: "Make a banner for a school fair for a school project", text: "Help a school student make a banner for a school fair for a class project using uncial script. Suggest a layout that fits the topic, colours that look neat, and how to letter headings with a broad-edge nib pen. Add tips for finishing on time and presenting the project well." },
    { title: "Teach flourished script in a workshop for a signature style for my name", text: "Help me plan a 2-hour beginner workshop teaching flourished script through making a signature style for my name. Give a simple timetable, materials list, three hands-on activities with a chalk marker, and tips to help shy learners. End with a group photo idea and a take-home practice sheet." },
    { title: "Practise modern calligraphy strokes for a party invitation for a teenager", text: "Give me a stroke practice sheet for modern calligraphy so my a party invitation for a teenager looks smooth. List the eight basic strokes, how to do each with a brush pen, and a 10-minute daily drill. Explain how to check progress and when to move from strokes to full words." },
  ],
  "embroidery": [
    { title: "Add beads to a counted cross-stitch picture", text: "Teach me how to add simple beads to a counted cross-stitch picture stitched with feather stitch on organza fabric. Explain which beads and thread to use, how to attach them firmly, and where beads look best without spoiling the design. Give me three safe bead ideas to try first." },
    { title: "Turn a sea animal design into a gift", text: "Turn a sea animal design into a thoughtful handmade gift using stem stitch. Suggest a presentation idea, like a hoop frame or a gift pouch, and explain how to stitch it neatly on silk fabric. Add a short note idea and tips to keep the finished piece clean while gifting." },
    { title: "Turn a TV cover border into a gift", text: "Turn a TV cover border into a thoughtful handmade gift using chain stitch. Suggest a presentation idea, like a hoop frame or a gift pouch, and explain how to stitch it neatly on felt cloth. Add a short note idea and tips to keep the finished piece clean while gifting." },
  ],
  "knitting": [
    { title: "Adjust the size: baby blanket in slip stitch", text: "Show me how to make a baby blanket using slip stitch, with steps to resize the pattern for [small/medium/large] without ruining the shape. Tell me the needles or hook size, the yarn to buy in [colour], and each step in simple order. Add a tip for the trickiest part and how to check my work as I go along." },
    { title: "Teach a child: headband in granny squares", text: "I want a headband made with granny squares, planned as a fun first project to teach a child aged [age] with simple steps. Give me a simple plan with the materials I need for [size], the first three steps, and how long each stage should take. Keep the language easy for a first-time maker in India." },
    { title: "Travel project: leg warmers in cable knitting", text: "Help me plan a pair of leg warmers in cable knitting, planned as a small, portable project to knit while travelling by train. List the yarn, tools and measurements I need for [size], then walk me through the work step by step. End with one common mistake to avoid and how to fix it if it happens." },
  ],
  "pottery": [
    { title: "For the garden: flower pot in wood firing", text: "Show me how to make a flower pot using wood firing, made for the garden, with drainage and weather-proofing tips. Tell me the clay, tools and workspace I need for [size], and each step in simple order. Add a tip for the trickiest part and how to check my work as I go along." },
    { title: "Decorate the surface: bowl in oxide wash", text: "I want a bowl made with oxide wash, with surface decoration ideas like carving, stamping and painting. Give me a simple plan with the materials I need for [size], the first three steps, and how long each stage should take, including drying time. Keep the language easy for a first-time maker in India." },
    { title: "Tools and setup: spoon rest in coil building", text: "Help me plan a spoon rest in coil building, with a simple home setup list of tools, a work table and a water bucket. List the clay, tools and measurements I need, then walk me through the work step by step. Use [clay or yarn colour] of my choice." },
  ],
  "candle-making": [
    { title: "Soy wax jar candle — choose materials", text: "Help me choose the right materials for a soy wax candle poured into a glass jar for a small flat with little space. Compare the main options in simple words, tell me what to look for when buying, and suggest a starter shopping list that fits a small budget of [amount] without wasting money." },
    { title: "Beeswax pillar candle — choose materials", text: "Help me choose the right materials for a tall beeswax pillar candle with a natural honey scent for gifting to family. Compare the main options in simple words, tell me what to look for when buying, and suggest a starter shopping list that fits a small budget of [amount] without wasting money." },
    { title: "Scented container candle — choose materials", text: "Help me choose the right materials for a scented candle in a reusable tin container for my first craft fair. Compare the main options in simple words, tell me what to look for when buying, and suggest a starter shopping list that fits a small budget of [amount] without wasting money." },
  ],
  "soap-making": [
    { title: "Laundry soap bar — first try", text: "I am a complete beginner and want to make my first a sturdy laundry soap bar for hand washing clothes at home in a friend's housewarming. Explain the steps in simple order, list the tools and ingredients I need, and warn me about the common mistakes beginners make so my soap turns out gentle and safe to use." },
    { title: "Dish wash soap bar — first try", text: "I am a complete beginner and want to make my first a simple soap bar for washing dishes at home at home in a weekend hobby. Explain the steps in simple order, list the tools and ingredients I need, and warn me about the common mistakes beginners make so my soap turns out gentle and safe to use." },
    { title: "Travel soap bar — first try", text: "I am a complete beginner and want to make my first a small travel soap bar in a tin for trips at home in a small home business. Explain the steps in simple order, list the tools and ingredients I need, and warn me about the common mistakes beginners make so my soap turns out gentle and safe to use." },
  ],
  "origami": [
    { title: "Teach jumping frog in a classroom activity", text: "Plan a 30-minute classroom activity where I teach [a group of 10-year-olds] to fold a jumping paper frog. Give me a simple demo order, tips to keep every child on the same step, a backup plan if some finish early, and a fun way to display all the finished pieces." },
    { title: "Fold jumping frog for a festival decoration", text: "Show me how to fold a jumping paper frog as a decoration for [Diwali] at home. Suggest festive colours, how many pieces I need for a doorway display, and safe ways to hang or stick them without damaging the walls or the paper." },
    { title: "Fold jumping frog with recycled paper", text: "Help me fold a jumping paper frog using recycled paper from old newspapers and magazines at home. Tell me which pages work best, how to handle print and thin paper, and how to make the finished piece look clean and tidy instead of messy." },
  ],
  "mehndi": [
    { title: "Fix a smudge in bridal mehndi", text: "Show me how to fix a smudge while applying a full bridal mehndi design without ruining the whole design. Tell me what to do in the first few seconds, what to use to clean it gently, and how to redraw the line so the repair blends in neatly." },
    { title: "Plan bridal mehndi for a group of friends", text: "Plan a mehndi session where I apply a full bridal mehndi design for [four friends] before a festival. Give me a simple order to work in, how long each hand takes, what to prepare in advance, and a fun playlist or snack idea to keep the evening relaxed." },
    { title: "Draw bridal mehndi on paper first", text: "Help me sketch a full bridal mehndi design on paper before I try it on skin. Give me a simple grid or outline to practise on, show me how to break the design into small shapes, and tell me how many paper trials I should do before the real one." },
  ],
  "rangoli": [
    { title: "Simple elephant rangoli for office celebration", text: "Plan an elephant rangoli for office celebration that fits a small one-foot [space] at the temple entrance. I only have stencils and about an hour. Give me a simple layout, a rainbow shades colour scheme, and easy steps an advanced artist can follow, with a quick way to fix smudges." },
    { title: "Swan rangoli for a intermediate learner", text: "I want a swan rangoli for anniversary. The [space] is the office lobby and I have rangoli paste to work with. Show me how to plan the layout, choose an earthy tones palette, and finish it in under an hour. Include simple fixes if a line goes wrong and tips for an intermediate learner." },
    { title: "Easy petal mandala rangoli with chalk powder", text: "Teach me to draw a petal mandala rangoli for Diwali as a child. I will place it at the temple entrance and use chalk powder. Explain the outline first, then how to fill the colours in a maroon and cream plan, and how to make it look even and clean without spending all [morning] on it." },
  ],
  "flower-arrangement": [
    { title: "Bridal bouquet at the window sill", text: "Design a bridal bouquet for Christmas with rose [flowers] at the window sill. Use a rainbow mix palette and stay within under 200 rupees. Walk me through the build in simple steps an office worker can follow, and suggest a finishing touch like leaves, ribbon or a candle beside it." },
    { title: "Vase arrangement with champak flowers", text: "I want to arrange a vase arrangement for housewarming with champak as the main flower. The spot is the living room and my budget is under 500 rupees. Show me how to pick fresh stems, build the shape, and finish it in a rainbow mix palette. Keep the steps simple for a [event] helper." },
    { title: "Quick stage backdrop for anniversary", text: "Design a stage backdrop for anniversary with lily [flowers] at the pooja room. Use a warm yellows and oranges palette and stay within a small budget. Walk me through the build in simple steps a grandmother can follow, and suggest a finishing touch like leaves, ribbon or a candle beside it." },
  ],
  "guitar": [
    { title: "Understand Travis picking in simple words", text: "Explain Travis picking in simple words for a complete beginner. Use one everyday example from Indian life, avoid heavy music terms, and finish with three easy things I can try today on [my guitar] in about [15 minutes]." },
    { title: "Understand arpeggios in simple words", text: "Explain arpeggios in simple words for a complete beginner. Use one everyday example from Indian life, avoid heavy music terms, and finish with three easy things I can try today on [my guitar] in about [15 minutes]." },
    { title: "Understand fingerpicking patterns in simple words", text: "Explain fingerpicking patterns in simple words for a complete beginner. Use one everyday example from Indian life, avoid heavy music terms, and finish with three easy things I can try today on [my guitar] in about [15 minutes]." },
  ],
  "piano": [
    { title: "Understand playing with feeling in simple words", text: "Explain playing with feeling in simple words for a complete beginner. Use one everyday example from Indian life, avoid heavy music terms, and finish with three easy things I can try today on [my piano] in about [15 minutes]." },
    { title: "Understand keeping a steady tempo in simple words", text: "Explain keeping a steady tempo in simple words for a complete beginner. Use one everyday example from Indian life, avoid heavy music terms, and finish with three easy things I can try today on [my piano] in about [15 minutes]." },
    { title: "Understand playing in rhythm in simple words", text: "Explain playing in rhythm in simple words for a complete beginner. Use one everyday example from Indian life, avoid heavy music terms, and finish with three easy things I can try today on [my piano] in about [15 minutes]." },
  ],
  "tabla": [
    { title: "Perform counting beats in a cycle at a small gathering", text: "Help a school music teacher prepare to play counting beats in a cycle at a small family gathering. Give a simple preparation checklist, a short piece to practise, and tips to stay calm on the day. Include what to do if they forget a part, and how to enjoy [the occasion] with everyone." },
    { title: "Choose the right gear for the dadra theka", text: "Help a child aged eight choose the right equipment for the dadra theka on a small budget in India. Explain what to look for, what to avoid, and where to check prices, using [city or online shop] as an example. Add three simple care tips to make it last longer." },
    { title: "Perform the teental theka at a small gathering", text: "Help a child aged eight prepare to play the teental theka at a small family gathering. Give a simple preparation checklist, a short piece to practise, and tips to stay calm on the day. Include what to do if they forget a part, and how to enjoy [the occasion] with everyone." },
  ],
  "blogging": [
    { title: "Ask readers about tracking blog traffic", text: "Give a homemaker ten friendly questions to ask their readers about tracking blog traffic. Cover what readers enjoy, what confuses them, and what they want next. Add tips to use the answers for new post ideas, and thank readers warmly for replying to [their post]." },
    { title: "Choose tools for speeding up a slow blog", text: "Help a travel lover choose free and simple tools for speeding up a slow blog as a beginner. Compare two or three popular options in plain words, explain what each one is good at, and suggest one to start with. Add a note to avoid paying for anything until [their blog] has ten posts." },
    { title: "A 30-day plan for writing in simple English", text: "Make a simple 30-day plan for a travel lover to start writing in simple English from scratch. Break the month into four weekly steps, with one small goal each week and a short daily task. Include one rest day each week and a fun review at the end using [their first month's posts]." },
  ],
  "storytelling": [
    { title: "Family story of playful puppy in desert town in Rajasthan", text: "Tell a warm family story set in a desert town in Rajasthan about a playful puppy and [my grandmother], who has to cross a flooded river. Show love, respect and one lesson about courage. Use simple words, everyday details and a soft ending that makes the family smile." },
    { title: "Retold classic with shy young elephant in railway station at dawn", text: "Help me retell a classic Indian tale for [my children] with a shy young elephant as the hero in a railway station at dawn. Keep the old heart of the story, use fresh simple words, and end with a clear lesson about kindness that children can remember." },
    { title: "Curious story of kind village doctor in village in Tamil Nadu", text: "Write a curious story for [my 9-year-old] where a kind village doctor in a small village in Tamil Nadu helps a friend who is scared and learns something new about nature. Explain the idea in simple words, add wonder and end with a lesson about friendship." },
  ],
};

// Buyer reviews. The "What buyers say" section stays hidden until at least
// one review is added here.
// TODO (Shenick): add your first buyer review to show the section.
const PACK_REVIEWS: { name: string; text: string }[] = [];

export default function PackBuyPanel({
  label,
  slug,
  previewTitles,
}: {
  label: string;
  slug: string;
  previewTitles: string[];
}) {
  const [copied, setCopied] = useState(false);

  async function copyUpi() {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the ID is shown as plain text to copy by hand.
    }
  }

  const waText = encodeURIComponent(
    `Hi Shenick, I paid ₹999 for the ${label} prompt pack (1,000 prompts). My payment reference (UTR): [paste it here]. I am attaching the payment screenshot.`
  );

  return (
    <section className="card featured" style={{ marginTop: 28 }}>
      <h2 style={{ marginTop: 0 }}>Get all 1,000 {label} prompts — ₹999</h2>
      <p>
        The 25 prompts above are free. The full pack has 1,000 {label.toLowerCase()} prompts —
        every one written for beginners, ready to copy into any AI tool.
      </p>
      {previewTitles.length > 0 && (
        <div>
          <p className="muted" style={{ fontSize: 14, marginBottom: 6 }}>
            A peek inside the pack (locked — full text comes with the pack):
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 12px" }}>
            {previewTitles.map((t) => (
              <li key={t} className="muted" style={{ padding: "4px 0" }}>
                🔒 {t}
              </li>
            ))}
            <li className="muted" style={{ padding: "4px 0" }}>🔒 …and 995 more</li>
          </ul>
        </div>
      )}
      <h3 style={{ marginBottom: 6 }}>Free preview</h3>
      <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>
        Three full prompts from this pack — try them free before you buy.
      </p>
      {(PREVIEW_SAMPLES[slug] ?? []).map((s) => (
        <article key={s.title} className="card">
          <h3>{s.title}</h3>
          <p className="prompt">{s.text}</p>
        </article>
      ))}
      <div className="box">
        <h3 style={{ marginTop: 0 }}>What you get</h3>
        <ul style={{ marginBottom: 0 }}>
          <li>1,000 prompts — one-time payment, no subscription.</li>
          <li>Format: PDF — one file with all the prompts.</li>
          <li>Delivery: on WhatsApp within 1 hour after payment is checked.</li>
          <li>Works in ChatGPT, Claude, Gemini and other AI tools.</li>
          <li>The 25 free prompts are included in the pack file too — 1,025 prompts in total.</li>
        </ul>
      </div>
      <h3 style={{ marginBottom: 6 }}>How to buy</h3>
      <ol style={{ marginTop: 0 }}>
        <li>
          <b>Pay ₹999 via UPI</b> — tap the button below (opens your UPI app), scan the QR code,
          or copy the UPI ID <code>{UPI_ID}</code>{" "}
          <button type="button" className="chip" onClick={copyUpi}>
            {copied ? "Copied ✓" : "Copy UPI ID"}
          </button>
        </li>
        <li>
          <b>Send your payment screenshot on WhatsApp</b> — tap the WhatsApp button and attach
          the screenshot of your payment there.
        </li>
        <li>
          <b>Shenick shares the full pack file with you on WhatsApp</b> (1,000 paid
          prompts + the 25 free prompts) after checking your payment.
        </li>
      </ol>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <a className="btn" href={UPI_LINK}>
          Pay ₹999 via UPI
        </a>
        <a
          className="btn ghost"
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          I&apos;ve paid — send screenshot on WhatsApp
        </a>
      </p>
      <p style={{ margin: "4px 0 0" }}>
        <img
          src="/upi-qr-999.svg"
          alt="QR code to pay ₹999 via UPI for the prompt pack"
          width={180}
          height={180}
        />
      </p>
      <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>
        Pay only ₹999 for this pack. One-time payment, no subscription. Refunds: see our{" "}
        <Link href="/refund-policy">Refund policy</Link>.
      </p>
      <section className="faq" aria-label="Common questions">
        <h2>Common questions</h2>
        <details>
          <summary>How do I pay?</summary>
          <p>Pay ₹999 with UPI — tap “Pay ₹999 via UPI” above, scan the QR code, or copy the UPI ID into your UPI app. We don’t take card payments on this site.</p>
        </details>
        <details>
          <summary>When do I get it?</summary>
          <p>After we check your payment, Shenick shares the pack file with you on WhatsApp — within 1 hour.</p>
        </details>
        <details>
          <summary>What format?</summary>
          <p>PDF. You get one PDF file with all the prompts — the 1,000 paid prompts plus the 25 free prompts.</p>
        </details>
        <details>
          <summary>Can I get a refund?</summary>
          <p>No. All sales are final — prompt packs are digital files. If you paid and did not get your pack within 1 hour, message us on WhatsApp and we will send it. See our <Link href="/refund-policy">Refund policy</Link>.</p>
        </details>
        <details>
          <summary>Can I use these for my business?</summary>
          <p>Yes. You can use the prompts for your own personal and business work. You can’t resell the pack, share the pack file, or publish the prompts as your own. See the <Link href="/terms">Terms</Link> for the full licence.</p>
        </details>
      </section>
      {PACK_REVIEWS.length > 0 && (
        <section aria-label="What buyers say">
          <h2>What buyers say</h2>
          {PACK_REVIEWS.map((r) => (
            <blockquote key={r.name}>
              <p>{r.text}</p>
              <p className="muted">— {r.name}</p>
            </blockquote>
          ))}
        </section>
      )}
    </section>
  );
}
