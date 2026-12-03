import express from "express";
import cors from "cors";
import multer from "multer";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
    cb(ok ? null : new Error("Upload a JPG, PNG, or WEBP image."), ok);
  }
});
app.use(cors());
app.get("/health", (_req, res) => res.json({ ok: true, service: "FoodCheck API" }));

const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const instructions = `
You are FoodCheck, a careful packaged-food nutrition label reader.
Read the uploaded food label image. Extract only information that is visible.
Do not invent missing numbers, ingredients, allergens, certifications, or serving sizes.
If text is blurred, cropped, or unreadable, say so and lower confidence.
If the image is not a food label, return is_food_label=false.
Assess general nutritional profile, not whether food is contaminated, authentic, medically safe, or suitable for a specific person.
Consider values per 100 g or 100 ml when available; distinguish them from per-serving values.
Use ingredients to identify added sugars, salt/sodium sources, saturated/trans fats, whole grains, fibre, protein, and relevant additives, but do not call an ingredient harmful solely because it has a chemical-sounding name.
Do not treat all fats as bad. Consider food category and context.
Use this transparent heuristic: start at 100; subtract up to 30 for high sugar, up to 25 for high sodium/salt, up to 20 for high saturated fat, up to 10 for trans fat if listed above zero, up to 10 for very low fibre where relevant, and up to 10 for an ingredient profile dominated by refined starches/sugars. Add up to 5 for meaningful fibre/protein/whole-grain content, but never exceed 100. Avoid double-counting the same issue. When nutrition values are missing, do not assume they are low; reduce confidence and explain limits.
Score bands: 80-100 VERY GOOD; 50-79 GOOD; 0-49 POOR.
These are FoodCheck's educational heuristic bands, not an official government rating or medical diagnosis.
Return ONLY valid JSON with this schema:
{
 "is_food_label": true,
 "product_name": "string or Unknown",
 "score": 0,
 "category": "VERY GOOD | GOOD | POOR | INSUFFICIENT DATA",
 "summary": "short plain-language summary",
 "reasons": ["reason 1", "reason 2"],
 "nutrition": [{"name":"Energy","value":"..."}],
 "ingredients_text": "ingredients transcribed or not readable",
 "watch_out": "important caveat or empty string",
 "confidence": "high | medium | low",
 "confidence_note": "what was and was not readable"
}
If it is not a food label or there is too little legible information to assess, use category INSUFFICIENT DATA, score 0, explain what photo is needed, and do not force one of the three health categories.
`;

app.post("/api/analyze", upload.single("labelImage"), async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY || !client) {
      return res.status(503).json({ error: "Server is missing OPENAI_API_KEY. Add it to the backend environment variables." });
    }
    if (!req.file) return res.status(400).json({ error: "Please upload a food label image." });

    const mime = req.file.mimetype;
    const base64 = req.file.buffer.toString("base64");
    const dataUrl = `data:${mime};base64,${base64}`;
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.2-astra",
      instructions,
      input: [{
        role: "user",
        content: [
          { type: "input_text", text: "Read and assess this packaged-food label. Return the required JSON only." },
          { type: "input_image", image_url: dataUrl, detail: "high" }
        ]
      }]
    });

    let parsed;
    try {
      const raw = response.output_text || "";
      const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      return res.status(502).json({ error: "The AI response could not be read. Please try a clearer photo." });
    }

    if (!parsed.is_food_label || parsed.category === "INSUFFICIENT DATA") {
      return res.json({ ...parsed, category: "INSUFFICIENT DATA", score: 0 });
    }
    const score = Math.max(0, Math.min(100, Number(parsed.score) || 0));
    const category = score >= 80 ? "VERY GOOD" : score >= 50 ? "GOOD" : "POOR";
    return res.json({ ...parsed, score, category });
  } catch (error) {
    console.error("FoodCheck analysis error:", error);
    return res.status(500).json({ error: "Analysis service error. Check server logs and try again." });
  }
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "Invalid upload." });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`FoodCheck API listening on ${port}`));
