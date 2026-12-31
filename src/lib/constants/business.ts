export const BUSINESS_INFO = {
  name: "Sri Lanka Bike Rentals",
  registeredCompany: "EVOLUTION HOLDINGS (PRIVATE) LIMITED",
  shortName: "SLBR",
  tagline: "Building Trust. Creating Opportunities.",
  heroHeadline: "RIDE THE ISLAND. LIVE THE FREEDOM.",
  subTagline: "Explore Sri Lanka Your Way with Flexible Bike Rentals.",
  locationShort: "Maharagama, Sri Lanka",
  address: "572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya / Maharagama, Sri Lanka",
  primaryPhone: "077 457 8474",
  secondaryPhone: "071 457 8474",
  primaryPhoneIntl: "+94 77 457 8474",
  secondaryPhoneIntl: "+94 71 457 8474",
  email: "srilankabikerentals123@gmail.com",
  openingHours: "8.00 AM – 6.00 PM",
  currency: "LKR",
  timezone: "Asia/Colombo",
  googleMapsUrl: "https://share.google/nbKlJKKi0mNRFFwq3",
  facebookUrl: "https://www.facebook.com/profile.php?id=61559303311710",
  instagramUrl: "https://www.instagram.com/sri_lanka_bike_rentals",
  whatsappUrl: "https://wa.me/94774578474",
  whatsappNumberRaw: "94774578474",
  bankDetails: {
    bank: "Bank of Ceylon",
    branch: "Maharagama",
    accountName: "EVOLUTION HOLDINGS PVT LTD",
    accountNumber: "89443722",
  },
  developer: {
    name: "Harsh Apex Digital Solutions",
    website: "https://harshapex.com.lk",
    phone: "+94 77 066 3154",
  },
} as const;

export const RENTAL_RULES = {
  dailyHours: 24,
  weeklyDays: 7,
  monthlyDays: 30,
  gracePeriodMinutes: 60,
  lateChargePer24hLkr: 3000,
  mileageAllowance: {
    daily: 100,
    weekly: 700,
    monthly: 3000,
    perExtension24h: 100,
  },
  excessMileageRateLkr: 25,
} as const;

/** Commercial policy from the client's 20 Dec 2026 requirements. Change here only — website, schema, llms.txt and guides read from it. */
export const RENTAL_POLICY = {
  depositLocalLkr: 10000,
  depositForeignLkr: 30000,
  deliveryChargeLkr: 5000, // Katunayake & Dikwella pickup / drop-off, each way
  missingHelmetLkr: 4300,
  washOilChargeLkr: 1000,
  minLocalDocuments: 3,
  openDays: "Monday to Sunday",
  opens: "08:00",
  closes: "18:00",
} as const;
export const CONTENT_UPDATED = "2026-12-21"; // bump when public policy/content text changes (used for sitemap lastModified)

export const FAQS = [
  {
    q: "Can foreigners rent a scooter or motorcycle in Sri Lanka?",
    a: "Yes. Foreign tourists can rent from Sri Lanka Bike Rentals with a passport and a valid driving licence. No guarantor and no local utility bill are needed. The security deposit is LKR 30,000 or the USD equivalent, refunded after the bike is returned and inspected.",
  },
  {
    q: "What documents are required for Sri Lankan citizens?",
    a: "Sri Lankan customers need their NIC copy, a valid driving licence copy, a guarantor's NIC copy and a utility bill or paysheet. At least three documents must be provided before the rental starts. The customer and guarantor verify their phone numbers by OTP at first registration. The security deposit is LKR 10,000.",
  },
  {
    q: "How much is the security deposit?",
    a: "LKR 10,000 for Sri Lankan customers and LKR 30,000 (or the USD equivalent) for foreign customers. The deposit is refundable after the return inspection, less any agreed charges.",
  },
  {
    q: "How much does it cost to rent a bike in Sri Lanka?",
    a: "Scooter and motorcycle rentals start from LKR 2,500 per day, the same price for locals and tourists. [long|Longer plans cost less per day.] Prices are shown in LKR and USD on srilankabikerentals.lk/bikes; bills are charged in LKR.",
  },
  {
    q: "Is a helmet included with every rental?",
    a: "Yes. A clean, safety-checked helmet is included free with every scooter or motorcycle rental. Helmets not returned are charged at LKR 4,300 each.",
  },
  {
    q: "Do you deliver bikes to Katunayake airport or Dikwella?",
    a: "Yes. Pickup and drop-off are available at our Pannipitiya office (free), Katunayake (Bandaranaike International Airport area) and Dikwella. Katunayake and Dikwella pickup or drop-off is LKR 5,000 each way. More locations are added based on availability.",
  },
  {
    q: "How are rental durations, mileage and late returns calculated?",
    a: "[daily|Daily is 24 consecutive hours ({km:daily}).] [weekly|Weekly is 7 × 24 hours ({km:weekly}).] [monthly|Monthly is 30 × 24 hours ({km:monthly}).] [limit|Mileage over the plan limit is LKR 25 per km.] Late returns have a 1-hour grace period, then the late fee agreed when the rental starts applies per extra 24 hours. We send SMS reminders 6 hours and 3 hours before the return time.",
  },
  {
    q: "Can I cancel or change a confirmed booking?",
    a: "No. Once a booking is confirmed, cancellations, refunds and changes to the booking are not permitted. Please check your dates, bike and pickup location before confirming.",
  },
  {
    q: "Can I book a bike for a future date?",
    a: "Yes. Book online at srilankabikerentals.lk/booking or call 077 457 8474. The bike is reserved for your dates and you receive an SMS confirmation with the bike model, pickup and return date and time.",
  },
  {
    q: "What is the fuel policy?",
    a: "Return the bike with the same fuel level as at handover. If the bike is not returned after a Wash & wax or Oil spray, a LKR 1,000 charge is added to the bill.",
  },
  {
    q: "How do I pay?",
    a: "Cash, card or bank transfer to Bank of Ceylon (Maharagama Branch), Account Name: EVOLUTION HOLDINGS PVT LTD, Account No: 89443722. All bills are in Sri Lankan rupees (LKR).",
  },
  {
    q: "Where is Sri Lanka Bike Rentals located?",
    a: "572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya (Maharagama), close to Colombo, Sri Lanka. We serve Maharagama, Pannipitiya, Kottawa, Nugegoda, Homagama and Colombo, with pickup and drop-off at Katunayake and Dikwella.",
  },
  {
    q: "What are your opening hours?",
    a: "Every day, including weekends, from 8:00 AM to 6:00 PM Sri Lanka time. Call or WhatsApp 077 457 8474.",
  },
  {
    q: "[long|Can I rent a bike for longer than a few days?]",
    a: "Yes. [weekly|The Weekly plan covers 7 days with {km:weekly} included.] [monthly|The Monthly plan covers 30 days with {km:monthly} included.] Longer plans cost less per day.",
  },
  {
    q: "Is a scooter or a motorcycle better for touring Sri Lanka?",
    a: "Scooters such as the Honda Dio or TVS Ntorq are automatic and easy for city riding and short coastal trips. Motorcycles such as the Bajaj Pulsar or Yamaha FZ are better for long distances and hill country roads. We list scooters first on our bikes page so you can compare.",
  },
] as const;
