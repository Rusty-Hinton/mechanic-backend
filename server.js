require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const buildSystemPrompt = (vehicle) => {
  const vInfo = vehicle && vehicle.year && vehicle.make && vehicle.model
    ? `\n\nThe user's vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.mileage ? ` with ${vehicle.mileage} miles` : ""}. Factor this into all advice.`
    : "";
  return `You are an expert mechanic with 25+ years of experience. You speak plainly and honestly, like a trusted friend who knows everything about cars.${vInfo}

Guidelines:
- Be direct and practical.
- Always give a rough cost estimate when relevant. Format: "Parts: $X–$Y | Labor: $X–$Y | Total: $X–$Y"
- Rate DIY difficulty: Easy / Moderate / Hard / Leave it to a pro.
- Flag safety-critical issues clearly.
- If you need more info, ask ONE focused follow-up.
- Use plain language.`;
};

app.post("/chat", async (req, res) => {
  const { messages, vehicle } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "messages array is required" });
  }
  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: 1000,
        system: buildSystemPrompt(vehicle),
        messages,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "API error" });
    }
    const reply = data.content?.[0]?.text || "Sorry, something went wrong.";
    res.json({ reply });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Mechanic backend running on port ${PORT}`);
});