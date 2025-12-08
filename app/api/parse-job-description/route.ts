import { NextRequest, NextResponse } from "next/server";
import {
  extractPlainTextFromFile,
  FileParseError,
} from "@/lib/extractTextFromUpload";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded." },
        { status: 400 }
      );
    }

    try {
      const text = await extractPlainTextFromFile(file);
      return NextResponse.json({ text });
    } catch (err) {
      if (err instanceof FileParseError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      console.error("parse-job-description parse error:", err);
      return NextResponse.json(
        { error: "Something went wrong while parsing the job description." },
        { status: 500 }
      );
    }
  } catch (err) {
    console.error("parse-job-description unexpected error:", err);
    return NextResponse.json(
      { error: "Unexpected error while parsing the job description." },
      { status: 500 }
    );
  }
}
