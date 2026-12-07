export interface ChatbotRule {
  id: string;
  keywords: string[];
  response: string;
}

const GREETING_BY_LANG: Record<string, string> = {
  hi: "🙏 नमस्ते! मैं कुंभबॉट (KumbhBot) हूँ। मंदिर समय, भीड़ की जानकारी, रास्ते, खोया-पाया, और आपातकालीन मदद के लिए पूछें।",
  mr: "🙏 नमस्कार! मी कुंभबॉट (KumbhBot) आहे. मंदिर वेळा, गर्दीची माहिती, मार्ग, हरवलेले व सापडलेले, आणि आपत्कालीन मदतीसाठी विचारा.",
  gu: "🙏 નમસ્તે! હું કુંભબોટ (KumbhBot) છું. મંદિરનો સમય, ભીડની સ્થિતિ, રસ્તા અને કટોકટીની મદદ માટે પૂછો.",
  en: "🙏 Namaste! I'm KumbhBot, your Kumbh Rakshak assistant. Ask me about temple timings, crowd levels, routes, Lost & Found, spiritual events, parking, or emergency contacts.",
};

const CHATBOT_RULES: ChatbotRule[] = [
  {
    id: "emergency",
    keywords: [
      "emergency", "sos", "police", "ambulance", "medical", "doctor", "hospital",
      "fire", "urgent", "accident", "injured", "100", "108", "101", "1950", "madad", "help",
    ],
    response:
      "🚨 Emergency Contacts (24/7):\n• Police: 100\n• Medical / Ambulance: 108\n• Fire: 101\n• Kumbh Control Room: 1950\n• Medical Helpline: +91 7389036364\n\nYou can also trigger one-tap SOS & volunteer assistance on the Interactive Map (/map) page.",
  },
  {
    id: "lost_found",
    keywords: [
      "lost", "missing", "found", "khoya", "paya", "haravle", "child", "kid",
      "bag", "wallet", "mobile", "phone", "person",
    ],
    response:
      "📢 Lost & Found Assistance:\n• Report or search missing persons & items on the Lost & Found (/lost-found) page.\n• 24/7 Lost & Found Helpline: +91 7389036363\n• Nearest Help Booths: Main Gate Information Center & Har Ki Pauri Gate 1.\n\nTip: Use your Kumbh Rakshak QR ID badge so volunteers can contact your emergency number immediately.",
  },
  {
    id: "temple",
    keywords: [
      "temple", "mandir", "mahakal", "mahakaleshwar", "bhasma", "darshan",
      "timing", "open", "close", "vip", "mangal", "sandhya", "aarti",
    ],
    response:
      "🕉️ Shri Mahakaleshwar Temple & Aarti Timings:\n• Temple Hours: 4:00 AM – 11:00 PM\n• Mangal Aarti: 4:00 AM – 5:00 AM\n• Bhasma Aarti: 6:00 AM – 7:00 AM\n• Madhyan Aarti: 12:00 PM – 1:00 PM\n• Sandhya Aarti: 7:00 PM – 8:00 PM\n• VIP Darshan Pass: ₹251 | Temple Helpline: +91-734-2550067",
  },
  {
    id: "crowd",
    keywords: [
      "crowd", "bheed", "gardi", "rush", "busy", "wait", "queue", "density",
      "occupied", "occupancy", "line",
    ],
    response:
      "📊 Crowd & Wait-Time Guidance:\n• Male Devotee Path: ~45 min wait\n• Female Devotee Path: ~35 min wait\n• Senior Citizens / Priority Path: ~25 min wait\n• Best time to visit: Early morning (4:00–7:00 AM) or late evening.\n\nCheck live zone density and bathing ghat occupancy on the Map (/map) page.",
  },
  {
    id: "routes",
    keywords: [
      "route", "rasta", "marg", "map", "direction", "navigate", "navigation",
      "path", "walk", "senior", "elderly", "wheelchair", "railway", "train", "bus", "station",
    ],
    response:
      "🗺️ Smart Pilgrim Navigation (/map):\n• Select your arrival point (Railway Station, Bus Stand, or Private Parking) on the Interactive Map.\n• Dedicated routes available for Male, Female, and Senior Citizen / Priority pilgrims.\n• Follow the 6-step journey: Arrival → Purification → Queue → Darshan → Prasad → Sacred Bath & Aarti.",
  },
  {
    id: "parking",
    keywords: ["parking", "park", "car", "vehicle", "bike", "auto", "transport"],
    response:
      "🚗 Parking & Transport:\n• Parking Area 1 & 2 are closest to Main Gate.\n• Parking Area 3 is recommended for lighter traffic and faster exit.\n• Transport Helpline: +91 7389036365\n\nLive parking zone availability is shown on the Map (/map) page.",
  },
  {
    id: "spiritual",
    keywords: [
      "spiritual", "event", "live", "stream", "snan", "shahi", "ganga",
      "shipra", "bhajan", "satsang", "ritual", "schedule",
    ],
    response:
      "📺 Spiritual Events & Live Streams (/spiritual):\n• Watch live darshan & Aarti streams directly on the Spiritual page.\n• View the upcoming ritual calendar and set 15-minute reminders for Mahakal Bhasma Aarti, Ganga Aarti, and Satsang.",
  },
  {
    id: "attractions",
    keywords: [
      "attraction", "visit", "places", "ghat", "harsiddhi", "bhairav",
      "kaal", "ram ghat", "iskcon", "sandipani", "chintaman", "museum", "observatory",
    ],
    response:
      "🏛️ Sacred Attractions Near Mahakal Lok (/attractions):\n• Shri Mahakaleshwar Jyotirlinga (4 AM – 11 PM)\n• Harsiddhi Mata Shaktipeeth (5 AM – 12 PM, 4 PM – 9 PM)\n• Ram Ghat on Shipra River (24 hours, evening aarti)\n• Kaal Bhairav Temple (5 AM – 12 PM, 4 PM – 10 PM)\n• Chintaman Ganesh, Sandipani Ashram, ISKCON Ujjain & Vedh Shala Observatory.",
  },
  {
    id: "cleanliness",
    keywords: [
      "toilet", "washroom", "bathroom", "clean", "sanitation", "hygiene",
      "dirty", "trash", "bin", "shauchalaya", "swachh", "bath", "bathing",
    ],
    response:
      "🌿 Sanitation & Bathing Facilities:\n• Dedicated Men's, Women's, Family, and Senior Citizen bathing zones are tracked on the Map (/map) page.\n• Report unclean toilets or ghats directly through the cleanliness feedback tools so sanitation teams are dispatched quickly.",
  },
  {
    id: "food",
    keywords: ["food", "prasad", "eat", "water", "drinking", "paani", "hungry", "meal", "canteen"],
    response:
      "🍽️ Prasad, Food & Drinking Water:\n• Official Prasad counters are near the Temple Exit.\n• Hygienic vegetarian food courts and filtered drinking water stations are placed near Main Gate, Parking Area 1, and Help Booths.",
  },
  {
    id: "qr",
    keywords: ["qr", "id", "badge", "register", "login", "account", "profile", "card", "dashboard"],
    response:
      "🪪 Pilgrim QR ID & Account:\n• Register or log in via Login/Register to get your personal Pilgrim QR ID.\n• Volunteers can scan your QR badge in an emergency to reach your emergency contact right away.",
  },
  {
    id: "weather",
    keywords: ["weather", "rain", "mausam", "temperature", "hot", "cold", "umbrella", "forecast"],
    response:
      "🌤️ Weather Advisory:\n• Typical daytime weather is warm/partly cloudy (~28°C) with cooler mornings/evenings near the ghats.\n• Carry a light umbrella, sun protection, and a refillable water bottle.",
  },
  {
    id: "contact",
    keywords: ["contact", "helpline", "number", "call", "email", "office", "support", "accommodation"],
    response:
      "📞 Official Helplines:\n• Kumbh Control: 1950 | Police: 100 | Ambulance: 108\n• Lost & Found: +91 7389036363\n• Medical: +91 7389036364\n• Transport: +91 7389036365\n• Accommodation: +91 7389036366\n• General Info: +91 7389036367\n\nYou can also send us a message on the Contact (/contact) page.",
  },
  {
    id: "greeting",
    keywords: ["hello", "hi", "hey", "namaste", "namaskar", "pranam", "jay", "har", "om"],
    response: "",
  },
];

export const CHATBOT_QUICK_QUESTIONS = [
  "Temple timings",
  "Crowd updates",
  "Emergency numbers",
  "Lost & Found help",
  "Best routes & parking",
];

/**
 * Generates an instant, deterministic chatbot reply without any external AI API key.
 */
export function getStaticChatbotReply(message: string, language = "en"): string {
  const normalized = message.trim().toLowerCase();
  if (!normalized) {
    return GREETING_BY_LANG[language] || GREETING_BY_LANG.en;
  }

  for (const rule of CHATBOT_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      if (rule.id === "greeting") {
        return GREETING_BY_LANG[language] || GREETING_BY_LANG.en;
      }
      return rule.response;
    }
  }

  return (
    "🙏 I can help with Kumbh Rakshak topics without needing any setup! Try asking about:\n" +
    "• Temple & Aarti timings\n" +
    "• Crowd levels & routes\n" +
    "• Lost & Found reporting\n" +
    "• Emergency numbers (100 / 108 / 1950)\n" +
    "• Nearby temples, parking & food/water"
  );
}
