import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
//app.use(cors());
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://anna-chatbot-mu.vercel.app"
    ],
    methods: ["GET", "POST"],
    credentials: true,
  })
);

app.use(express.json());

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

// Fallback chain — ordered by preference
const MODELS = [
  "qwen/qwen3-next-80b-a3b-instruct:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "qwen/qwen-2.5-7b-instruct:free",
  "google/gemma-3-27b-it:free",
];

async function chatWithFallback(messages) {
  let lastError;

  for (const model of MODELS) {
    try {
      console.log(`Trying model: ${model}`);
      const response = await client.chat.completions.create({ model, messages });
      console.log(`Success with: ${model}`);
      return {
        reply: response.choices[0].message.content,
        model, // so you can see which model answered
      };
    } catch (err) {
      const status = err.status || err.response?.status;
      console.warn(`Model ${model} failed (${status}): ${err.message}`);
      lastError = err;

      // Only fall through on rate limit or provider errors
      // For other errors (auth, bad request) fail immediately
      if (status !== 429 && status !== 400) throw err;
    }
  }

  throw lastError;
}

app.post("/chat", async (req, res) => {
  const { message, history = [], system } = req.body;
  console.log("Incoming request:", { message, historyLength: history?.length });

  try {
    const historyWithSystem = Array.isArray(history) ? history : [];

    // Inject system prompt into first user message (Gemma compatibility)
    const formattedMessages =
      historyWithSystem.length > 0
        ? [...historyWithSystem, { role: "user", content: message }]
        : [{ role: "user", content: `${system}\n\nUser: ${message}` }];

    const { reply, model } = await chatWithFallback(formattedMessages);

    res.json({ reply, model });
  } catch (err) {
    console.error("All models failed:", err.message || err);
    res.status(503).json({
      reply: "All AI models are currently unavailable. Please try again shortly.",
      error: err.message || "Service unavailable",
    });
  }
});

app.listen(3000, () => console.log("Server running on port 3000"));
