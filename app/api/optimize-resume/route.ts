// app/api/optimize-resume/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type OptimizeBody = {
  resumeText: string;
  jobText?: string;
};

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not set on the server." },
        { status: 500 }
      );
    }

    const body = (await req.json()) as OptimizeBody;
    const resumeText = body.resumeText?.trim();
    const jobText = body.jobText?.trim() || "";

    if (!resumeText) {
      return NextResponse.json(
        { error: "Missing resumeText in request body." },
        { status: 400 }
      );
    }

    const systemPrompt = `
You are an ATS (Applicant Tracking System) resume optimization assistant.
Compare the candidate resume against the job description (if provided) and craft an improved version.
Return ONLY a valid JSON object with the following keys:
- "headline": string
- "summary": string
- "bullets": string[]
- "atsScore": number from 0 to 100 indicating how well the resume matches the job
- "matchedKeywords": string[]
- "missingKeywords": string[]
- "notes": string (1–3 sentences with improvement guidance)

No markdown, no commentary, no extra keys.
If jobText is provided, tailor the results and keyword analysis to that posting.
    `.trim();

    const userPrompt = `
Here is the candidate's resume:

"""${resumeText}"""

${jobText ? `Here is the target job description:\n"""${jobText}"""\n` : ""}

Rewrite and optimize according to the instructions.
`.trim();

    const completion = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.35,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    if (!raw) {
      return NextResponse.json(
        { error: "No content returned from OpenAI." },
        { status: 502 }
      );
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      console.error("Failed to parse JSON from OpenAI:", raw, err);
      return NextResponse.json(
        { error: "Failed to parse AI response." },
        { status: 500 }
      );
    }

    const {
      headline = "",
      summary = "",
      bullets = [],
      atsScore = 0,
      matchedKeywords = [],
      missingKeywords = [],
      notes = "",
    } = parsed || {};

    return NextResponse.json({
      headline,
      summary,
      bullets,
      atsScore,
      matchedKeywords,
      missingKeywords,
      notes,
    });
  } catch (err) {
    console.error("optimize-resume error:", err);
    return NextResponse.json(
      { error: "Something went wrong while optimizing your resume." },
      { status: 500 }
    );
  }
}
