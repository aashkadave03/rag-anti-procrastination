export type Chunk = { content: string; meta: { page?: number } };

function splitSentences(text: string) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/);
}

export function chunkTextSemantic(
  text: string,
  page: number,
  maxChars = 1800,
  overlapChars = 250
): Chunk[] {
  const chunks: Chunk[] = [];
  const sentences = splitSentences(text);
  let buf = "";

  for (const s of sentences) {
    const next = (buf + " " + s).trim();
    if (next.length <= maxChars) {
      buf = next;
      continue;
    }

    if (buf.length) {
      chunks.push({ content: buf, meta: { page } });
      const tail = overlapChars > 0 ? buf.slice(-overlapChars) : "";
      buf = (tail + " " + s).trim();
    } else {
      for (let i = 0; i < s.length; i += maxChars) {
        chunks.push({ content: s.slice(i, i + maxChars), meta: { page } });
      }
      buf = "";
    }
  }

  if (buf.length) chunks.push({ content: buf, meta: { page } });
  return chunks;
}
