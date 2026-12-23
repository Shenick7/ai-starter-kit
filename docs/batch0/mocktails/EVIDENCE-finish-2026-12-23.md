# Mocktails — finish evidence, 23 Dec 2026

Offline only. No swap, unhide, merge, delete, push or post. Parent handles all of those.

## What was wrong (clusters found in full 1,025-row scan)

- Rows 319-1025 (707 rows) are combinatorial: `<technique-task prefix>: <ingredient pair> <format> for <occasion>`. 215 distinct prefixes, worst repeated 10x (Late Night Wind Down, Foam Texture Life), several 7x (Large Pot Batch Kit, Jain Menu Section, Jain Guest Adaptation, Iced But Not Numbing, Fruit Ripeness Adaptation, Elegant Dinner Presentation, Creamy Without Heaviness). Same technique task repeated across drinks = same-intent candidate class behind Claude's 105 (Issue #130, first pass).
- Rows 165-192: 28 Jain versions of drinks already present in rows 1-164 (same base+flavour, adaptation only).
- Rows 141-164: frozen format-changes of earlier drinks (blue pea, strawberry-mint, hibiscus, cucumber-mint, lychee-rose, pomegranate-mint, tamarind-date, bel, aam panna, mint-lime).
- Body template stock sentences in kept combinatorial rows (e.g. closing format lines repeated 57-88x before, `Base:` in all 707 combinatorial bodies).
- Supplied pairs.json: body Jaccard >=0.50: 4 pairs (999/1009, 725/749, 718/1022, 682/692); >=0.45: 10; >=0.40: 57; title >=0.50: 98 pairs.

## Rewrite rule applied (152 rows changed)

1. Combinatorial block: keep the first 3 occurrences of every technique-task prefix, rewrite every 4th-and-later occurrence (114 rows). No prefix now appears more than 3 times in rows 319-1025.
2. Jain block: keep 8 (165, 166, 168, 171, 177, 182, 185, 191), rewrite the other 20.
3. Frozen format-repeats: rewrite 149, 150, 153, 154, 157, 158, 159, 160, 161, 164 (10 rows).
4. Forced pair fixes: 692 (body pair 682/692, both otherwise kept) plus one side of every uncovered body pair >=0.44 (499, 587, 644, 688, 747, 761, 963) (8 rows).
Total 152. Each rewritten row got a genuinely distinct intent: regional alcohol-free drinks (Peruvian, Korean, Persian, Levantine, Kerala, Bengali, Assamese etc.), shrubs/acid/carbonation/ice/texture science, ingredient science (bromelain, actinidin, limonin, geosmin, anthocyanin), allergen/caffeine/sugar labelling, Jain/fasting/children/elder/pregnancy/diabetic inclusion wording, batching/costing/menu engineering, seasonal fruit ripeness and preservation. Alcohol-free throughout; fermented drinks explicitly unfermented or avoided; no spirit-mimic naming for children; allergen/caffeine flags where nuts, milk, sesame, gluten, coconut, tea/coffee/matcha/cacao appear.
Header converted to all-free (100% free, CC BY 4.0); Free/Paid split removed; single `## Prompts (1-1025)`; numbers and order unchanged.

## Gates (run on finished file)

Method: lowercase alphanumeric token sets, stopwords retained, pairwise Jaccard over all 525,300 pairs.
- Entries: 1,025; IDs exactly 1-1025 in order.
- Unique titles: 1,025/1,025. Unique bodies: 1,025/1,025.
- Empty/truncated: none; body length 32-60 words; every body ends with terminal punctuation.
- Body Jaccard: max 0.4348 (rows 647/914); pairs >=0.50: 0 (was 4); >=0.45: 0 (was 10); >=0.40: 26 (was 57).
- Title+body Jaccard: max 0.4571 (647/914); pairs >=0.50: 0; >=0.45: 1; >=0.40: 22.
- Title-only Jaccard >=0.50: 66 pairs (was 98); max 0.75 (119/185, kept Jain fennel).
- Rewritten rows' nearest-neighbour body Jaccard: max 0.3585 (row 986 vs 157, both rewritten); all 152 rewritten rows are well below 0.40 against every other row.
- Technique-prefix cap: max 3 occurrences in rows 319-1025 (was 10). Jain-titled rows: 15 (was 28 in the Jain block alone, plus prefixes).
- Headings: only `## Prompts (1-1025)`; the sole 'paid' mention is the header stating there is no free/paid split.

## Residual clusters (honest)

- Kept combinatorial rows (585 still carry `Base:` bodies; 98 still use 'tackle') retain template stock sentences: top repeated closing lines still appear 57-74x. Their ingredient pairs and tasks differ, and body Jaccard now caps at 0.4348, but a strict semantic reviewer may still flag template feel in rows 319-468, where first occurrences were kept and therefore few rewrites landed.
- Title-only similarity remains: 66 pairs >=0.50, mostly shared prefix+format+occasion wording among kept rows and kept Jain/coconut variants in rows 1-192.
- Each technique prefix still appears up to 3 times across different drinks by design (keep-3 rule); format families (cooler/sharbat, soda/fizz/sparkler, shake/smoothie, lassi/chaas, iced tea/cold brew, gola/granita/slush, falooda/sabja/chia) remain large.
- Body pairs >=0.40: 26 remain, all among kept template rows (top: 647/914, 981/1011, 889/929). None >=0.45.
Further reduction would mean rewriting kept first-occurrences too, beyond the ~105-candidate scope.

## Rewritten rows (152): row — old title -> new intent

- 149. Blue Pea and Lemon Granita -> **Peruvian Chicha Morada, Unfermented**
- 150. Strawberry and Mint Frozen Cooler -> **Karnataka Majjige with Curry Leaf Crush**
- 153. Hibiscus Berry Slush -> **Coconut Milk Emulsion, No Splitting**
- 154. Cucumber and Mint Ice Cooler -> **Stall Queue Throughput in Ten Minutes**
- 157. Lychee and Rose Slush -> **Nannari Root Decoction Strength**
- 158. Pomegranate and Mint Granita -> **Hyderabadi Doodh Soda with Rose**
- 159. Tamarind and Date Slush -> **Nata de Coco Handling and Sweetness**
- 160. Bel Sherbet Slush -> **Diabetic Guest Choices Without Medical Claims**
- 161. Aam Panna Ice Cubes in Soda -> **Saffron Economy: Blooming Few Strands**
- 164. Mint and Lime Ice Gola -> **Andhra Majjiga with Asafoetida Tempering**
- 167. Jain Sol Kadhi Style Cooler -> **Sorbet Drink Brix and Softness**
- 169. Jain Neer Mor -> **Fasting-Day Drinks Without Assumptions**
- 170. Jain Cucumber Cooler -> **Amla Season Preservation as Juice Cubes**
- 172. Jain Kokum Sharbat -> **Bangladeshi Borhani Spiced Yoghurt Drink**
- 173. Jain Mint Lemonade -> **Ice Dilution Curve for a 20-Minute Drink**
- 174. Jain Watermelon Cooler -> **Allergen Matrix for a Drink Counter**
- 175. Jain Pineapple Mint Cooler -> **Chikoo Ripeness and Gritty Texture**
- 176. Jain Orange and Mint Soda -> **Russian Mors Berry Drink**
- 178. Jain Bel Sherbet -> **Tartaric Note in Grape Soda**
- 179. Jain Jamun Cooler -> **Kokum Extract Strength Between Brands**
- 180. Jain Amla Cooler -> **Muskmelon Ripeness for Shakes Without Sugar**
- 181. Jain Tender Coconut Cooler -> **Chilean Mote con Huesillo**
- 183. Jain Mango Mint Cooler -> **Citrus Oleo Saccharum from Orange Peel**
- 184. Jain Hibiscus Cooler -> **Cold Brew Coffee Extraction Ratios**
- 186. Jain Coriander Seed Sharbat -> **Phalsa Season Two-Week Menu Plan**
- 187. Jain Buttermilk with Cumin -> **Egyptian Karkade Hibiscus, Served Cold**
- 188. Jain Coconut Water and Lime Cooler -> **Strawberry Shrub with Apple Cider Vinegar**
- 189. Jain Phalsa Sharbat -> **Cucumber Bitterness from the Ends**
- 190. Jain Tamarind Date Cooler -> **Fig Season Milk Drink, Fresh Versus Dried**
- 192. Jain Muskmelon Cooler -> **Indonesian Es Cincau Grass Jelly Drink**
- 499. Price Per Glass Costing: Chicory Root Tea Marigold Sharbat for Cafe Rush -> **Indonesian Wedang Jahe Ginger Drink**
- 547. Jain Menu Section: Nettle Leaf Tea Rose Petals Sharbat for Market Tasting -> **Salt Suppressing Bitterness in Grapefruit Soda**
- 550. Late Night Wind Down: Orange with Dill Cooler for Family Lunch -> **Waste Audit: Peels, Pulp and Ice Melt**
- 559. Jain Guest Adaptation: Long Pepper Rambutan Cooler for Elders Birthday -> **Thai Nam Bai Toei Pandan Drink**
- 568. Foam Texture Life: Soursop with Almond Gum Refresher for Book Club -> **Nepali Sarbat with Timur Pepper**
- 575. Large Pot Batch Kit: Tamarind with Dry Ginger Cooler for Street Stall -> **Mint Extraction at Three Temperatures**
- 587. Allergen Menu Footnotes: Yuzu with Marigold Refresher for Wedding Welcome -> **Naming Drinks Without Spirit Mimicry**
- 591. Takeaway Menu Listing: Almond Poppy Seeds Milk Cooler for Sports Day -> **Mexican Horchata de Arroz with Cinnamon**
- 618. Pulp Level Choice: Date Cardamom Shake for Dinner Party -> **Chettinad Panakam with Sukku and Jaggery**
- 620. Large Pot Batch Kit: Rose Water Dragon Fruit Cream Blend for Sangeet Night -> **Curd Splitting When Fruit Is Acidic**
- 623. Allergen Menu Footnotes: Pandan Feijoa Cream Blend for Street Stall -> **Batch Scaling When Spice Does Not Scale**
- 644. Takeaway Cup Presentation: Melon Seed Pistachio Dust Shake for Street Stall -> **Fennel Seed Cold Infusion Overnight**
- 652. Fruit Ripeness Adaptation: Pandan Tea Jaggery Cream Blend for Cooking Class -> **Bengali Lebu Sharbat with Gondhoraj Lime**
- 655. Foam Texture Life: Peanut with Garam Masala Cream Blend for Market Tasting -> **Chia Gel Ratios for Drinkable Texture**
- 673. Home Party Budget: Sesame Seeds Raw Banana Smoothie for Cooking Class -> **Sports-Day Electrolyte Drink, Homemade**
- 681. Late Night Wind Down: Turmeric Salak Shake for Wedding Welcome -> **Rose Petal Versus Rose Water Dosing**
- 688. Pregnancy Guest Caution: Almond Slivers Sunflower Seed Shake for Wedding Welcome -> **Kashmiri Kahwa Served Iced**
- 692. Overpowering Herb Fix: Tamarillo Kewda Water Milk Cooler for Market Tasting -> **Aquafaba Foam on a Sour Cooler**
- 698. Jain Menu Section: Water Chestnut with Sesame Seeds Milk Cooler for Cooking Class -> **Children's Portions and Dilution Standards**
- 707. Silky Strained Texture: Sorrel Black Grape Lassi for Office Farewell -> **Tamarind Block Versus Paste in Batching**
- 722. Foam Texture Life: Curry Leaf Lime Juice Curd Cooler for School Fete -> **Kerala Kulukki Sarbath, Shaken Lemon**
- 723. Festive Table Presentation: Fennel Bulb Dill Curd Cooler for Dinner Party -> **Clear Ice by Directional Freezing, Tested**
- 729. Creamy Without Heaviness: Kokum Extract Guava Lassi for Book Club -> **Caffeine Labelling That Guests Actually Read**
- 730. Fruit Ripeness Adaptation: Jackfruit Sesame Seeds Lassi for Office Farewell -> **Custard Apple Seed Safety in Shakes**
- 745. Ice Crusher Alternatives: Papaya with Green Chilli Curd Cooler for Terrace Gathering -> **Ukrainian Uzvar Dried Fruit Compote**
- 747. Iced But Not Numbing: Peach with Pink Salt Curd Cooler for Sports Day -> **Carbonation Levels for Delicate Floral Drinks**
- 749. Large Pot Batch Kit: Pineapple with Thyme Curd Cooler for Sangeet Night -> **Jaggery Sediment Straining for Clear Sharbat**
- 758. Clear Versus Cloudy: Spinach Coriander Leaf Curd Cooler for Monsoon Balcony -> **Guava Ripeness Stages for Different Drinks**
- 761. Spice Free Mild Version: Dill Sweet Lime Lassi for Cafe Rush -> **Spanish Horchata de Chufa**
- 762. Foam Texture Life: Sweet Potato with Ajwain Curd Cooler for Book Club -> **Lemon Oleo for a Whole Lemonade Batch**
- 764. Creamy Without Heaviness: Tender Coconut Celery Salt Curd Cooler for Christmas Lunch -> **Hibiscus Tannin and Mouth Dryness**
- 771. Jain Menu Section: Assam Tea with Lemon Peel Cold Brew for Market Tasting -> **Tender Coconut Jelly Drink with Rose**
- 778. Late Night Wind Down: Betel Leaf Strawberry Pieces Cold Brew for Family Lunch -> **Sudanese Aradeeb Tamarind Drink**
- 780. Iced But Not Numbing: Buchu Tea Lime Peel Cold Brew for Train Picnic -> **Pineapple Shrub from Peel and Core**
- 781. Dispenser Tap Service: Burdock Root Tea with Lavender Infusion Cooler for Farmhouse Brunch -> **Citrus Limonin Bitterness After Juicing**
- 784. Ice Cost Planning: Cucumber Ribbons Calendula Tea Cold Brew for Market Tasting -> **Mulberry Harvest Drink Without Staining Everything**
- 789. Large Pot Batch Kit: Coriander Seed with Apple Slices Iced Tea -> **Persian Sekanjabin Mint Vinegar Sharbat**
- 791. Elders Friendly Serve: Cinnamon Corn Silk Tea Cold Brew for Cafe Rush -> **Malaysian Teh Tarik, Pulled and Frothy**
- 794. Foam Texture Life: Cumin Seed Tea with Orange Segments Infusion Cooler -> **Sweetness Perception at Serving Temperature**
- 795. Takeaway Menu Listing: Curry Leaf with Rose Petals Infusion Cooler for Cafe Rush -> **Seasonal Fruit Calendar for Tamil Nadu Markets**
- 797. Home Party Budget: Pear Slices Dandelion Root Infusion Cooler for Market Tasting -> **Vietnamese Nuoc Sam Herbal Cooler**
- 799. Jain Guest Adaptation: Lime Peel Darjeeling Tea Cold Brew for Elders Birthday -> **Bhutanese Suja-Style Butter Tea, Light Version**
- 801. Late Night Wind Down: Mint Elderflower Iced Tea for Elders Birthday -> **Ginger Heat: Fresh, Dried and Cooked**
- 825. Allergen Menu Footnotes: Linden Orange Segments Iced Tea for Wedding Welcome -> **Inclusive Menu Language for Non-Drinkers**
- 826. Elegant Dinner Presentation: Liquorice Root Tea with Strawberry Pieces Cold Brew -> **Korean Sikhye Sweet Rice Drink**
- 831. Pairing With Salad Lunch: Mugicha Barley Galangal Iced Tea for Farmhouse Brunch -> **Malabar Avil Milk with Banana and Peanuts**
- 835. Takeaway Menu Listing: Bay Leaf Nilgiri Iced Tea for Sports Day -> **Pineapple Bromelain and Dairy Timing**
- 838. Jain Guest Adaptation: Coriander Seed Oolong Tea Cold Brew for Society Meet -> **Dispenser Dilution Over a Long Evening**
- 840. Elegant Dinner Presentation: Pandan Tea Rose Petals Infusion Cooler for Train Picnic -> **Coriander Seed Sharbat, Roasted or Raw**
- 842. Iced But Not Numbing: Raspberry Leaf Tea with Orange Blossom Water Cold Brew -> **Assamese Thekera Tenga Cooler**
- 844. Herb Swap Guide: Rooibos Hibiscus Iced Tea for Monsoon Balcony -> **Sabja Hydration Without Clumps**
- 845. Price Per Glass Costing: Rose Petal Tea Cucumber Ribbons Infusion Cooler -> **Heatwave Holding Times for Fresh Juice**
- 848. Nut Free Safe Serve: Sencha with Makrut Lime Leaf Cold Brew -> **Kewda Water Drop Dosing for Large Batches**
- 850. Fruit Ripeness Adaptation: Clove Silver Needle Infusion Cooler for Office Farewell -> **Maharashtrian Taak with Roasted Jeera**
- 860. Garnish Batch Prep: Rosemary Acai Ice Gola for Book Club -> **Agar Pearls for a Jelly Drink**
- 863. Home Party Budget: Asian Pear with Sage Slush for Cooking Class -> **Elder-Friendly Texture and Temperature**
- 870. Festive Table Presentation: Cantaloupe Cinnamon Granita for Dinner Party -> **Dry Ginger Versus Fresh in Panakam**
- 871. Herb Swap Guide: Carrot Raw Mango Powder Ice Gola for Kids Party -> **Kerala Sambaram Spiced Buttermilk**
- 874. Office Break Service: Cherry with Star Anise Granita for Office Farewell -> **Crushed Ice Without a Machine**
- 880. Allergen Menu Footnotes: Fennel Seed Tea Pear Slices Granita for Street Stall -> **Sugar Grams per Glass, Honest Menu**
- 885. Pairing With Cheese Board: Guava with Pink Salt Granita for Wedding Welcome -> **Jackfruit Bulb Drink, Ripe and Fragrant**
- 892. Festive Table Presentation: Apple Slices Lemon Balm Tea Slush for Cooking Class -> **Greek Soumada Almond Drink**
- 893. Toast Moment Drink: Lemon Verbena Tea Cucumber Ribbons Sorbet Drink for Breakfast Buffet -> **Soda Syphon Charging and Safety Routine**
- 896. Nut Free Safe Serve: Longan with Raw Mango Powder Sorbet Drink -> **Date Paste Sweetening Without Grittiness**
- 898. Clear Versus Cloudy: Loquat with Vanilla Bean Granita for Monsoon Balcony -> **Papaya Ripeness and Milky Latex Safety**
- 899. Pulp Level Choice: Lychee Cocoa Sorbet Drink for Cooking Class -> **Italian Chinotto-Style Bitter Citrus Soda**
- 908. Ice Shape Presentation: Orange Tarragon Granita for Market Tasting -> **Malic Acid for Green Apple Sharpness**
- 909. Scale To Twelve Glasses: Fennel Seed Papaya Granita for Society Meet -> **Tamarind Pulp Extraction, Seed-Free**
- 912. Elders Friendly Serve: Coffee Phalsa Sorbet Drink for Beach Weekend -> **Sugarcane Juice Hygiene at a Street Stall**
- 913. Clear Versus Cloudy: Shiso Phalsa Slush for Kids Party -> **West African Jus de Gingembre**
- 915. Silky Strained Texture: Pitanga with Coffee Ice Gola for Office Farewell -> **Plum and Black Pepper Shrub**
- 922. Foam Texture Life: Red Grape with Sage Sorbet Drink for School Fete -> **Tea Cream-Down Cloudiness Explained**
- 923. Late Night Wind Down: Redcurrant with Mint Ice Gola for Family Lunch -> **Ber Jujube Drink from Dried Fruit**
- 934. Fruit Ripeness Adaptation: Sweet Lime with Hibiscus Ice Gola for Family Lunch -> **Persian Khakshir Seed Sharbat**
- 941. Colour Contrast Serve: Thyme Apricot Spiced Warmer for Breakfast Buffet -> **Singapore Bandung Dinosaur Variation**
- 946. Low Sugar Diabetic Friendly: Breadfruit with Mustard Tempering Spiced Warmer for Breakfast Buffet -> **Anthocyanin Colour Change with Acid**
- 947. Menu Line Writing: Butternut Squash Mustard Tempering Spiced Warmer for Wedding Welcome -> **Palmyra Fruit Nungu Cooler**
- 949. Pairing With Jain Thali: Cashew Poppy Seeds Hot Infusion for Family Lunch -> **Malaysian Air Bandung Rose Milk**
- 952. Elders Friendly Serve: Date Elderflower Warm Drink for Cafe Rush -> **Tibetan Po Cha Churning Method**
- 954. Silky Strained Texture: Coconut Sugar Hazelnut Hot Infusion for Wedding Welcome -> **Chilli Heat Dilution for a Crowd**
- 958. Late Night Wind Down: Grapefruit Peel Matcha Spiced Warmer for Elders Birthday -> **Photographing Drinks Without Fake Ingredients**
- 959. Welcome Drink Service: Sesame Seeds Melon Seed Spiced Warmer for Society Meet -> **Korean Sujeonggwa Cinnamon Punch**
- 960. Hero Ingredient Swap: Turmeric Oat Spiced Warmer for Society Meet -> **Mangalore Tender Coconut and Jaggery Drink**
- 962. Pairing With Dessert Course: Pistachio with Nutmeg Hot Infusion for Farmhouse Brunch -> **Kiwi Actinidin in Yoghurt Drinks**
- 963. Low Acid Gentle Version: Plum Pistachio Dust Hot Infusion for Beach Weekend -> **Costing a Glass with Ice and Garnish Included**
- 969. Foam Texture Life: Makrut Lime Leaf Rhubarb Hot Infusion for Book Club -> **Cumin Water Jeera Pani, Hot or Cold**
- 970. Creamy Without Heaviness: Saffron Rice Hot Infusion for Christmas Lunch -> **Odia Pana with Chhena and Banana**
- 971. Iced But Not Numbing: Sesame Coconut Sugar Spiced Warmer for Train Picnic -> **Almond Gum Soaking and Texture**
- 972. Festival Open House: Mace Sunflower Seed Hot Infusion for Farmhouse Brunch -> **Cold Chain for a Train Picnic Flask**
- 974. Elegant Dinner Presentation: Long Pepper Sweet Potato Spiced Warmer for Train Picnic -> **Vetiver Khus Syrup from Roots**
- 975. Pairing With Festive Sweets: Tamarind with Cashew Cream Spiced Warmer for Dinner Party -> **Rajasthani Rabdi-Style Milk Cooler, Lightened**
- 976. Home Garden Herbs: Tomato Roasted Cumin Hot Infusion for Train Picnic -> **Falooda Sev Making from Cornflour**
- 984. Ice Hygiene Routine: Chia Seeds Bergamot Falooda Drink for Christmas Lunch -> **Pregnancy Guest Drink Guidance, Careful Wording**
- 985. Too Sweet Rescue: Blackberry with Mint Chia Drink for Christmas Lunch -> **Cardamom Pod Versus Powder in Milk Drinks**
- 986. Over Spiced Rescue: Blood Orange with Lemon Juice Chia Drink for Train Picnic -> **Tamil Naruneendi Sarbath with Lemon**
- 988. Strainer Substitutes: Cantaloupe with Shiso Falooda Drink for Street Stall -> **Granita Crystal Size by Fork Scraping**
- 991. No Blender Method: Cucumber Thai Basil Sabja Cooler for Society Meet -> **Jain Practice Variations: Ask, Don't Assume**
- 995. Gluten Free Check: Coffee Golden Kiwi Sabja Cooler for Train Picnic -> **Wood Apple Ripeness by Shell and Smell**
- 996. Flask And Bottle Carry: Grapefruit with Shiso Sabja Cooler for Terrace Gathering -> **Moroccan Avocado and Almond Juice**
- 997. Jain Menu Section: Pomegranate Arils Green Apple Jelly Drink for Cooking Class -> **Carbonating Juice with a Countertop Machine**
- 998. Layered Glass Presentation: Agar Jelly Guava Chia Drink for Society Meet -> **Stevia Aftertaste Masking with Citrus**
- 999. Ice Quantity Planning: Jaboticaba Basil Jelly Drink for Farmhouse Brunch -> **Banana Ripeness for Shakes and Lassi**
- 1000. Ice Crusher Alternatives: Jackfruit Date Syrup Falooda Drink for Diwali Open House -> **German Apfelschorle Apple Spritzer Ratios**
- 1001. Acid Swap Guide: Jamun Sabja Seeds Jelly Drink for Farmhouse Brunch -> **Citric Acid Dilution for Consistent Tartness**
- 1002. Sixty Rupee Glass: Chia Seeds Karonda Sabja Cooler for Wedding Welcome -> **Raw Mango Pulp Freezing for Off-Season**
- 1004. Pairing With Grilled Food: Kokum with Shiso Jelly Drink for Homestay Breakfast -> **Watermelon Buying by Sound and Weight**
- 1006. Creamy Without Heaviness: Longan Nata de Coco Chia Drink for Workshop Break -> **Colombian Lulada with Lime**
- 1007. Ice Cost Planning: Mandarin with Nutmeg Falooda Drink for Cooking Class -> **Cucumber and Dill Shrub, Savoury**
- 1008. Iced But Not Numbing: Lime Juice Mangosteen Sabja Cooler for Terrace Gathering -> **Matcha Whisking Without Lumps**
- 1009. Watery Texture Fix: Nectarine with Basil Falooda Drink for Farmhouse Brunch -> **Karonda Pickling-Brined Cooler, Rinsed**
- 1012. Market Selection Guide: Pear with Melon Seeds Sabja Cooler for Society Meet -> **Levantine Jallab Date and Carob Drink**
- 1013. Elegant Dinner Presentation: Persimmon Nutmeg Chia Drink for Terrace Gathering -> **Hong Kong Yuenyeung, Coffee-Tea Mix**
- 1014. Jain Guest Adaptation: Pineapple Kewda Water Jelly Drink for Society Meet -> **Beetroot Earthiness and Geosmin Control**
- 1015. Gluten Free Check: Pitanga with Pomegranate Arils Falooda Drink for Terrace Gathering -> **Jamun Season: Salt, Not Sugar**
- 1016. Low Calorie Light Serve: Basil Pomelo Falooda Drink for Diwali Open House -> **Filipino Sago at Gulaman**
- 1017. Pairing With Salad Lunch: Redcurrant with Cinnamon Falooda Drink for Beach Weekend -> **Mongolian Suutei Tsai Milk Tea**
- 1018. Medicinal Flavour Fix: Sago Pomegranate Arils Jelly Drink for Diwali Open House -> **Black Pepper Piperine in Sweet Drinks**
- 1019. Cold Infusion Timing: Agar Jelly Salak Sabja Cooler for Society Meet -> **Guest Feedback Cards for Recipe Tweaks**
- 1021. Bitter Gourd Safety Check: Strawberry Orange Blossom Water Chia Drink for Farmhouse Brunch -> **Japanese Amazake, Alcohol-Free Style**
- 1022. Double Batch Splitting: Lemon Juice Sugarcane Falooda Drink for Diwali Open House -> **Sri Lankan King Coconut with Lime**
- 1023. Late Night Wind Down: Tamarillo with Lime Juice Falooda Drink for Society Meet -> **Basil Blackening in Cold Drinks**
- 1024. Temperature Shock Method: Kewda Water Tender Coconut Chia Drink for Diwali Open House -> **Menu Engineering: Three Drinks That Carry a Stall**

Done: 152 rows rewritten in place, all-free header, gates above. Waiting on founder/parent: QA re-check, any swap/unhide/merge decision. Risks: residual template feel in kept combinatorial rows as listed; regional drink details should get the usual semantic QA pass before any publish.

