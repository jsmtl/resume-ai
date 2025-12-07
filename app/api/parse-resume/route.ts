import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { createRequire } from "module";

export const runtime = "nodejs";

// ✅ Use the CommonJS build that exports a function
const require = createRequire(import.meta.url);
const pdfParse: any = require("pdf-parse/lib/pdf-parse");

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

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const fileName = file.name || "";
    let contentType = file.type || "";

    // Infer type if missing
    if (!contentType) {
      const lower = fileName.toLowerCase();
      if (lower.endsWith(".pdf")) {
        contentType = "application/pdf";
      } else if (lower.endsWith(".docx")) {
        contentType =
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      } else if (lower.endsWith(".txt")) {
        contentType = "text/plain";
      }
    }

    console.log("[parse-resume] upload", {
      name: fileName,
      type: contentType,
      size: buffer.length,
    });

    let text = "";

    // ✅ PDF
    if (contentType === "application/pdf") {
      try {
        console.log("[parse-resume] pdfParse typeof =", typeof pdfParse);
        const result = await pdfParse(buffer);
        text = result?.text ?? "";
      } catch (err) {
        console.error("pdf-parse error:", err);
        return NextResponse.json(
          {
            error:
              "We couldn’t extract readable text from this PDF. If it’s scanned or image-based, please export it as DOCX or TXT and upload that instead.",
          },
          { status: 422 }
        );
      }

      if (!text.trim()) {
        return NextResponse.json(
          {
            error:
              "We couldn’t extract readable text from this PDF. If it’s scanned or image-based, please export it as DOCX or TXT and upload that instead.",
          },
          { status: 422 }
        );
      }
    }

    // ✅ DOCX
    else if (
      contentType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value ?? "";

      if (!text.trim()) {
        return NextResponse.json(
          {
            error:
              "We couldn’t extract text from this DOCX file. Please make sure it contains selectable text.",
          },
          { status: 422 }
        );
      }
    }

    // ✅ TXT
    else if (contentType === "text/plain") {
      text = buffer.toString("utf-8");

      if (!text.trim()) {
        return NextResponse.json(
          {
            error:
              "We couldn’t extract any text from this file. Please double-check the contents.",
          },
          { status: 422 }
        );
      }
    }

    // ❌ Unsupported
    else {
      return NextResponse.json(
        { error: `Unsupported file type: ${contentType}` },
        { status: 400 }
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
