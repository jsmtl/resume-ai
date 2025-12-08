import { NextRequest, NextResponse } from "next/server";
import { extractPlainTextFromFile, FileParseError } from "@/lib/extractTextFromUpload";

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

    let text: string;
    try {
      text = await extractPlainTextFromFile(file);
    } catch (err) {
      if (err instanceof FileParseError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      console.error("parse-resume unexpected parse error:", err);
      return NextResponse.json(
        { error: "Something went wrong while parsing the file." },
        { status: 500 }
      );
    }

    return NextResponse.json({ text });
  } catch (err) {
    console.error("parse-resume unexpected error:", err);
    return NextResponse.json(
      { error: "Something went wrong while parsing the file." },
      { status: 500 }
    );
  }
}
