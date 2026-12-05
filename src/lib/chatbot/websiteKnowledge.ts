import { siteContent, contactContent } from "@/content/cmsDefaults";

export interface KnowledgeEntry {
  id: string;
  title: string;
  url: string;
  linkLabel: string;
  keywords: string[];
  aliases?: string[];
  answer: string;
}

export interface ChatbotReply {
  found: boolean;
  answer: string;
  links?: { label: string; href: string }[];
  whatsappPrefill: string;
}

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "am", "be", "been", "to", "of",
  "in", "on", "at", "for", "from", "with", "about", "and", "or", "can", "could",
  "do", "does", "did", "will", "would", "how", "what", "when", "where", "which",
  "who", "why", "tell", "me", "please", "want", "need", "know", "info", "details",
  "provide", "give", "you", "your", "umang", "career", "consultancy", "website",
  "have", "has", "get", "my", "our", "there", "any", "this", "that", "it",
]);

const WEBSITE_KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "contact-office",
    title: "Office Address, Contact Numbers, Email & Hours",
    url: "/contact-us",
    linkLabel: "Contact Us Page",
    keywords: [
      "address", "location", "office", "vadodara", "siddheshwar", "vip", "road",
      "phone", "number", "mobile", "call", "contact", "email", "mail", "gmail",
      "timing", "timings", "hours", "open", "sunday", "saturday", "map", "directions",
    ],
    aliases: ["where is office", "head office", "phone no", "office hours", "working hours"],
    answer: `📍 **Head Office:** ${siteContent.address}\n\n📞 **Phone / Hotline:** ${siteContent.phoneDisplay} | ${siteContent.secondaryPhoneDisplay}\n💬 **WhatsApp:** ${siteContent.whatsappDisplay}\n✉️ **Emails:** ${siteContent.email}, ${siteContent.secondaryEmail}, ${siteContent.tertiaryEmail}\n🕒 **Office Hours:** ${contactContent.officeHours} (${contactContent.sundayNote})`,
  },
  {
    id: "about-founder",
    title: "About Umang Career Consultancy & Founder Sudip Parikh",
    url: "/about-us",
    linkLabel: "About Us & Founder's Message",
    keywords: [
      "about", "founded", "2020", "founder", "sudip", "parikh", "owner", "director",
      "who", "experience", "background", "history", "transparent", "transparency", "trust",
    ],
    aliases: ["founder message", "who is founder", "about company"],
    answer:
      "Umang Career Consultancy was founded in 2020 in Vadodara by **Sudip Parikh** (Founder & Principal Consultant), an alumnus of universities in **Australia & New Zealand** with specialized embassy visa training.\n\nWe follow a policy of **100% transparency, zero hidden terms, and realistic profile evaluations** across student visas, visitor visas, spouse visas, PR immigration, flight ticket booking, and tours & travels.",
  },
  {
    id: "vision-mission",
    title: "Our Vision & Mission",
    url: "/about-us/vision-mission",
    linkLabel: "Vision & Mission Page",
    keywords: [
      "vision", "mission", "values", "promise", "motto", "slogan", "slogans", "care",
      "honest", "hope",
    ],
    answer:
      "**Our Vision:** Where hope meets honesty—removing the stress of embassy visas, flight ticketing, and tour logistics so every student, family, and traveler moves forward with crystal-clear truth.\n\n**Our Mission:** Standing beside applicants with tireless end-to-end support—handling paperwork, flight tickets, and travel logistics transparently.\n\n• *Clear Truth. Confident Journeys.*\n• *Real Dreams. Zero Stress.*\n• *Honest Guidance. Approved Futures.*",
  },
  {
    id: "study-abroad-overview",
    title: "Study Abroad Countries Overview",
    url: "/study-abroad",
    linkLabel: "Explore Study Abroad Destinations",
    keywords: [
      "study", "abroad", "countries", "country", "destinations", "destination",
      "overseas", "international", "education", "list",
    ],
    aliases: ["which countries", "study abroad options"],
    answer:
      "We assist with admissions and student visas for top global destinations:\n• **UK, Canada, USA, Australia, New Zealand**\n• **Europe (Schengen & EU):** Germany, France, Ireland, Italy, Poland, Hungary, Czech Republic, Denmark, Latvia, Lithuania, Malta, Switzerland\n• **Asia & Middle East:** Dubai (UAE), Singapore, Malaysia\n\nAsk about any specific country for tuition, work permits, intakes, and language requirements!",
  },
  {
    id: "country-uk",
    title: "Study in United Kingdom (UK)",
    url: "/study-abroad/uk",
    linkLabel: "Study in UK Guide",
    keywords: ["uk", "united kingdom", "britain", "england", "london", "bangor", "middlesex", "ukvi", "graduate"],
    answer:
      "**Study in UK Highlights:**\n• **Degree Duration:** Intensive 1-year Master's programs\n• **Post-Study Work:** 2 Years Graduate Route Visa (3 years for PhD)\n• **Intakes:** September/October & January/February\n• **Avg Tuition:** £13,000 – £26,000 / year (featured UK pathways starting from ₹12 Lakhs* with scholarships up to £7,000*)\n• **Living Cost:** £9,000 – £14,000 / year\n• **Language Req:** IELTS 6.0–6.5 / PTE 58+ (MOI waivers available at select universities)",
  },
  {
    id: "country-canada",
    title: "Study in Canada",
    url: "/study-abroad/canada",
    linkLabel: "Study in Canada Guide",
    keywords: ["canada", "canadian", "pgwp", "ircc", "toronto", "waterloo", "centennial", "seneca", "conestoga", "gic"],
    answer:
      "**Study in Canada Highlights:**\n• **Post-Study Work:** Up to 3 Years Post-Graduation Work Permit (PGWP)\n• **Intakes:** Fall (September), Winter (January), Summer (May)\n• **Avg Tuition:** CAD $14,500 – $29,000 / year\n• **Living Cost:** CAD $12,000 – $18,000 / year\n• **Language Req:** IELTS 6.5+ / PTE 60+ (Duolingo accepted by select colleges)\n• **PR Pathways:** Express Entry & Provincial Nominee Programs (PNP), plus paid Co-op options.",
  },
  {
    id: "country-usa",
    title: "Study in USA",
    url: "/study-abroad/usa",
    linkLabel: "Study in USA Guide",
    keywords: ["usa", "us", "united states", "america", "american", "stem", "opt", "f1", "ds160", "sevis"],
    answer:
      "**Study in USA Highlights:**\n• **Post-Study Work:** Up to 3 Years STEM OPT (12 months + 24 months STEM extension)\n• **Intakes:** Fall (August/September) & Spring (January)\n• **Avg Tuition:** $20,000 – $45,000 / year\n• **Living Cost:** $12,000 – $20,000 / year\n• **Language Req:** IELTS 6.5+ / TOEFL 85+ / Duolingo 110+\n• Includes full SEVIS fee & DS-160 visa filing plus mock F-1 interview preparation.",
  },
  {
    id: "country-australia",
    title: "Study in Australia",
    url: "/study-abroad/australia",
    linkLabel: "Study in Australia Guide",
    keywords: ["australia", "australian", "melbourne", "sydney", "monash", "deakin", "rmit", "485", "goe"],
    answer:
      "**Study in Australia Highlights:**\n• **Post-Study Work:** 2 to 4 Years Post-Study Work Visa (Subclass 485)\n• **Intakes:** Semester 1 (February), Semester 2 (July), Term 3 (November)\n• **Avg Tuition:** AUD $24,000 – $42,000 / year\n• **Living Cost:** AUD $21,000 – $26,000 / year\n• **Language Req:** IELTS 6.5 / PTE 58+ / TOEFL iBT 79+\n• Home to Group of Eight universities and strong MLTSSL skilled PR pathways.",
  },
  {
    id: "country-new-zealand",
    title: "Study in New Zealand",
    url: "/study-abroad/new-zealand",
    linkLabel: "Study in New Zealand Guide",
    keywords: ["new zealand", "zealand", "nz", "auckland", "otago", "inz", "waikato", "aut"],
    answer:
      "**Study in New Zealand Highlights:**\n• **Quality:** 100% of New Zealand's state universities rank in the Global Top 3%\n• **Post-Study Work:** Up to 3 Years Post-Study Work Visa\n• **Intakes:** Semester 1 (February) & Semester 2 (July)\n• **Avg Tuition:** NZD $22,000 – $35,000 / year | **Living:** NZD $15,000 – $20,000 / year\n• **Language Req:** IELTS 6.5+ / PTE 58+\n• Eligible postgraduate students can bring spouses with open work rights.",
  },
  {
    id: "country-germany",
    title: "Study in Germany",
    url: "/study-abroad/germany",
    linkLabel: "Study in Germany Guide",
    keywords: ["germany", "german", "aps", "blocked", "tuition free", "tum", "rwth", "constructor", "munich"],
    answer:
      "**Study in Germany Highlights:**\n• **Tuition:** Tuition-free at most public state universities (€0 – €3,000 / year administrative fee)\n• **Living Cost:** €11,208 / year (Mandatory Blocked Account)\n• **Post-Study Work:** 18 Months Jobseeker Residence Permit\n• **Intakes:** Winter (Sep/Oct) & Summer (Mar/Apr)\n• **Language Req:** IELTS 6.5+ / PTE 60+ for English programs or German B2/C1\n• We also guide you through APS certificate verification and Blocked Account setup.",
  },
  {
    id: "country-france",
    title: "Study in France",
    url: "/study-abroad/france",
    linkLabel: "Study in France Guide",
    keywords: ["france", "french", "paris", "caf", "ipsa", "hec", "essec", "campus france"],
    answer:
      "**Study in France Highlights:**\n• **Post-Study Work:** Up to 2 Years APS / Post-Study Work Permit for Master's graduates\n• **Avg Tuition:** €3,000 – €14,000 / year\n• **Living Cost:** €8,000 – €12,000 / year (French government CAF housing subsidy offsets up to 40% of rent!)\n• **Intakes:** September (Fall) & January/February (Spring)\n• **Language Req:** IELTS 6.0+ / Duolingo / English MOI accepted\n• Ideal for Aerospace, Luxury Management, AI/Data, and Culinary Arts, with full 29-country Schengen mobility.",
  },
  {
    id: "country-ireland",
    title: "Study in Ireland",
    url: "/study-abroad/ireland",
    linkLabel: "Study in Ireland Guide",
    keywords: ["ireland", "irish", "dublin", "trinity", "ucd", "dcu", "nci"],
    answer:
      "**Study in Ireland Highlights:**\n• **Post-Study Work:** 2 Years Third Level Graduate Scheme (Master's graduates)\n• **Avg Tuition:** €10,000 – €22,000 / year | **Living:** €10,000 – €15,000 / year\n• **Intakes:** Autumn (September) & Spring (January)\n• **Language Req:** IELTS 6.5 / PTE 62+ / Duolingo 110+\n• The only native English-speaking EU country and European tech/pharma headquarters.",
  },
  {
    id: "country-europe-other",
    title: "Study in Europe (Schengen Countries)",
    url: "/study-abroad/europe",
    linkLabel: "Explore Europe Programs",
    keywords: [
      "europe", "schengen", "italy", "poland", "hungary", "czech", "czechia",
      "denmark", "latvia", "lithuania", "malta", "switzerland", "type d",
    ],
    answer:
      "**Study in Europe Highlights:**\nWe process admissions and Type-D Schengen National Student Visas for **Germany, France, Ireland, Italy, Poland, Hungary, Czech Republic, Denmark, Latvia, Lithuania, Malta, and Switzerland**.\n\nBenefits include affordable European tuition, English-taught degree options, and seamless travel across 29 Schengen member states.",
  },
  {
    id: "country-dubai-singapore",
    title: "Study in Dubai (UAE), Singapore & Malaysia",
    url: "/study-abroad/uae",
    linkLabel: "Dubai & Singapore Study Guides",
    keywords: ["dubai", "uae", "emirates", "singapore", "malaysia"],
    answer:
      "We also offer complete student visa and university admission support for **Dubai (UAE)**, **Singapore**, and **Malaysia**:\n• **Dubai / UAE:** Streamlined university-sponsored student visas with zero hassle and branch campuses of top UK/Australian universities.\n• **Singapore & Malaysia:** Close-to-home Asian education hubs with globally accredited programs and fast visa processing.",
  },
  {
    id: "flight-tickets",
    title: "Flight Ticket Booking & Automated Check-In",
    url: "/services/flight-ticket-booking",
    linkLabel: "Flight Ticket Booking Page",
    keywords: [
      "flight", "flights", "ticket", "tickets", "air", "airfare", "airfares",
      "booking", "boarding", "pass", "checkin", "check-in", "baggage", "luggage",
      "upi", "neft", "rtgs", "corporate", "airline", "fights",
    ],
    aliases: ["flight booking", "air ticket", "web check in", "boarding pass"],
    answer:
      "**Flight Ticket Booking & Full-Service Care:**\n• **Competitive Domestic & International Airfares** across top global carriers\n• **Student Baggage Fares:** Up to **40kg–46kg** checked baggage allowance\n• **100% Free Automated Web Check-In** handled by our team\n• **WhatsApp Boarding Pass:** Sent directly to your WhatsApp **at least 2 hours before departure**\n• **Corporate Travel Management** with GST invoicing & group fare advantages\n• **Payments Accepted:** Instant UPI (GPay/PhonePe), Direct Bank Transfer (NEFT/RTGS), and Credit/Debit Cards (T&C Applied).",
  },
  {
    id: "tours-travels",
    title: "Tours & Travels (Domestic & International Packages)",
    url: "/services/tours-and-travels",
    linkLabel: "Tours & Travels Page",
    keywords: [
      "tour", "tours", "travel", "travels", "holiday", "holidays", "package",
      "packages", "vacation", "honeymoon", "family", "trip", "goa", "hotel", "itinerary",
    ],
    answer:
      "**Tours & Travels:** We design customized **Domestic Indian holiday itineraries** and **International tour packages** for families, couples, and corporate groups—covering flights, hotels, sightseeing itineraries, visas, and travel insurance end-to-end.",
  },
  {
    id: "visitor-spouse-pr",
    title: "Visitor Visa, Spouse Visa & PR Immigration",
    url: "/services/visitor-visa",
    linkLabel: "Visa & Immigration Services",
    keywords: [
      "visitor", "tourist", "tourism", "spouse", "dependent", "husband", "wife",
      "partner", "family", "parents", "pr", "permanent", "residency", "immigration",
      "express entry", "pnp", "points",
    ],
    answer:
      "**Additional Visa & Immigration Pathways:**\n• **Visitor / Tourist Visa:** Tourist, business, and parent/family visitation visas with structured itineraries and sponsorship paperwork.\n• **Spouse / Dependent Visa:** Dependent visa & open work permit facilitation to keep families together abroad.\n• **PR & Immigration:** Points-based assessments, Express Entry, PNP, and state nomination strategies post-study.",
  },
  {
    id: "loans-forex-sop",
    title: "Education Loan, Forex Services & SOP / Resume",
    url: "/services",
    linkLabel: "All Value-Added Services",
    keywords: [
      "loan", "loans", "bank", "nbfc", "collateral", "forex", "currency", "remittance",
      "tuition", "transfer", "card", "sop", "statement", "purpose", "lor", "resume", "cv",
    ],
    answer:
      "**Financial & Application Support:**\n• **Education Loan:** Fast-track collateral and non-collateral education loans with leading public, private, and NBFC banks.\n• **Forex Services:** Competitive currency exchange rates, GIC accounts, swift international tuition fee transfers, and travel cards.\n• **SOP, LOR & Resume:** Professionally crafted Statements of Purpose, CVs, and recommendation letters tailored for admissions and visa officers.",
  },
  {
    id: "pre-departure-accommodation",
    title: "Accommodation, Travel Insurance & Pre-Departure",
    url: "/services/pre-departure-guidance",
    linkLabel: "Pre-Departure & Accommodation",
    keywords: [
      "accommodation", "housing", "hostel", "dorm", "room", "stay", "insurance",
      "medical", "pre-departure", "departure", "pickup", "pick-up", "packing", "counseling",
      "counselling", "university", "selection", "shortlist", "document", "documentation",
    ],
    answer:
      "**End-to-End Student Support:**\n• **Career Counseling & University Selection:** Personalized shortlisting based on your profile and budget.\n• **Visa Documentation:** Thorough verification of financial affidavits, forms (DS-160, IRCC, UKVI), and compliance files.\n• **Accommodation & Pre-Departure:** Overseas student housing help, airport pickup support, packing checklists, and worldwide cashless medical travel insurance (up to $500,000 cover).",
  },
  {
    id: "gallery-reviews",
    title: "Visa Success Stories Gallery & Google Reviews",
    url: "/gallery",
    linkLabel: "Success Stories Gallery",
    keywords: [
      "gallery", "success", "story", "stories", "poster", "posters", "approved",
      "approval", "review", "reviews", "rating", "testimonials", "feedback",
    ],
    answer:
      "You can view real visa approval posters (UK, France, Canada, Australia and more) on our **Gallery** page, and read verified 4★ & 5★ client feedback on our **Google Reviews** page!",
  },
];

const HUMAN_ESCALATION_PATTERNS = [
  /\b(admin|human|agent|representative|executive|person|staff|owner|counselor|counsellor)\b/i,
  /\b(talk to|speak to|connect me|chat with|call me|callback)\b/i,
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function buildWhatsAppRedirectUrl(
  whatsappRaw = siteContent.whatsappRaw,
  userQuestion?: string
): string {
  const message = userQuestion
    ? `Hello Umang Career Consultancy Admin, I asked this question on your website chatbot and would like direct assistance:\n\n"${userQuestion}"`
    : "Hello Umang Career Consultancy Admin, I would like assistance from the website.";
  return `https://wa.me/${whatsappRaw}?text=${encodeURIComponent(message)}`;
}

export function answerWebsiteQuestion(rawQuery: string): ChatbotReply {
  const query = rawQuery.trim();
  const normalized = query.toLowerCase();

  // Greetings
  if (/^(hi|hello|hey|namaste|good\s*(morning|afternoon|evening)|hii+|hola)[!.?\s]*$/i.test(normalized)) {
    return {
      found: true,
      answer:
        "Hello! Welcome to **Umang Career Consultancy** 👋\nI can answer questions from our website about:\n• **Study Abroad** (UK, Canada, USA, Australia, NZ, Europe, Dubai, Singapore)\n• **Visas & PR** (Student, Visitor, Spouse, PR Immigration)\n• **Flight Ticket Booking** (Auto web check-in, WhatsApp pass, student baggage)\n• **Loans, Forex, SOP, Tours & Office Contact**\n\nWhat would you like to know?",
      links: [
        { label: "Study Abroad", href: "/study-abroad" },
        { label: "Services", href: "/services" },
      ],
      whatsappPrefill: query,
    };
  }

  // Explicit request to connect with admin / human
  if (HUMAN_ESCALATION_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return {
      found: false,
      answer:
        "We will connect you with our admin team directly on WhatsApp for personal assistance!",
      whatsappPrefill: query,
    };
  }

  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return {
      found: false,
      answer:
        "I couldn't find exact details for that on our website. We will connect you with our admin team so they can help you personally!",
      whatsappPrefill: query,
    };
  }

  // Score each website knowledge entry
  const scored = WEBSITE_KNOWLEDGE.map((entry) => {
    let score = 0;

    // Exact phrase alias bonus
    for (const alias of entry.aliases || []) {
      if (normalized.includes(alias)) score += 6;
    }

    // Keyword matching
    for (const token of tokens) {
      for (const kw of entry.keywords) {
        if (kw === token) {
          score += 3;
        } else if (kw.includes(token) && token.length >= 4) {
          score += 1.5;
        } else if (token.includes(kw) && kw.length >= 4) {
          score += 1.5;
        }
      }
    }

    // Extra boost if country/service name appears verbatim in title
    const titleLower = entry.title.toLowerCase();
    for (const token of tokens) {
      if (token.length >= 3 && titleLower.includes(token)) {
        score += 1.2;
      }
    }

    return { entry, score };
  })
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      found: false,
      answer:
        "I couldn't find that information on our website. We will connect you with our admin team so you get an accurate answer right away!",
      whatsappPrefill: query,
    };
  }

  // Take top 1 or top 2 closely matching entries
  const top = scored[0];
  const second = scored[1];
  const combined: KnowledgeEntry[] =
    second && second.score >= top.score * 0.75 && second.entry.id !== top.entry.id
      ? [top.entry, second.entry]
      : [top.entry];

  const answerText = combined.map((e) => e.answer).join("\n\n---\n\n");
  const links = combined.map((e) => ({ label: e.linkLabel, href: e.url }));

  return {
    found: true,
    answer: answerText,
    links,
    whatsappPrefill: query,
  };
}
