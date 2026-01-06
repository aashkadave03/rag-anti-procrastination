"use client";

import { useState } from "react";

export default function Page() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function indexPdf() {
    if (!file) {
      setResult({ ok: false, error: "Please choose a PDF first." });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/index-pdf", {
        method: "POST",
        body: form,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setResult({ ok: false, error: data?.error || `HTTP ${res.status}` });
      } else {
        setResult({ ok: true, data });
      }
    } catch (e: any) {
      setResult({ ok: false, error: e?.message || "Unknown error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>PDF Indexer</h1>

      <div style={{ marginTop: 16 }}>
        <input
          type="file"
          accept="application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <button
        onClick={indexPdf}
        disabled={!file || loading}
        style={{
          marginTop: 12,
          padding: "10px 14px",
          borderRadius: 10,
          background: "black",
          color: "white",
          cursor: loading ? "not-allowed" : "pointer",
          opacity: !file || loading ? 0.6 : 1,
        }}
      >
        {loading ? "Indexing..." : "Index PDF"}
      </button>

      {result && (
        <pre
          style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 10,
            background: "#111",
            color: "#ddd",
            overflowX: "auto",
            fontSize: 12,
          }}
        >
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </main>
  );
}
