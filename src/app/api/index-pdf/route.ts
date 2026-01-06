import { NextResponse } from "next/server";
import OpenAI from "openai";
import { supabaseServer } from "@/lib/supabaseServer";
import { chunkTextSemantic, type Chunk } from "@/lib/chunk";

export const runtime = "nodejs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export async function POST(req: Request) {
  console.log("HIT /api/index-pdf");
  try {
    // Polyfill DOMMatrix for pdf-parse/pdfjs-dist
    if (typeof globalThis.DOMMatrix === "undefined") {
      const { DOMMatrix } = await import("dommatrix");
      globalThis.DOMMatrix = DOMMatrix as any;
    }

    // Dynamically load pdf-parse to avoid bundler issues
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse");

    const form = await req.formData();
    const file = form.get("file") as File | null;

    const userId = "demo-user";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const parsed = await pdfParse(bytes);
    const text = (parsed.text || "").trim();

    if (!text) {
      return NextResponse.json({ error: "No text found in PDF" }, { status: 400 });
    }

    const title = file.name;

    const { data: docRow, error: docErr } = await supabaseServer
      .from("rag_documents")
      .insert({ user_id: userId, title })
      .select()
      .single();

    if (docErr) {
      return NextResponse.json({ error: docErr.message }, { status: 500 });
    }

    const chunks = chunkTextSemantic(text, 1);

    const emb = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: chunks.map((c: Chunk) => c.content),
    });

    const rows = chunks.map((c: Chunk, i: number) => ({
      document_id: docRow.id,
      user_id: userId,
      source: title,
      page: 1,
      content: c.content,
      embedding: emb.data[i].embedding,
    }));

    const { error: chunkErr } = await supabaseServer
      .from("rag_chunks")
      .insert(rows);

    if (chunkErr) {
      return NextResponse.json({ error: chunkErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      chunksIndexed: rows.length,
    });
  } catch (e: any) {
    console.error("Error in /api/index-pdf:", e);
    console.error("Error message:", e?.message);
    console.error("Error stack:", e?.stack);
    return NextResponse.json(
      { error: e?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}
