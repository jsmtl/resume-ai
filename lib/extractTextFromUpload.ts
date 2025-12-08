import mammoth from "mammoth";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdfParse: any = require("pdf-parse/lib/pdf-parse");

export class FileParseError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function inferContentType(fileName: string): string | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) {
    return "application/pdf";
  }
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (lower.endsWith(".txt")) {
    return "text/plain";
  }
  return null;
}

export async function extractPlainTextFromFile(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const fileName = file.name || "";
  let contentType = file.type || inferContentType(fileName) || "";

  if (!contentType) {
    throw new FileParseError("Unsupported or unknown file type.", 400);
  }

  let text = "";

  if (contentType === "application/pdf") {
    try {
      const result = await pdfParse(buffer);
      text = result?.text ?? "";
    } catch (err) {
      throw new FileParseError(
        "We couldn’t extract readable text from this PDF. If it’s scanned or image-based, please export it as DOCX or TXT and upload that instead.",
        422
      );
    }
  } else if (
    contentType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    text = result.value ?? "";
  } else if (contentType === "text/plain") {
    text = buffer.toString("utf-8");
  } else {
    throw new FileParseError(`Unsupported file type: ${contentType}`, 400);
  }

  if (!text.trim()) {
    throw new FileParseError(
      "We couldn’t extract any text from this file. Please double-check the contents.",
      422
    );
  }

  return text;
}
