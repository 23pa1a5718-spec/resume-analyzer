import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();

app.use(cors());

app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/api/chat", async (req, res) => {
  try {
    const { resumeText, role, question } = req.body;

    const response = await client.responses.create({
      model: "gpt-5.5",
      input: `
You are an AI Resume Mentor for students.

Selected Role:
${role}

Resume:
${resumeText}

Student Question:
${question}

Give:
1. Resume improvements
2. Missing skills
3. ATS improvement suggestions
4. Short answer
5. Student-friendly explanation
`,
    });

    res.json({
      reply: response.output_text,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      error: "AI request failed",
    });
  }
});

app.listen(5000, () => {
  console.log(
    "Server running on http://localhost:5000"
  );
});