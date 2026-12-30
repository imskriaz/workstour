// Public AI support chat route (/api/support/chat) reusing the shared
// server/conversation-provider.js AI configuration with a grounded fallback
// and explicit human-handoff flag so WhatsApp is only offered when needed.
import { connection, request } from "./conversation-provider.js";
import { fail } from "./router.js";

const HUMAN_RE =
  /\b(human|agent|person|real person|whatsapp|call me|phone|representative|live support|talk to someone|speak to someone|support team|staff|sales|refund|billing issue|payment stuck|complaint)\b/i;

const FAQ = [
  {
    re: /\b(price|pricing|cost|pass|passes|bkash|nagad|rocket|pay|payment|taka|bdt|month|monthly|free)\b/i,
    reply:
      "Grounds, atlas, roads and one sample floor per campus are free. Paid monthly passes are Floor (20 taka), Campus (100 taka) and Full (500 taka), plus optional add-ons, paid via bKash, Nagad or Rocket and verified by an admin.",
  },
  {
    re: /\b(library|object|wiki|content|edit|material|reference|citation|docs?)\b/i,
    reply:
      "Browse /library for every cluster, campus, building, floor, process, machine, equipment, role and record. Anyone can read and post Discussion comments (name and email required when logged out); signing in unlocks editing the Content tab.",
  },
  {
    re: /\b(process|flow|p00\d\d|handoff|upstream|downstream|route)\b/i,
    reply:
      "Open /library#processes to browse all 960 process flows linking origin and destination floors, campuses, objects and connected upstream/downstream steps.",
  },
  {
    re: /\b(3d|login|log in|sign in|account|viewer|x-?ray|split|tear.?away)\b/i,
    reply:
      "Log in anywhere using the top-right Log in button to unlock live 3D inspection, X-ray and tear-away controls on free floors or floors covered by your pass.",
  },
  {
    re: /\b(cluster|campus|how many|building|floor|spinning|jute|woven|knit|denim|office|textile)\b/i,
    reply:
      "CL-01 Textile & Garment groups 21 campuses, 340 buildings and 489 floors in process order — covering spinning, jute, weaving, dyeing, denim, knit, garments, labs, depot and offices.",
  },
  {
    re: /\b(guide|liaison|tour|multiplayer|chat|voice|crew|npc)\b/i,
    reply:
      "Click any person in the park to talk with them. On supported campuses, the liaison guide can walk or ride with you to a granted floor when enabled.",
  },
  {
    re: /\b(feedback|bug|issue|error|broken|report|screenshot)\b/i,
    reply:
      "Use the Feedback link on the Library bar, the contact form on the home page, or the feedback button inside the park to report an issue with an optional screenshot.",
  },
  {
    re: /\b(hi|hello|hey|salam|assalam)\b/i,
    reply:
      "Hello! Ask me about Works Tour clusters, campuses, floors, processes, the Library, passes or 3D inspection.",
  },
];

const SYSTEM_PROMPT = [
  "You are the concise Works Tour support assistant.",
  "Works Tour is a 3D industrial cluster platform (CL-01 Textile & Garment: 21 campuses, 340 buildings, 489 floors, 960 process flows, public wiki Library at /library).",
  "Pricing: grounds, atlas, roads and one sample floor per campus are free; monthly passes are Floor (20 taka), Campus (100 taka), Full (500 taka) via bKash/Nagad/Rocket verified by admin.",
  "Answer in 1-3 short plain-text sentences with no markdown headers.",
  "Only if the user explicitly needs a human, custom demo, refund, account fix, or something you cannot answer, end your reply with [HUMAN].",
].join(" ");

function localAnswer(message, hours) {
  if (/\b(hours?|open|when|time|schedule)\b/i.test(message))
    return {
      reply: `Human support hours: ${hours || "Sat–Thu · 09:00–18:00 BST"}. Ask me anything right here meanwhile!`,
      handoff: false,
      source: "bot",
    };
  const hit = FAQ.find((f) => f.re.test(message));
  if (hit) return { reply: hit.reply, handoff: false, source: "bot" };
  return {
    reply:
      "I don't have a specific answer for that yet. You can reach our team directly on WhatsApp or send a feedback note.",
    handoff: true,
    source: "fallback",
  };
}

export function mountSupportChatRoute(
  router,
  { platform, checkRate, cleanText },
) {
  router.post(
    "/api/support/chat",
    async ({ req, body }) => {
      const cfg = platform.get();
      if (!cfg.supportEnabled) throw fail(404, "Live support is switched off.");
      checkRate(req.socket?.remoteAddress || "local");
      const message = cleanText(body.message, 600);
      if (message.length < 2) throw fail(400, "Please type a short question.");

      const hasWhatsapp = Boolean(cfg.whatsappNumber);
      if (HUMAN_RE.test(message)) {
        return {
          json: {
            reply: hasWhatsapp
              ? "Sure — you can chat directly with our support team on WhatsApp below."
              : "Our team is available through the feedback form below (WhatsApp isn't configured yet).",
            handoff: true,
            source: "handoff",
          },
        };
      }

      const ai = connection({
        aiEndpoint: cfg.aiEndpoint,
        aiModel: cfg.aiModel,
      });
      if (ai.enabled) {
        const rawHist = Array.isArray(body.history)
          ? body.history.slice(-6)
          : [];
        const messages = [
          { role: "system", content: SYSTEM_PROMPT },
          ...rawHist
            .filter(
              (m) =>
                (m?.role === "user" || m?.role === "assistant") &&
                typeof m.text === "string" &&
                m.text.trim(),
            )
            .map((m) => ({
              role: m.role,
              content: m.text.trim().slice(0, 500),
            })),
          { role: "user", content: message },
        ];
        try {
          const data = await request(
            ai,
            "/chat/completions",
            JSON.stringify({
              model: ai.model,
              messages,
              max_tokens: 220,
              temperature: 0.3,
            }),
            { "Content-Type": "application/json" },
            AbortSignal.timeout(10_000),
          );
          const rawReply = String(
            data?.choices?.[0]?.message?.content ?? "",
          ).trim();
          if (rawReply) {
            const handoff = rawReply.includes("[HUMAN]");
            return {
              json: {
                reply: rawReply.replace(/\[HUMAN\]/g, "").trim(),
                handoff,
                source: "ai",
              },
            };
          }
        } catch {
          if (cfg.aiFallback === "disabled")
            return {
              json: {
                reply:
                  "The AI assistant is temporarily unreachable. You can contact our team below.",
                handoff: true,
                source: "fallback",
              },
            };
        }
      }
      return { json: localAnswer(message, cfg.supportHours) };
    },
    { maxBytes: 16_000 },
  );
}
