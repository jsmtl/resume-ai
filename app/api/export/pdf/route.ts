import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  recordDownloadEvent,
  countDownloadsForUserThisMonth,
} from "@/lib/db/usage";
import { isResumeUnlocked } from "@/lib/db/unlocks";
import { exportResumeToPdf } from "@/lib/exportResumePdf";

type ExportRequestBody = {
  optimizedResumeText: string;
  resumeText?: string | null;
  jobTitle?: string | null;
  atsScore?: number | null;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  resumeHash?: string | null;
  templateId?: "classic" | "modern";
};

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || !(session as any).dbUser?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isDev = process.env.NODE_ENV === "development";
  const userId = (session as any).dbUser.id as string;
  const dbUser = (session as any).dbUser as
    | {
        id: string;
        plan?: "free" | "unlimited" | "pro";
        unlimited_active?: boolean;
        pro_lifetime?: boolean;
      }
    | undefined;

  const plan = dbUser?.plan ?? "free";
  const unlimitedActive = Boolean(dbUser?.unlimited_active);
  const proLifetime = Boolean(dbUser?.pro_lifetime);

  const isUnlimited =
    plan === "unlimited" ||
    unlimitedActive ||
    proLifetime ||
    plan === "pro";

  if (!isDev) {
    if (!isUnlimited) {
      const downloadsThisMonth = await countDownloadsForUserThisMonth(userId);
      if (downloadsThisMonth >= 5) {
        return NextResponse.json(
          {
            error: "FREE_PLAN_DOWNLOAD_LIMIT_REACHED",
            message:
              "You’ve used your 5 free downloads this month. Upgrade to Unlimited to keep downloading clean PDFs and Word files.",
          },
          { status: 403 }
        );
      }
    }
  } else {
    console.log("DEV MODE: Skipping download limits");
  }

  let body: ExportRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const resumeHash = body.resumeHash ?? null;
  const requestedTemplate =
    body.templateId === "modern" ? "modern" : "classic";

  let shouldWatermark = true;
  if (isUnlimited) {
    shouldWatermark = false;
  } else if (resumeHash) {
    const unlocked = await isResumeUnlocked(userId, resumeHash);
    if (unlocked) {
      shouldWatermark = false;
    }
  }

  const baseContent =
    body.optimizedResumeText && body.optimizedResumeText.trim().length > 0
      ? body.optimizedResumeText
      : body.resumeText && body.resumeText.trim().length > 0
      ? body.resumeText
      : "";

  const watermarkText = shouldWatermark
    ? "Free Plan export from ResumeSignal — upgrade or unlock this resume to remove this watermark."
    : null;

  const fullContent = watermarkText
    ? `[${watermarkText}]\n\n${baseContent}`
    : baseContent;

  const pdfBuffer = await exportResumeToPdf({
    content: fullContent,
    title: "Resume",
    templateId: requestedTemplate,
  });

  if (!pdfBuffer || pdfBuffer.length === 0) {
    console.error("exportResumeToPdf returned empty buffer");
    return NextResponse.json(
      { error: "PDF_BUFFER_EMPTY" },
      { status: 500 }
    );
  }

  recordDownloadEvent(userId, resumeHash, "pdf").catch(() => {});

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="resume.pdf"',
      "Content-Length": pdfBuffer.length.toString(),
      "Cache-Control": "no-store",
    },
  });
}
