"use client";

import React, { useState } from "react";

export default function Home() {
  const [resumeText, setResumeText] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);

    try {
      // Fast path for plain text
      if (file.type === "text/plain") {
        const txt = await file.text();
        setResumeText(txt);
        setUploadError(null);
        return;
      }

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setResumeText("");
        setUploadError(
          typeof data?.error === "string"
            ? data.error
            : "We couldn’t read that file. Try another PDF, DOCX, or TXT."
        );
        return;
      }

      const text = (data?.text ?? "") as string;

      if (!text.trim()) {
        setResumeText("");
        setUploadError(
          "We couldn’t extract any readable text from that file. Please try another version."
        );
        return;
      }

      setResumeText(text);
      setUploadError(null);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadError(
        "Something went wrong while uploading. Please try again in a moment."
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex justify-center py-10">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-sm p-6 space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          Resume text extractor (clean build)
        </h1>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Paste your resume text
          </label>
          <textarea
            className="w-full min-h-[220px] rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
            placeholder="Paste your current resume here..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Or upload a file (.txt, .pdf, .docx)
          </label>
          <input
            type="file"
            accept=".txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          {isUploading && (
            <p className="text-xs text-slate-500">
              Uploading and reading your file…
            </p>
          )}
          {uploadError && (
            <p className="text-xs text-red-600">{uploadError}</p>
          )}
          {!uploadError && !isUploading && (
            <p className="text-xs text-slate-500">
              Tip: PDFs and DOCX with selectable text will work best. Scanned
              image-resumes may not be readable.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
