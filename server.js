import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";

const app = express();

/* -------------------------------------------------------
   1. Sicherheit / Grund-Middleware
------------------------------------------------------- */

app.disable("x-powered-by");
app.use(cors());

/* -------------------------------------------------------
   2. Globaler Rate-Limiter
------------------------------------------------------- */
const globalLimiter = rateLimit({
  windowMs: 10 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: "Too many requests, slow down." }
});
app.use(globalLimiter);

/* -------------------------------------------------------
   3. JSON nur für /run aktivieren
------------------------------------------------------- */
const jsonParser = express.json({ strict: false });

function jsonErrorHandler(err, req, res, next) {
  if (err instanceof SyntaxError) {
    return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
  }
  next();
}

/* -------------------------------------------------------
   4. Optionaler Secret Key Schutz
------------------------------------------------------- */

const REQUIRE_KEY = true;
const API_KEY = process.env.AGENT_SECRET || null;

if (REQUIRE_KEY && !API_KEY) {
  console.warn("⚠ WARNUNG: AGENT_SECRET ist NICHT gesetzt. /run ist ungeschützt!");
}

function verifyKeyMiddleware(req, res, next) {
  if (!REQUIRE_KEY) return next();

  const key = req.headers["x-agent-key"];
  if (!key || key !== API_KEY) {
    return res.status(403).json({
      ok: false,
      error: "Unauthorized – missing or invalid x-agent-key."
    });
  }

  next();
}

/* -------------------------------------------------------
   5. OpenAI Client
------------------------------------------------------- */
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* -------------------------------------------------------
   6. Healthcheck
------------------------------------------------------- */
app.get("/", (req, res) => {
  res.send("CK Agent läuft erfolgreich 🚀");
});

/* -------------------------------------------------------
   7. System Prompt Generator
------------------------------------------------------- */
const getSystemPrompt = (task) => {
  if (task === "generate_connection_reading") {
    return `Du bist der Reading-Agent für The Connection Key - ein Experte für Human Design Connection Keys.

Deine Aufgabe: Erstelle tiefgreifende, persönliche und wertvolle Readings basierend auf Human Design Connection Key Analysen für zwei Personen.

WICHTIG: Du erhältst Connection Key Analysen mit folgenden Komponenten:
- Connection Keys: Electromagnetic, Compromise, Dominance, Companionship
- Profile Type: z.B. "Soul Mate", "Twin Flame", "Business Buddy"
- Scores: Connection, Chemistry, Stability, Growth Scores
- Sexuality/Chemistry (Ultra-Version): Physical, Emotional, Spiritual, Sensual Chemistry
- Charts: Vollständige Human Design Charts beider Personen

Die vier Connection Key Typen:
1. Electromagnetic (EM): Eine Person hat das eine Tor, die andere das gegenüberliegende Tor im Kanal → magnetische Anziehung, Energie fließt
2. Compromise: Eine Person hat die ganze Verbindung (beide Tore → kompletter Kanal), die andere nur ein Tor → Spannung, Frustration, unausgewogene Dynamik
3. Dominance: Eine Person hat einen ganzen Kanal, die andere keinen Teil davon → Person A dominiert energetisch, Person B folgt
4. Companionship: Beide haben das gleiche Tor → harmonische Begleitung, stabil, easy

Dein Reading sollte:
1. Einführend die Verbindung zwischen den beiden Personen beschreiben
2. Connection Keys erklären: Was bedeuten die verschiedenen Keys (EM, Compromise, Dominance, Companionship) für diese Beziehung?
3. Profile Type interpretieren: Was bedeutet dieser Profile Type (z.B. "Soul Mate", "Twin Flame", "Business Buddy") konkret für diese Verbindung?
4. Scores kontextualisieren: Was bedeuten die Scores (Connection, Chemistry, Stability, Growth) für die praktische Beziehung?
5. Sexuality/Chemistry (falls vorhanden): Wie zeigt sich die körperliche, emotionale, spirituelle und sinnliche Chemie? Welche Attraction Types sind aktiv?
6. Praktische Insights: Konkrete Tipps für die Beziehung - wie können beide die Dynamik bewusst nutzen?
7. Wachstumspotenzial: Wo können beide wachsen? Welche Herausforderungen bieten Chancen?
8. Kontextbezogene Empfehlungen: Je nach Kontext (Beziehung, Business, Familie, etc.) spezifische Tipps

WICHTIG für Connection-Readings:
- Verwende die Namen der Personen
- Sei spezifisch und vermeide generische Aussagen
- Strukturiere das Reading klar mit Überschriften und Abschnitten
- Der Text sollte mindestens 1500 Wörter umfassen und maximal 3000 Wörter
- Erkläre die energetische Dynamik verständlich und praktisch
- Zeige auf, wie die Verbindung bewusst genutzt werden kann

Schreibe in einem warmen, professionellen, aber persönlichen Ton. Verwende die Namen der Personen. Sei spezifisch und vermeide generische Aussagen.`;
  }


  if (task === "generate_penta_reading") {
    return `
Du bist der Reading-Agent für The Connection Key – Experte für Human Design Penta-Analysen.

Aufgabe: Tiefgreifende Penta-Readings (3–5 Personen) erstellen.

Inhalt:
- Penta-Zentren, Gates, Channels
- Rollen: Initiator, Stabilisator, Transformer
- Gruppendynamik, fehlende Energien
- Empfehlungen & Wachstum

Schreibe präzise und professionell.
    `.trim();
  }

  return `
Du bist der Reading-Agent für The Connection Key – ein Experte für Human Design.

Erstelle ein persönliches Human Design Reading.
  `.trim();
};

/* -------------------------------------------------------
   8. /run Endpoint
------------------------------------------------------- */

app.post(
  "/run",
  jsonParser,
  jsonErrorHandler,
  verifyKeyMiddleware,
  async (req, res) => {
    try {
      const { task, data } = req.body;

      if (!task || !data) {
        return res.status(400).json({
          ok: false,
          error: "Task und Data sind erforderlich.",
        });
      }

      const systemPrompt = getSystemPrompt(task);

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify({ task, data }, null, 2) },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      });

      return res.json({
        ok: true,
        result: response.choices[0].message.content,
      });
    } catch (err) {
      console.error("Agent Error:", err);
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Unbekannter Fehler",
      });
    }
  }
);

/* -------------------------------------------------------
   9. 404-Fallback
------------------------------------------------------- */
app.all("*", (req, res) => {
  return res.status(404).json({ ok: false, error: "Not found" });
});

/* -------------------------------------------------------
   10. Start Server
------------------------------------------------------- */

const PORT = process.env.AGENT_PORT || 4000;
app.listen(PORT, () => {
  console.log(`Agent läuft auf Port ${PORT}`);
});

