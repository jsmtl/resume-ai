import { Document, Packer, Paragraph, TextRun } from "docx";
import { parseResumeContent, ResumeBlock } from "@/lib/resumeLayout";

export type ExportPayload = {
  optimizedResumeText: string;
  jobTitle?: string | null;
  atsScore?: number | null;
  matchedKeywords?: string[];
  missingKeywords?: string[];
  watermarkText?: string | null;
  templateId?: "classic" | "modern";
};

function buildTextOutput(payload: ExportPayload): string {
  const pieces: string[] = [];
  if (payload.watermarkText) {
    pieces.push(
      `[${payload.watermarkText}]`,
      "",
      "----------------------------------------",
      ""
    );
  }
  pieces.push(payload.optimizedResumeText || "");
  return pieces.join("\n");
}

export async function generatePdfBuffer(
  payload: ExportPayload
): Promise<Uint8Array> {
  const text = buildTextOutput(payload);
  return new TextEncoder().encode(text);
}

export async function generateDocxBuffer(
  payload: ExportPayload
): Promise<Buffer> {
  const text = buildTextOutput(payload);
  return exportResumeToDocx(text, payload.templateId);
}

export async function exportResumeToDocx(
  content: string,
  templateId: "classic" | "modern" = "classic"
): Promise<Buffer> {
  const { nameLine, headlineLine, contactLine, blocks } =
    parseResumeContent(content || "");

  const font = templateId === "modern" ? "Arial" : "Times New Roman";
  const baseFontSize = templateId === "modern" ? 22 : 21; // half-points
  const headingFontSize = baseFontSize + 2;
  const nameFontSize = baseFontSize + 6;

  const headerSpacing = templateId === "modern" ? 150 : 120;
  const sectionSpacingBefore = templateId === "modern" ? 360 : 320;
  const sectionSpacingAfter = 100;
  const paragraphSpacing = templateId === "modern" ? 80 : 60;
  const bulletSpacing = templateId === "modern" ? 60 : 40;

  const paragraphs: Paragraph[] = [];

  const safeName = nameLine || "Resume";
  paragraphs.push(
    new Paragraph({
      spacing: { after: headerSpacing },
      children: [
        new TextRun({
          text: safeName,
          font,
          size: nameFontSize,
          bold: true,
        }),
      ],
    })
  );

  if (headlineLine) {
    paragraphs.push(
      new Paragraph({
        spacing: { after: headerSpacing / 2 },
        children: [
          new TextRun({
            text: headlineLine,
            font,
            size: headingFontSize,
            bold: true,
          }),
        ],
      })
    );
  }

  if (contactLine) {
    paragraphs.push(
      new Paragraph({
        spacing: { after: headerSpacing },
        children: [
          new TextRun({
            text: contactLine,
            font,
            size: baseFontSize - 2,
          }),
        ],
      })
    );
  }

  const toHeadingParagraph = (text: string) =>
    new Paragraph({
      spacing: { before: sectionSpacingBefore, after: sectionSpacingAfter },
      children: [
        new TextRun({
          text,
          font,
          size: headingFontSize,
          bold: true,
          caps: true,
        }),
      ],
    });

  const toParagraph = (text: string) =>
    new Paragraph({
      spacing: { before: paragraphSpacing, after: paragraphSpacing },
      children: [
        new TextRun({
          text,
          font,
          size: baseFontSize,
        }),
      ],
    });

  const toBullet = (text: string) =>
    new Paragraph({
      bullet: { level: 0 },
      spacing: { before: bulletSpacing / 2, after: bulletSpacing / 2 },
      children: [
        new TextRun({
          text,
          font,
          size: baseFontSize,
        }),
      ],
    });

  if (blocks.length === 0) {
    paragraphs.push(toParagraph(" "));
  } else {
    blocks.forEach((block, index) => {
      if (block.type === "heading") {
        paragraphs.push(toHeadingParagraph(block.text));
      } else if (block.type === "bullet") {
        paragraphs.push(toBullet(block.text));
      } else {
        const prev = blocks[index - 1];
        const spacing =
          prev && prev.type === "heading"
            ? { before: paragraphSpacing / 2, after: paragraphSpacing }
            : undefined;
        paragraphs.push(
          new Paragraph({
            spacing: spacing ?? { before: paragraphSpacing, after: paragraphSpacing },
            children: [
              new TextRun({
                text: block.text,
                font,
                size: baseFontSize,
              }),
            ],
          })
        );
      }
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              bottom: 720,
              left: 720,
              right: 720,
            },
          },
        },
        children: paragraphs,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
}
