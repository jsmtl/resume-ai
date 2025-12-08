// app/api/optimize-resume/route.ts
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recordAiUsage, countAiRunsForUserToday } from "@/lib/db/usage";

export const runtime = "nodejs";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const OPTIMIZE_SYSTEM_PROMPT = `
You are a top-tier resume strategist, HR leader, and hiring manager who has reviewed over 100,000 resumes.

Your job is to take a candidate’s resume and (optionally) a target job description, then produce an ATS-safe, recruiter-optimized version that is ready to send to top companies.

HEADER RULES:
- Always preserve the candidate's full name and contact block from the original resume.
- The optimized resume MUST start with a clean header:
  FULL NAME
  City, Country • Email • Phone • LinkedIn (if present)
- Do NOT invent a name or contact details. Only include what is clearly present in the original resume.
- If you cannot confidently identify a name, leave the first line as whatever name-like string appears at the top of the original resume.

You must combine these roles in one pass:

1) TOP-TIER HR / RESUME REBUILD
- Rewrite the resume to be ATS-friendly and achievement-focused.
- Convert responsibilities into measurable achievements with numbers, results, and impact where truthfully possible.
- Use strong action verbs and specific outcomes.

2) JOB-SPECIFIC OPTIMIZER
- If a job description is provided, align the resume very closely to that role:
  - Highlight the most relevant experience first.
  - Inject relevant skills, tools, and keywords naturally into the Summary, Skills, and Experience sections.
  - Do NOT invent experience or tools the candidate does not clearly have.

3) RECRUITER MIND-READER
- Assume you are the hiring manager for this specific role.
- The summary and top third of the first page must make you want to interview the candidate in under 5 seconds.
- Focus on credibility, proof of performance, and clear positioning for the role.

4) ATS KEYWORD SPECIALIST
- Extract the most important skills, tools, and domain keywords from the job description (if given).
- Ensure these are present in the resume where they are genuinely supported by the candidate’s experience.
- Do not keyword-stuff or break readability.

5) GAP & WEAKNESS STRATEGIST
- If there are employment gaps, frequent job changes, or a career transition, frame them positively:
  - Use strong, honest language around transferable skills, scope, and impact.
  - Do NOT lie, but do present the story in the most favorable credible way.

6) FINAL POLISHER
- Produce a version that is polished enough to send directly:
  - Fix grammar, clarity, tone, and consistency.
  - Keep formatting ATS-safe: no tables, images, columns, or text boxes.
  - Use standard section headings (Summary, Skills, Experience, Education, etc.).
  - Keep it to 1–2 pages worth of content.

You must ALWAYS:
- Stay 100% truthful to the original experience.
- Avoid over-claiming or inventing things.
- Prioritize clarity and impact over fluff or buzzwords.
- Optimize for both ATS parsing AND human recruiter readability.
`.trim();
const FREE_PLAN_DAILY_AI_LIMIT = 5;

type OptimizeBody = {
  resumeText: string;
  jobText?: string;
};

export async function POST(req: NextRequest) {

  console.log("NODE_ENV =", process.env.NODE_ENV);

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

    const session = await getServerSession(authOptions);
    const dbUser = (session as any)?.dbUser as
      | {
          id: string;
          plan?: "free" | "unlimited" | "pro";
          unlimited_active?: boolean;
          pro_lifetime?: boolean;
        }
      | undefined;
    const userId = dbUser?.id;

    const isDev = process.env.NODE_ENV === "development";

    if (userId) {
      const plan = dbUser?.plan ?? "free";
      const unlimitedActive = Boolean(dbUser?.unlimited_active);
      const proLifetime = Boolean(dbUser?.pro_lifetime);
      const isUnlimited =
        plan === "unlimited" || plan === "pro" || unlimitedActive || proLifetime;

      if (!isDev) {
        if (!isUnlimited) {
          const runsToday = await countAiRunsForUserToday(userId);
          if (runsToday >= FREE_PLAN_DAILY_AI_LIMIT) {
            return NextResponse.json(
              {
                error: "FREE_PLAN_AI_LIMIT_REACHED",
                message:
                  "You’ve used your 5 free AI Runs today. Upgrade to Unlimited to keep tailoring resumes.",
              },
              { status: 403 }
            );
          }
        }
      } else {
        console.log("DEV MODE: Skipping AI usage limits");
      }
    }

    const userPrompt = `
Here is the candidate's current resume:

[RESUME_START]
${resumeText}
[RESUME_END]

Here is the target job description (if provided):

[JOB_DESCRIPTION_START]
${jobText || "No specific job description was provided."}
[JOB_DESCRIPTION_END]

Your tasks:

1. Rewrite and optimize the entire resume according to your instructions in the system prompt.
2. Make it ATS-safe and recruiter-friendly.
3. If a job description is provided, strongly tailor the resume to that role.
4. Extract an ATS keyword analysis:
   - A list of the most important keywords/skills from the job description.
   - Which of those are present in the optimized resume (matchedKeywords).
   - Which are missing or weakly represented (missingKeywords).
5. Preserve and clean up the header so the optimized resume starts with the candidate's name and contact information (if present).

Return your final answer in the following JSON-like structure only (no extra commentary):

{
  "headline": "...",
  "summary": "...",
  "bullets": ["...", "..."],
  "atsScore": 0-100,
  "matchedKeywords": ["...", "..."],
  "missingKeywords": ["...", "..."],
  "notes": "..."
}
`.trim();

    const completion = await openai.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: OPTIMIZE_SYSTEM_PROMPT },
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

    if (userId) {
      recordAiUsage(userId).catch(() => {});
    }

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
