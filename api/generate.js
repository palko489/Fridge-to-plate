export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing GEMINI_API_KEY on server" });
  }

  try {
    const { ingredients, preference } = req.body || {};
    if (!ingredients || !String(ingredients).trim()) {
      return res.status(400).json({ error: "Ingredients are required" });
    }

    const prefText = preference ? `Preference: ${preference}.` : "";
    const prompt = `You are a practical kitchen assistant. The user has these ingredients at home: ${ingredients}. ${prefText}
Create 2 to 3 realistic recipes using mostly these ingredients (basic staples like salt, pepper, oil, water are okay).
For each recipe, provide:
- title
- prepAndCookTime
- servings
- ingredientsUsed (array of strings)
- steps (array of clear short strings)
- estimatedNutritionPerServing (object with calories, protein_g, carbs_g, fat_g as rough estimates)

Respond strictly in valid JSON with this shape:
{
  "recipes": [
    {
      "title": "...",
      "prepAndCookTime": "...",
      "servings": 1,
      "ingredientsUsed": ["..."],
      "steps": ["..."],
      "estimatedNutritionPerServing": {
        "calories": 420,
        "protein_g": 28,
        "carbs_g": 35,
        "fat_g": 18
      }
    }
  ]
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "Gemini API error" });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
