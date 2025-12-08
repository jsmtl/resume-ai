import { PDFDocument, StandardFonts } from "pdf-lib";
import { parseResumeContent, ResumeBlock } from "@/lib/resumeLayout";

export interface ExportPdfOptions {
  content: string;
  title?: string;
  templateId?: "classic" | "modern";
}

export async function exportResumeToPdf(
  options: ExportPdfOptions
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  if (options.title) {
    pdfDoc.setTitle(options.title);
  }

  const parsed = parseResumeContent(options.content || "");

  let page = pdfDoc.addPage();
  let { width, height } = page.getSize();

  const templateId = options.templateId === "modern" ? "modern" : "classic";
  const isModern = templateId === "modern";

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const baseFontSize = isModern ? 11 : 10.5;
  const headingFontSize = baseFontSize + 1.5;
  const nameFontSize = baseFontSize + 3;
  const lineHeight = baseFontSize * (isModern ? 1.5 : 1.4);
  const margin = 54;
  const maxWidth = width - margin * 2;
  const bulletIndent = 14;

  let y = height - margin;

  const ensureSpace = (needed: number) => {
    if (y < margin + needed) {
      page = pdfDoc.addPage();
      ({ width, height } = page.getSize());
      y = height - margin;
    }
  };

  const wrapText = (
    text: string,
    size: number,
    indent = 0,
    fontRef = fontRegular
  ): string[] => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = "";
    const availableWidth = maxWidth - indent;

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const testWidth = fontRef.widthOfTextAtSize(testLine, size);
      if (testWidth > availableWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  };

  const drawWrappedText = (
    contentLines: string[],
    size: number,
    fontRef = fontRegular,
    indent = 0
  ) => {
    contentLines.forEach((text) => {
      const wrapped = wrapText(text, size, indent, fontRef);
      if (wrapped.length === 0) {
        ensureSpace(lineHeight);
        y -= lineHeight;
        return;
      }
      wrapped.forEach((line) => {
        ensureSpace(lineHeight);
        page.drawText(line, {
          x: margin + indent,
          y,
          size,
          font: fontRef,
        });
        y -= lineHeight;
      });
    });
  };

  const drawHeading = (text: string) => {
    ensureSpace(lineHeight * 1.5);
    y -= lineHeight * (isModern ? 0.4 : 0.3);
    drawWrappedText([text], headingFontSize, fontBold);
    y -= lineHeight * 0.2;
  };

  const drawParagraph = (text: string) => {
    drawWrappedText([text], baseFontSize);
    y -= lineHeight * 0.3;
  };

  const drawBullet = (text: string) => {
    const lines = wrapText(text, baseFontSize, bulletIndent);
    lines.forEach((line, index) => {
      ensureSpace(lineHeight);
      if (index === 0) {
        page.drawText("•", {
          x: margin,
          y,
          size: baseFontSize,
          font: fontRegular,
        });
      }
      page.drawText(line, {
        x: margin + bulletIndent,
        y,
        size: baseFontSize,
        font: fontRegular,
      });
      y -= lineHeight;
    });
    y -= lineHeight * 0.15;
  };

  const drawBlock = (block: ResumeBlock) => {
    if (block.type === "heading") {
      drawHeading(block.text);
    } else if (block.type === "bullet") {
      drawBullet(block.text);
    } else {
      drawParagraph(block.text);
    }
  };

  const headerSpacing = lineHeight * (isModern ? 0.5 : 0.4);

  const safeName = parsed.nameLine || "Resume";
  drawWrappedText([safeName], nameFontSize, fontBold);
  y -= headerSpacing;

  if (parsed.headlineLine) {
    drawWrappedText([parsed.headlineLine], headingFontSize, fontBold);
    y -= headerSpacing;
  }

  if (parsed.contactLine) {
    drawWrappedText([parsed.contactLine], baseFontSize - 0.5);
    y -= lineHeight * 0.5;
  }

  y -= lineHeight * 0.4;

  if (parsed.blocks.length === 0) {
    drawParagraph(" ");
  } else {
    parsed.blocks.forEach(drawBlock);
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
