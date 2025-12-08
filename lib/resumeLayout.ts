export type ResumeBlock =
  | { type: "heading"; text: string }
  | { type: "bullet"; text: string }
  | { type: "paragraph"; text: string };

export type ParsedResumeContent = {
  nameLine: string | null;
  headlineLine: string | null;
  contactLine: string | null;
  blocks: ResumeBlock[];
};

function isHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (trimmed.length > 60) return false;
  return trimmed === trimmed.toUpperCase();
}

function isContactLine(line: string): boolean {
  return /(@|linkedin|github|http|www|[0-9]{3}[-.\s][0-9]{3}|☎|phone)/i.test(
    line
  );
}

function isBullet(line: string): boolean {
  return /^(\s*[-*•]\s+)/.test(line);
}

export function parseResumeContent(raw: string): ParsedResumeContent {
  const safe = (raw || "").replace(/\r\n/g, "\n").replace(/\u0000/g, "").trim();
  const lines = safe.split("\n");

  const used = new Set<number>();

  const nextNonEmpty = (startIndex: number) => {
    for (let i = startIndex; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed) {
        return { index: i, text: trimmed };
      }
    }
    return null;
  };

  const first = nextNonEmpty(0);
  const nameLine = first ? first.text : null;
  if (first) used.add(first.index);

  const second = nextNonEmpty(first ? first.index + 1 : 0);
  const headlineLine = second ? second.text : null;
  if (second) used.add(second.index);

  let contactLine: string | null = null;
  const contactCandidate = nextNonEmpty(second ? second.index + 1 : (first ? first.index + 1 : 0));
  if (contactCandidate && isContactLine(contactCandidate.text)) {
    contactLine = contactCandidate.text;
    used.add(contactCandidate.index);
  }

  const blocks: ResumeBlock[] = [];

  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    if (isHeading(trimmed)) {
      blocks.push({ type: "heading", text: trimmed });
    } else if (isBullet(trimmed)) {
      const text = trimmed.replace(/^(\s*[-*•]+\s*)/, "");
      blocks.push({ type: "bullet", text: text || trimmed });
    } else {
      blocks.push({ type: "paragraph", text: trimmed });
    }
  }

  return {
    nameLine,
    headlineLine,
    contactLine,
    blocks,
  };
}
