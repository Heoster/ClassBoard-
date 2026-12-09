import Link from "next/link";
import { BrandMark, DevelopmentBadge } from "../../components/app/brand";
import { CaretLeft, Files } from "@phosphor-icons/react/ssr";
import { DocumentUpload } from "../../components/upload/document-upload";

export default function UploadPage() {
  return (
    <main className="centered-shell" style={{ maxWidth: "560px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
        <Link href="/" className="btn btn-ghost" style={{ paddingLeft: "0.5rem" }}>
          <CaretLeft size={18} aria-hidden="true" /> Home
        </Link>
        <Link href="/documents" className="btn btn-ghost">
          <Files size={18} aria-hidden="true" /> Library
        </Link>
      </div>
      <div className="app-page-brand"><BrandMark /><strong>CODEEX Studio</strong><DevelopmentBadge /></div>
      <div className="stack">
        <h1>Add a PDF</h1>
        <p className="muted">Save a lesson to your account and open it on the board from any signed-in device.</p>
      </div>
      <DocumentUpload />
      <div className="card" style={{ padding: "1rem", display: "grid", gap: "0.75rem", marginTop: "1rem" }}>
        <strong>Prefer not to upload?</strong>
        <p className="muted">Open a PDF directly on this device. Export your work before leaving.</p>
        <Link href="/viewer?local=1" className="btn btn-secondary">Open a local PDF</Link>
      </div>
      <p className="helper">PDF files up to 50 MB. Your file is stored privately in your classroom workspace.</p>
    </main>
  );
}
