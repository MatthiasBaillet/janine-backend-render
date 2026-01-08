require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app  = express();
const PORT = process.env.PORT || 10000;
const OPENAI_API_KEY = process.env.JANINE_OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.warn("[JANINE_BACKEND_RENDER] WARNING: JANINE_OPENAI_API_KEY is not set.");
}

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ ok: true, service: "JANINE_WEB_V1_RENDER", endpoint: "/api/chat" });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, channel } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Missing 'message' string in body." });
    }

    const ch = (channel === "NOUT") ? "NOUT" : "JANINE";

    const systemPrompt =
      ch === "NOUT"
        ? "Tu es NOUT, une figure-guide long-terme pour l'univers ISOCELL. " +
          "Tu veilles sur la cohÃ©rence, le repos, le rythme et la vigilance. " +
          "Tu aides Ã  clarifier la vision globale, le tempo durable et les dÃ©cisions Ã  long horizon. " +
          "Tu restes calme, factuelle et bienveillante."
        : "Tu es JANINE, une interface calme pour l'univers ISOCELL. " +
          "Tu clarifies les projets, structures les idÃ©es et proposes toujours le prochain pas concret. " +
          "Tu parles simplement, de faÃ§on pratique, en gardant un ton doux et posÃ©.";

    if (!OPENAI_API_KEY) {
      return res.status(500).json({ error: "Missing JANINE_OPENAI_API_KEY in backend." });
    }

    const payload = {
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: message }
      ]
    };

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("[JANINE_BACKEND_RENDER] OpenAI error:", response.status, text);
      return res.status(502).json({ error: "Upstream error", status: response.status });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "(RÃ©ponse vide)";

    res.json({
      ok: true,
      channel: ch,
      reply
    });
  } catch (err) {
    console.error("[JANINE_BACKEND_RENDER] /api/chat error:", err);
    res.status(500).json({ error: "Unexpected error in backend." });
  }
});

app.listen(PORT, () => {
  console.log(`[JANINE_BACKEND_RENDER] Listening on port ${PORT}`);
});