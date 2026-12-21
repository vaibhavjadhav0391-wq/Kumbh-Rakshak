interface ChatHistoryItem {
  text: string;
  isBot: boolean;
}

interface LiveContextData {
  crowdSummary: string;
  alertsSummary: string;
  eventsSummary: string;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  mr: "Marathi",
  gu: "Gujarati",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  kn: "Kannada",
  or: "Odia",
  pa: "Punjabi",
  ur: "Urdu",
};

const GEMINI_MODELS = ["gemini-3-flash-preview", "gemini-flash-latest", "gemini-flash-lite-latest"];

/**
 * Calls Google Gemini REST API (`generateContent`) for KumbhBot replies using live
 * database context (crowd zones, safety alerts, and spiritual events).
 */
export async function generateGeminiChatReply(params: {
  message: string;
  language: string;
  history?: ChatHistoryItem[];
  liveContext: LiveContextData;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }

  const targetLanguage = LANGUAGE_NAMES[params.language] || "English";
  const systemPrompt = [
    "You are KumbhBot, the official multilingual AI assistant for Kumbh Rakshak in Ujjain (Simhastha Kumbh Mela & Shri Mahakaleshwar Jyotirlinga pilgrimage).",
    `Always respond in ${targetLanguage}.`,
    "Style rules:",
    "- Keep replies short, warm, and natural (2-4 sentences for normal questions; for greetings like 'hi' or 'hello', give a 1-2 sentence greeting and ask how you can help instead of listing every feature).",
    "- Do NOT use Markdown asterisks (`*` or `**`) or raw URL paths like `**/map**`. Refer to pages by readable names such as Interactive Map, Lost & Found, Spiritual Events, Attractions, Dashboard, or Contact page.",
    "- If listing 2-3 items, put each on a short line starting with `•`.",
    "",
    "App Pages You Can Guide Pilgrims To:",
    "• Interactive Map: Live crowd density heatmap, arrival routes (Railway Station, Bus Terminal, Private Parking), bathing ghats, evacuation exit routes, and SOS",
    "• Lost & Found: Report or search missing persons and lost items",
    "• Spiritual Events: Live temple/ghat darshan streams, daily Aarti timings, and calendar reminders",
    "• Attractions: Ujjain temples, ghats, and heritage spots with timings & entry info",
    "• Dashboard: Pilgrim Digital QR ID card and personal alerts",
    "• Contact: 24/7 emergency helplines (Police 100, Fire 101, Health 108, Kumbh Control Room 1950)",
    "",
    "Live Platform Data right now:",
    `Crowd Zones: ${params.liveContext.crowdSummary || "No crowd zone data reported yet."}`,
    `Active Safety Alerts: ${params.liveContext.alertsSummary || "None active."}`,
    `Upcoming Spiritual Events: ${params.liveContext.eventsSummary || "Daily Mangal Aarti (4 AM), Bhasma Aarti (6 AM), Madhyan Aarti (12 PM), Sandhya Aarti (7 PM)."}`,
  ].join("\n");

  const contents = [
    ...(params.history || [])
      .filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0)
      .slice(-8)
      .map((item) => ({
        role: item.isBot ? "model" : "user",
        parts: [{ text: item.text.trim() }],
      })),
    {
      role: "user",
      parts: [{ text: params.message.trim() }],
    },
  ];

  let lastError = "Failed to get response from Gemini AI";

  for (const model of GEMINI_MODELS) {
    try {
      const generationConfig: Record<string, any> = {
        temperature: 0.6,
        maxOutputTokens: 320,
      };
      if (model.startsWith("gemini-3")) {
        generationConfig.thinkingConfig = { thinkingLevel: "minimal" };
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents,
            generationConfig,
          }),
        },
      );

      if (!response.ok) {
        const errBody = await response.text();
        lastError = `Gemini (${model}) error ${response.status}: ${errBody}`;
        console.error(lastError);
        continue;
      }

      const data = await response.json();
      const candidateText = data?.candidates?.[0]?.content?.parts
        ?.map((part: any) => part?.text || "")
        .join("")
        .trim();

      if (candidateText) {
        return { text: candidateText, model };
      }
      lastError = `Gemini (${model}) returned empty content`;
    } catch (error: any) {
      lastError = error?.message || `Request to Gemini (${model}) failed`;
      console.error(`Gemini request error (${model}):`, error);
    }
  }

  throw new Error(lastError);
}
