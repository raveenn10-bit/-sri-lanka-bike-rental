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

export const FAQS = [
  {
    q: "Is a helmet included with every rental?",
    a: "Yes. One clean, safety-checked helmet is included free of charge with every motorcycle or scooter rental.",
  },
  {
    q: "What documents are required for Sri Lankan citizens?",
    a: "Customers must provide a copy of their NIC, a valid driving licence copy, and a recent water or electricity bill. A guarantor with an original NIC is compulsory for every rental.",
  },
  {
    q: "What documents do international tourists need?",
    a: "International visitors must provide valid identity documents (passport) and driving authorisation recognised under applicable Sri Lankan regulations.",
  },
  {
    q: "How are rental durations, mileage, and late returns calculated?",
    a: "Daily is 24 consecutive hours (100 km allowance), Weekly is 7 x 24h (700 km), and Monthly is 30 x 24h (3,000 km). Excess mileage is Rs. 25/km. Late returns have a 1-hour grace period, after which Rs. 3,000 applies per additional 24 hours (adding 100 km allowance).",
  },
  {
    q: "What is the fuel policy?",
    a: "The motorcycle must be returned with the same fuel level as recorded at handover.",
  },
  {
    q: "How do I pay and what is the bank account for transfers?",
    a: "We accept Cash, Card, and Bank Transfer to Bank of Ceylon (Maharagama Branch), Account Name: EVOLUTION HOLDINGS PVT LTD, Account No: 89443722.",
  },
  {
    q: "How much does it cost to rent a bike in Colombo?",
    a: "Scooter and motorcycle rentals at Sri Lanka Bike Rentals start from Rs. 2,000 per day. Weekly and monthly plans are cheaper per day, and a free helmet is included with every rental. See all bikes and prices at srilankabikerentals.lk/bikes.",
  },
  {
    q: "Where is Sri Lanka Bike Rentals located?",
    a: "We are at 572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya (Maharagama), close to Colombo. We serve Maharagama, Pannipitiya, Kottawa, Nugegoda, Homagama, Colombo and nearby areas, with airport pickup on request.",
  },
  {
    q: "What are your opening hours?",
    a: "We are open every day, including weekends, from 8:00 AM to 6:00 PM Sri Lanka time. You can also message us on WhatsApp at 077 457 8474.",
  },
  {
    q: "Can I rent a bike for a week or a month?",
    a: "Yes. The Weekly plan covers 7 days (7 x 24 hours) with 700 km included, and the Monthly plan covers 30 days with 3,000 km included. Both cost less per day than the Daily plan.",
  },
  {
    q: "How do I book a scooter or motorcycle?",
    a: "Choose a bike and plan on srilankabikerentals.lk/booking, pick your dates and send the request, or message us on WhatsApp at 077 457 8474. We confirm availability and approve the booking before pickup.",
  },
  {
    q: "Do tourists need a guarantor to rent a bike?",
    a: "A guarantor with an original NIC is compulsory for every rental. International visitors also need a valid passport and a driving authorisation recognised in Sri Lanka.",
  },
] as const;
