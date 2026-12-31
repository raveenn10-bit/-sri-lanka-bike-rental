// Local landing pages (SEO) + guides (topical authority, AEO/GEO). Plain facts only; prices come live from the catalogue.
export type QA = { q: string; a: string };
export type AreaPage = { slug: string; name: string; title: string; description: string; h1: string; answer: string; body: string[]; nearby: string[]; delivery?: string; faqs: QA[] };

const COMMON = (place: string): QA[] => [
  { q: `How much does it cost to rent a scooter in ${place}?`, a: `Scooters and motorbikes start from LKR 2,500 per day with a free helmet. [long|Longer plans cost less per day.] Locals and tourists pay the same price; prices are shown in LKR and USD.` },
  { q: `What do I need to rent a bike in ${place}?`, a: `Sri Lankans need their NIC, driving licence, a guarantor's NIC and a utility bill or paysheet, plus a LKR 10,000 deposit. Foreigners need a passport and a valid driving licence (no guarantor), plus a LKR 30,000 or USD-equivalent deposit.` },
];

export const AREA_PAGES: AreaPage[] = [
  {
    slug: "colombo", name: "Colombo", h1: "Bike & Scooter Rental in Colombo",
    title: "Bike Rental Colombo — Scooter & Motorbike Hire from LKR 2,500/day",
    description: "Rent a scooter or motorbike for Colombo from Sri Lanka Bike Rentals. {Plans} hire from LKR 2,500/day, free helmet, same price for tourists and locals. Call 077 457 8474.",
    answer: "Sri Lanka Bike Rentals rents scooters and motorbikes for riding in Colombo from LKR 2,500 per day, with a free helmet and {plans} plans. Bikes are collected from our office in Arawwala, Pannipitiya, on the southern side of Colombo.",
    body: [
      "Colombo traffic moves faster on two wheels. An automatic scooter such as a Honda Dio or TVS Ntorq is the easiest way to get between Fort, Kollupitiya, Bambalapitiya, Wellawatte and the suburbs without waiting for tuk-tuks or taxis.",
      "Our office is in Arawwala, Pannipitiya, on the southern side of Colombo. Collect your bike there and ride into the city along the High Level Road. Motorcycles are not allowed on Sri Lankan expressways, so trips to the south coast use the A2 Galle Road.",
      "[monthly|For longer stays in Colombo, the Monthly plan includes {km:monthly} and costs much less per day than daily hire, which suits students, remote workers and people waiting for their own vehicle.]",
    ],
    nearby: ["nugegoda", "maharagama", "battaramulla", "pannipitiya"], faqs: [...COMMON("Colombo"),
      { q: "Can I ride a rented scooter on the Southern Expressway?", a: "No. Motorcycles and scooters are not allowed on Sri Lanka's expressways. Use the A2 Galle Road or other main roads instead." }],
  },
  {
    slug: "maharagama", name: "Maharagama", h1: "Bike Rental in Maharagama",
    title: "Bike Rent Maharagama — Scooter & Motorcycle Hire Near You",
    description: "Scooter and motorbike rental in Maharagama from LKR 2,500/day. Our office is minutes away in Arawwala, Pannipitiya. {Plans} plans, free helmet. Call 077 457 8474.",
    answer: "Sri Lanka Bike Rentals is the nearest dedicated bike rental to Maharagama, a few minutes away in Arawwala, Pannipitiya. Scooters and motorbikes start from LKR 2,500 per day with a free helmet.",
    body: [
      "Maharagama is our home area. Customers from Maharagama town, Navinna, Pamunuwa and Wattegedara usually reach our Arawwala office within a few minutes, which makes pickup and return easy.",
      "[monthly|Many Maharagama customers rent monthly for daily commuting to Colombo. The Monthly plan includes {km:monthly}.] You get SMS reminders before your return time so you never miss it.",
      "Payment can be made in cash, by card or by bank transfer to our Bank of Ceylon Maharagama Branch account.",
    ],
    nearby: ["pannipitiya", "nugegoda", "kottawa", "homagama"], faqs: COMMON("Maharagama"),
  },
  {
    slug: "pannipitiya", name: "Pannipitiya", h1: "Scooter & Motorbike Rental in Pannipitiya & Arawwala",
    title: "Bike Rental Pannipitiya & Arawwala — Our Office | Sri Lanka Bike Rentals",
    description: "Sri Lanka Bike Rentals is located at 572/4 Subhasadhaka Mawatha, Arawwala, Pannipitiya. Rent scooters and motorbikes from LKR 2,500/day, open daily 8 AM–6 PM. Call 077 457 8474.",
    answer: "Sri Lanka Bike Rentals is based at 572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya, and is open every day from 8 AM to 6 PM. Pickup from the office is free; scooters and motorbikes start from LKR 2,500 per day.",
    body: [
      "Our office and fleet are in Arawwala, Pannipitiya. Every bike is checked before handover, and you leave with a free helmet and a recorded fuel level and odometer reading.",
      "Pannipitiya customers can book online for a future date. The bike is reserved for you and you get an SMS confirmation with the model and the pickup and return times.",
      "From Pannipitiya you are close to Kottawa, Maharagama, Homagama and the road towards the south coast.",
    ],
    nearby: ["maharagama", "kottawa", "homagama", "nugegoda"], faqs: [...COMMON("Pannipitiya"),
      { q: "What are your opening hours in Pannipitiya?", a: "Every day including weekends, 8:00 AM to 6:00 PM Sri Lanka time. Call or WhatsApp 077 457 8474." }],
  },
  {
    slug: "nugegoda", name: "Nugegoda", h1: "Bike Rental for Nugegoda",
    title: "Bike Rental Nugegoda — Scooter Hire from LKR 2,500/day",
    description: "Rent a scooter or motorbike for Nugegoda, Gangodawila and Delkanda. {Plans} plans from LKR 2,500/day with a free helmet. Pickup in Pannipitiya. Call 077 457 8474.",
    answer: "Nugegoda riders rent scooters and motorbikes from Sri Lanka Bike Rentals in nearby Pannipitiya, from LKR 2,500 per day with a free helmet. [monthly|Monthly plans include {km:monthly} and are popular with commuters.]",
    body: [
      "Nugegoda sits between Colombo and Maharagama on the High Level Road, so a scooter is a quick way to commute in either direction.",
      "[long|Students and working professionals in Nugegoda, Gangodawila, Delkanda and Mirihana often choose a longer plan for lower daily costs.]",
      "Return reminders are sent by SMS 6 hours and 3 hours before your due time.",
    ],
    nearby: ["colombo", "maharagama", "pannipitiya", "battaramulla"], faqs: COMMON("Nugegoda"),
  },
  {
    slug: "kottawa", name: "Kottawa", h1: "Scooter & Motorbike Rental near Kottawa",
    title: "Rent a Bike Kottawa — Scooters & Motorcycles near the Expressway",
    description: "Bike rental near Kottawa from LKR 2,500/day. Collect from Arawwala, Pannipitiya, close to Kottawa town. Free helmet. Call 077 457 8474.",
    answer: "Sri Lanka Bike Rentals in Arawwala, Pannipitiya is close to Kottawa town. Scooters and motorbikes start from LKR 2,500 per day with a free helmet. [long|Longer plans are cheaper per day.]",
    body: [
      "Kottawa is a busy bus junction close to our office. Motorcycles are not allowed on the Southern Expressway, so riders heading south use the A2 or inland roads.",
      "If you live in Kottawa, Rukmalgama or Malapalla, our office is a short ride away for pickup and return.",
    ],
    nearby: ["pannipitiya", "maharagama", "homagama"], faqs: COMMON("Kottawa"),
  },
  {
    slug: "homagama", name: "Homagama", h1: "Bike Rental for Homagama",
    title: "Bike Rental Homagama — Scooter & Motorcycle Hire",
    description: "Rent a scooter or motorcycle for Homagama from LKR 2,500/day. [monthly|Monthly plans with {km:monthly} included.] Free helmet. Pickup in Pannipitiya. Call 077 457 8474.",
    answer: "Homagama riders rent from Sri Lanka Bike Rentals in Pannipitiya. Scooters and motorbikes start from LKR 2,500 per day. [monthly|The Monthly plan includes {km:monthly} and suits daily commuting.]",
    body: [
      "Homagama, Godagama and Meegoda are a short ride from our Pannipitiya office along the High Level Road.",
      "Students at nearby universities and institutes often rent scooters. Sri Lankan customers need a guarantor; foreign students and visitors need a passport and a valid licence.",
    ],
    nearby: ["kottawa", "pannipitiya", "maharagama"], faqs: COMMON("Homagama"),
  },
  {
    slug: "battaramulla", name: "Battaramulla", h1: "Bike Rental for Battaramulla & Rajagiriya",
    title: "Bike Rental Battaramulla — Scooter Hire for Commuters",
    description: "Scooter and motorbike rental for Battaramulla, Rajagiriya and Koswatte from LKR 2,500/day. Free helmet. [monthly|Monthly plans with {km:monthly}.] Call 077 457 8474.",
    answer: "Battaramulla and Rajagiriya commuters rent scooters and motorbikes from Sri Lanka Bike Rentals from LKR 2,500 per day with a free helmet. [monthly|Monthly plans include {km:monthly}.]",
    body: [
      "Battaramulla is home to many government offices and the Parliament area, and traffic around Rajagiriya is heavy at peak times, which makes a scooter practical for daily trips.",
      "Collect your bike from Pannipitiya and use it for the full rental period with the mileage allowance of your plan.",
    ],
    nearby: ["colombo", "nugegoda", "maharagama"], faqs: COMMON("Battaramulla"),
  },
  {
    slug: "katunayake-airport", name: "Katunayake Airport", h1: "Bike Rental with Katunayake Airport Pickup",
    title: "Bike Rental Katunayake Airport (BIA) — Scooter Pickup & Drop-off",
    description: "Get your rental scooter or motorbike at Katunayake / Bandaranaike International Airport. Pickup or drop-off LKR 5,000, bikes from LKR 2,500/day, passport + licence, no guarantor for tourists.",
    answer: "Sri Lanka Bike Rentals offers pickup and drop-off at Katunayake (Bandaranaike International Airport area) for LKR 5,000 each way. Tourists need a passport and a valid driving licence, no guarantor, and a LKR 30,000 or USD-equivalent deposit.",
    body: [
      "Arriving at Bandaranaike International Airport (BIA)? Book online, choose Katunayake as your pickup or drop-off location, and the charge is added to your bill automatically.",
      "Before riding, make sure your licence is valid in Sri Lanka. Foreign visitors can get a temporary Sri Lankan driving licence from the Department of Motor Traffic counter at BIA, or have an International Driving Permit endorsed locally. See our licence guide for details.",
      "Once your booking is confirmed, the bike is reserved for your arrival time. Confirmed bookings cannot be cancelled, refunded or changed, so check your flight times first.",
    ],
    delivery: "Pickup or drop-off at Katunayake: LKR 5,000 each way.",
    nearby: ["colombo", "pannipitiya"], faqs: [
      { q: "Can I collect a rental scooter at Katunayake airport?", a: "Yes. Choose Katunayake as the pickup location when booking. Airport pickup or drop-off costs LKR 5,000 each way." },
      { q: "Do tourists need a guarantor to rent a bike from the airport?", a: "No. Foreign customers need a passport and a valid driving licence only. The deposit is LKR 30,000 or the USD equivalent." },
      { q: "Can I get a Sri Lankan driving licence at the airport?", a: "Yes. The Department of Motor Traffic issues temporary driving licences to tourists at a counter at Bandaranaike International Airport. Check the latest requirements before you travel." },
    ],
  },
  {
    slug: "dikwella", name: "Dikwella", h1: "Bike Rental with Dikwella Pickup & Drop-off",
    title: "Bike Rental Dikwella — Scooter Drop-off on the South Coast",
    description: "Ride the south coast: collect or drop your rental scooter or motorbike in Dikwella for LKR 5,000. One-way rentals between Colombo area and Dikwella, from LKR 2,500/day.",
    answer: "Sri Lanka Bike Rentals offers pickup and drop-off in Dikwella on the south coast for LKR 5,000 each way, so you can ride one way between Pannipitiya and Dikwella. Bikes start from LKR 2,500 per day.",
    body: [
      "Dikwella sits on the southern coast between Matara and Tangalle, close to Hiriketiya beach. Many riders collect a bike near Colombo and finish their trip in Dikwella, or the other way round.",
      "Choose Dikwella as your pickup or drop-off location when booking. The charge is shown separately on your bill.",
      "Motorbikes are not allowed on the Southern Expressway, so plan your route along the A2 coastal road through Galle and Matara. A motorcycle such as a Pulsar or FZ is more comfortable than a small scooter for this distance.",
    ],
    delivery: "Pickup or drop-off at Dikwella: LKR 5,000 each way.",
    nearby: ["pannipitiya", "colombo"], faqs: [
      { q: "Can I drop off my rental bike in Dikwella?", a: "Yes. Choose Dikwella as your drop-off location when booking. Drop-off costs LKR 5,000." },
      { q: "Which bike is best for riding from Colombo to Dikwella?", a: "A motorcycle such as the Bajaj Pulsar or Yamaha FZ is more comfortable for the long coastal ride on the A2. Automatic scooters suit short trips around the beaches." },
      ...COMMON("Dikwella").slice(1)],
  },
];

export type Guide = { slug: string; title: string; description: string; h1: string; answer: string; updated: string; sections: { h: string; p: string[] }[]; faqs: QA[]; sources?: { name: string; url: string }[]; priceTable?: boolean; related?: string[] };

export const GUIDES: Guide[] = [
  {
    slug: "rent-scooter-sri-lanka-tourist", updated: "2026-12-21",
    title: "Renting a Scooter in Sri Lanka as a Tourist (2026 Guide)",
    description: "Everything tourists need to rent a scooter or motorbike in Sri Lanka in 2026: documents, licence, deposit, prices, airport pickup, safety and road rules.",
    h1: "How to Rent a Scooter in Sri Lanka as a Tourist (2026)",
    answer: "Tourists can rent a scooter in Sri Lanka with a passport, a valid driving licence and a Sri Lankan permit for that licence. At Sri Lanka Bike Rentals the deposit is LKR 30,000 or the USD equivalent, no guarantor is needed, and bikes start from LKR 2,500 per day with a free helmet.",
    sections: [
      { h: "What you need", p: ["A passport, a valid driving licence for motorcycles, and a Sri Lankan temporary licence or a locally endorsed International Driving Permit. Sri Lanka Bike Rentals asks foreign customers for the passport and licence only — no guarantor and no utility bill.", "The security deposit is LKR 30,000 or the USD equivalent and is refunded after the return inspection."] },
      { h: "How much it costs", p: ["Hire starts from LKR 2,500 per day. [daily|Daily includes {km:daily}.] [weekly|Weekly includes {km:weekly}.] [monthly|Monthly includes {km:monthly}.] [long|Longer plans are cheaper per day.] Prices are shown in LKR and USD; bills are charged in LKR. Tourists and locals pay the same rates."] },
      { h: "Picking up the bike", p: ["Collect from our office in Pannipitiya for free, or choose pickup or drop-off at Katunayake (airport area) or Dikwella for LKR 5,000 each way. A helmet is included; missing helmets are charged at LKR 4,300."] },
      { h: "Road tips", p: ["Traffic drives on the left. Motorbikes are not allowed on expressways. Watch for buses, tuk-tuks, dogs and cattle, avoid riding at night on rural roads, and always wear your helmet — it is required by law."] },
      { h: "Booking rules", p: ["Book online or call 077 457 8474. Once a booking is confirmed, cancellations, refunds and changes are not permitted. You will get SMS reminders 6 hours and 3 hours before your return time."] },
    ],
    faqs: [
      { q: "Can tourists rent motorbikes in Sri Lanka?", a: "Yes, with a passport, a valid motorcycle licence and a valid Sri Lankan permit for that licence. No guarantor is required at Sri Lanka Bike Rentals." },
      { q: "Is renting a scooter in Sri Lanka safe?", a: "It is safe for experienced riders who wear a helmet, ride defensively, avoid night riding on rural roads and keep to the left. Beginners should start with an automatic scooter in quieter areas." },
      { q: "How much deposit do tourists pay?", a: "LKR 30,000 or the USD equivalent, refundable after the bike is returned and inspected." },
    ],
  },
  {
    slug: "driving-licence-foreigners-sri-lanka", updated: "2026-12-21",
    title: "Driving Licence for Foreigners in Sri Lanka: Motorbike Rules 2026",
    description: "Which licence foreigners need to ride a motorbike or scooter in Sri Lanka in 2026: home licence, International Driving Permit, AA Ceylon covering permit and the DMT temporary licence at BIA.",
    h1: "Do Foreigners Need a Special Licence to Ride a Motorbike in Sri Lanka?",
    answer: "Yes. A home-country licence alone is not enough. Foreigners need either a temporary Sri Lankan driving licence from the Department of Motor Traffic (available at Bandaranaike International Airport) or an International Driving Permit with a local covering permit from the Automobile Association of Ceylon, valid for motorcycles.",
    sections: [
      { h: "Option 1: DMT temporary licence", p: ["The Department of Motor Traffic issues temporary driving licences to tourists, including at a counter at Bandaranaike International Airport in Katunayake. Bring your home licence and passport. Restrictions on your home licence carry over."] },
      { h: "Option 2: IDP + AA Ceylon covering permit", p: ["If you hold an International Driving Permit under the 1949 Geneva Convention, get a local recognition (covering) permit from the Automobile Association of Ceylon before riding."] },
      { h: "Why it matters", p: ["Police in Sri Lanka check foreign riders, especially in the Southern Province. Riding without a valid permit can lead to legal action and may affect insurance and your deposit after an accident."] },
      { h: "Renting from us", p: ["Sri Lanka Bike Rentals asks foreign customers for a passport and a valid driving licence. Make sure your licence is valid in Sri Lanka for motorcycles before you ride. Rules change, so check the latest requirements with the DMT or AA Ceylon."] },
    ],
    faqs: [
      { q: "Is an International Driving Permit enough to ride in Sri Lanka?", a: "Not on its own. It needs a local covering permit from the Automobile Association of Ceylon, or you can get a temporary Sri Lankan licence from the Department of Motor Traffic." },
      { q: "Where can I get a temporary driving licence in Sri Lanka?", a: "From the Department of Motor Traffic, including its counter at Bandaranaike International Airport, Katunayake." },
    ],
    sources: [
      { name: "Sri Lanka Police — driving rules for foreign nationals", url: "https://www.police.lk/?p=20858" },
      { name: "Daily FT — DMT temporary licences for tourists at BIA", url: "https://www.ft.lk/front-page/DMT-launches-temporary-driving-licences-for-tourists-at-BIA/44-779860" },
    ],
  },
  {
    slug: "scooter-vs-motorbike-sri-lanka", updated: "2026-12-21",
    title: "Scooter or Motorbike? Choosing the Right Rental for Sri Lanka",
    description: "Should you rent a scooter or a motorbike in Sri Lanka? Compare automatic scooters and motorcycles for Colombo, the south coast and the hill country, with prices from LKR 2,500/day.",
    h1: "Scooter vs Motorbike: Which Should You Rent in Sri Lanka?",
    answer: "Rent an automatic scooter for city riding, beach towns and short trips; rent a motorcycle for long distances, two people with luggage, or the hill country. Both are available from LKR 2,500 per day with a free helmet.",
    sections: [
      { h: "Automatic scooters", p: ["Scooters such as the Honda Dio and TVS Ntorq have no gears, are light and easy to park, and are ideal for Colombo traffic and beach towns. They have a small under-seat storage space."] },
      { h: "Motorcycles", p: ["Geared motorcycles such as the Bajaj Pulsar and Yamaha FZ are more stable at higher speeds, handle hills better and are more comfortable on long rides such as Colombo to the south coast."] },
      { h: "Which plan?", p: ["[daily|Daily includes {km:daily}.] [weekly|Weekly includes {km:weekly}.] [monthly|Monthly includes {km:monthly}.] [limit|Extra mileage over a plan's limit is LKR 25 per km.] Pick the plan that matches your route."] },
    ],
    faqs: [
      { q: "Is a scooter enough for the south coast?", a: "For short trips between beaches, yes. For riding from Colombo to the south coast, a motorcycle is more comfortable." },
      { q: "Which bike is easiest for beginners?", a: "An automatic scooter such as the Honda Dio, because there are no gears and it is light." },
    ],
    priceTable: true,
  },
  {
    slug: "colombo-to-south-coast-by-motorbike", updated: "2026-12-21",
    title: "Colombo to the South Coast by Motorbike: Route Guide",
    description: "Ride from Colombo to Galle, Mirissa and Dikwella by rented motorbike: the A2 coastal route, stops, safety tips, and one-way drop-off in Dikwella for LKR 5,000.",
    h1: "Riding from Colombo to the South Coast by Motorbike",
    answer: "Ride the A2 Galle Road along the coast — motorbikes cannot use the Southern Expressway. Sri Lanka Bike Rentals lets you collect near Colombo and drop the bike in Dikwella for LKR 5,000, so you don't need to ride back.",
    sections: [
      { h: "The route", p: ["From Colombo follow the A2 south through Panadura, Kalutara, Bentota, Hikkaduwa and Galle, then on to Mirissa, Matara and Dikwella. Expect slow traffic in towns; start early to avoid the midday heat."] },
      { h: "One-way drop-off", p: ["Choose Dikwella as your drop-off location when you book. The LKR 5,000 charge is added to your bill. You can also start in Dikwella and finish near Colombo."] },
      { h: "Safety", p: ["Wear your helmet, keep left, watch for buses overtaking, avoid riding after dark, and check fuel before long rural stretches. Return the bike with the same fuel level."] },
    ],
    faqs: [
      { q: "Can motorbikes use the Southern Expressway?", a: "No. Motorcycles and scooters are not allowed on Sri Lanka's expressways." },
      { q: "Can I return the bike in the south instead of Colombo?", a: "Yes. Choose Dikwella as your drop-off location. It costs LKR 5,000." },
    ],
    sources: [{ name: "Gazette Extraordinary No. 1717/14 (2011) — Expressway regulations", url: "https://www.documents.gov.lk/view/extra-gazettes/2011/8/1717-14_E.pdf" }],
  },
  {
    slug: "first-time-bike-rental-sri-lanka", updated: "2026-12-21", related: ["daily-weekly-monthly-bike-rental-cost", "bike-return-inspection-fuel-mileage"],
    title: "First-Time Bike Rental in Sri Lanka: Step-by-Step",
    description: "Renting a scooter or motorbike for the first time in Sri Lanka? The full process at Sri Lanka Bike Rentals: choosing a bike and plan, documents, deposit, handover, riding and return.",
    h1: "Renting a Bike for the First Time in Sri Lanka: Step by Step",
    answer: "Choose a bike and a rental plan, book online or call 077 457 8474, bring your documents and deposit, check the bike at handover with our staff, and return it on time with the same fuel level.",
    sections: [
      { h: "1. Choose a bike and plan", p: ["Automatic scooters suit city riding and beginners; motorcycles suit longer trips. [daily|Daily includes {km:daily}.] [weekly|Weekly includes {km:weekly}.] [monthly|Monthly includes {km:monthly}.]"] },
      { h: "2. Book", p: ["Book online for any future date or call 077 457 8474. The bike is reserved and you receive an SMS confirmation. Once confirmed, cancellations, refunds and changes are not permitted."] },
      { h: "3. Bring documents and deposit", p: ["Sri Lankans: NIC, driving licence, guarantor NIC and a utility bill or paysheet — at least three documents — and a LKR 10,000 deposit. Customer and guarantor verify their phones by OTP at first registration.", "Foreigners: passport and valid driving licence only, and a LKR 30,000 or USD-equivalent deposit."] },
      { h: "4. Handover", p: ["Staff record the odometer, fuel level and number of helmets issued, and agree the late fee for your rental. One helmet is free."] },
      { h: "5. Ride and return", p: ["You get SMS reminders 6 hours and 3 hours before your return time. Return with the same fuel level; extra kilometres are LKR 25 each. Missing helmets are LKR 4,300 each, and a LKR 1,000 Wash & wax / Oil spray charge applies unless you have already had it done."] },
    ],
    faqs: [
      { q: "Do I need to book in advance?", a: "Walk-ins are welcome when bikes are available, but booking reserves a bike for your dates." },
      { q: "Is a helmet included?", a: "Yes, one helmet is included free with every rental." },
    ],
  },
  {
    slug: "daily-weekly-monthly-bike-rental-cost", updated: "2026-12-21", priceTable: true, related: ["first-time-bike-rental-sri-lanka", "scooter-vs-motorbike-sri-lanka"],
    title: "Bike Rental Cost in Sri Lanka: Prices & What Is Included",
    description: "How much it costs to rent a scooter or motorbike in Sri Lanka, what mileage each plan includes, and how extra kilometres, late returns and add-ons are charged.",
    h1: "How Much Does Bike Rental Cost in Sri Lanka?",
    answer: "Prices depend on the bike and plan; the live table below shows current {plans} rates in LKR. [long|Longer plans cost less per day.] [daily|Daily includes {km:daily}.] [weekly|Weekly includes {km:weekly}.] [monthly|Monthly includes {km:monthly}.]",
    sections: [
      { h: "What each plan includes", p: ["[daily|Daily: 24 consecutive hours, {km:daily}.] [weekly|Weekly: 7 × 24 hours, {km:weekly}.] [monthly|Monthly: 30 × 24 hours, {km:monthly}.] A free helmet is included with every plan."] },
      { h: "How to calculate your total", p: ["Total = plan price[limit| + extra kilometres (LKR 25 per km over the plan limit)] + any pickup or drop-off charge (Katunayake or Dikwella, LKR 5,000 each way) + late fee if returned more than 1 hour late (the rate agreed at handover, per 24 hours) + LKR 1,000 Wash & wax / Oil spray unless already done.", "The refundable deposit (LKR 10,000 for Sri Lankans, LKR 30,000 or USD equivalent for foreigners) is separate and returned after inspection."] },
      { h: "Which plan is cheapest?", p: ["[weekly|If you need a bike for 5 days or more, compare the weekly price with five daily rentals — the weekly plan usually costs less.] [monthly|For stays of 3 weeks or more, compare with the monthly plan.]"] },
    ],
    faqs: [
      { q: "Are prices the same for tourists and locals?", a: "Yes. Rental prices are the same; only the deposit differs." },
      { q: "Are prices shown in US dollars?", a: "USD amounts are shown for reference using a live exchange rate. All bills are charged in LKR." },
    ],
  },
  {
    slug: "bike-return-inspection-fuel-mileage", updated: "2026-12-21", related: ["first-time-bike-rental-sri-lanka", "daily-weekly-monthly-bike-rental-cost"],
    title: "Returning Your Rental Bike: Inspection, Fuel & Mileage Rules",
    description: "What happens when you return a rental scooter or motorbike in Sri Lanka: inspection, fuel level, mileage allowance, late fees, helmets, Wash & wax / Oil spray and deposit refund.",
    h1: "Returning a Rental Bike: Inspection, Fuel and Mileage",
    answer: "Return the bike by the agreed time with the same fuel level. Staff check the odometer, condition and helmets, add any extra kilometres (LKR 25/km), late fee, missing helmets (LKR 4,300 each) or LKR 1,000 Wash & wax / Oil spray if not already done, then settle your bill and deposit.",
    sections: [
      { h: "Return time and late fees", p: ["There is a 1-hour grace period. After that, the late fee agreed at handover applies for each extra 24 hours[limit|, and each extra 24 hours adds 100 km to a limited plan]. SMS reminders are sent 6 hours and 3 hours before your return time."] },
      { h: "Fuel and mileage", p: ["Return with the same fuel level as recorded at handover. [daily|Daily includes {km:daily}.] [weekly|Weekly includes {km:weekly}.] [monthly|Monthly includes {km:monthly}.] [limit|Kilometres above a plan's limit are charged at LKR 25 each.]"] },
      { h: "Inspection and helmets", p: ["Staff check the bike's condition and count the helmets returned. Missing helmets are charged at LKR 4,300 each. A LKR 1,000 Wash & wax / Oil spray charge is added unless you have already had it done."] },
      { h: "Rating and deposit", p: ["After every completed rental our staff record a customer rating. Your deposit is settled against the final bill. No OTP is needed at return."] },
    ],
    faqs: [
      { q: "What if I return the bike late?", a: "After a 1-hour grace period, the late fee agreed when the rental started applies for each extra 24 hours." },
      { q: "Do I need to refuel before returning?", a: "Yes. Return the bike with the same fuel level as at handover." },
    ],
  },
  {
    slug: "colombo-commuting-by-scooter", updated: "2026-12-21", priceTable: true, related: ["daily-weekly-monthly-bike-rental-cost", "scooter-vs-motorbike-sri-lanka"],
    title: "Commuting in Colombo by Rental Scooter: A Practical Guide",
    description: "Using a rented scooter for daily commuting in Colombo: which plan and which bikes suit city traffic, mileage, parking and safety tips.",
    h1: "Commuting in Colombo by Rental Scooter",
    answer: "[monthly|For daily commuting in Colombo, a monthly scooter rental includes {km:monthly} and costs much less per day than daily hire.] An automatic scooter such as the Honda Dio or TVS Ntorq handles city traffic best.",
    sections: [
      { h: "Why monthly", p: ["[monthly|The Monthly plan covers 30 days and {km:monthly}, which comfortably covers most commutes between the suburbs and Colombo.]"] },
      { h: "Which bike", p: ["Automatic scooters are light, easy to filter through traffic and simple to park. Choose a motorcycle if you also ride long distances at weekends."] },
      { h: "City riding tips", p: ["Always wear your helmet, keep left, watch for buses pulling in and out, and park only where permitted. Plan around peak traffic on the High Level Road and Galle Road."] },
    ],
    faqs: [
      { q: "Can I extend a rental?", a: "Yes, rentals can be extended through our office; extra days are added to your bill." },
      { q: "[monthly|Do students and remote workers rent monthly?]", a: "Yes, many of our monthly customers are students, remote workers and people waiting for their own vehicle." },
    ],
  },
];
