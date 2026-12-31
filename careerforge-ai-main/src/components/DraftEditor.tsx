import { useState } from "react";
import { useToast } from "./ui";

async function download(text: string) {
  const { zipSync, strToU8 } = await import("fflate");
  const lines = text
    .split("\n")
    .map((line) => {
      const p = document.createElement("span");
      p.textContent = line;
      return '<w:p><w:r><w:t xml:space="preserve">' + p.innerHTML + "</w:t></w:r></w:p>";
    })
    .join("");
  const file = zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        lines +
        "</w:body></w:document>",
    ),
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(file)], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
  );
  a.download = "CareerForge-draft.docx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function DraftEditor({ initial, save }: { initial: string; save: (text: string) => Promise<void> }) {
  const [text, setText] = useState(initial);
  const toast = useToast();
  return (
    <div className="form">
      <label className="field">
        Edit draft · verify all claims before sharing
        <textarea
          className="input"
          rows={12}
          maxLength={20000}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="doc-actions">
        <button
          className="btn btn-primary"
          disabled={!text.trim() || initial === text}
          onClick={() =>
            save(text)
              .then(() => toast.success("Saved"))
              .catch(() => toast.error("Unable to save. Check the resume version."))
          }
        >
          Save edits
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => download(text).catch(() => toast.error("Export failed"))}
        >
          DOCX
        </button>
        <button className="btn btn-secondary" onClick={() => window.print()}>
          Print / Save PDF
        </button>
      </div>
      <div className="print-copy">{text}</div>
    </div>
  );
}
