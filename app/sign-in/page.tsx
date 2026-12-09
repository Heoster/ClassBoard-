import Link from "next/link";
import { BrandMark, DevelopmentBadge } from "../../components/app/brand";
import { CaretLeft, DownloadSimple, DeviceMobile } from "@phosphor-icons/react/ssr";
import { SignInPanel } from "../../components/auth/sign-in-panel";

export default function SignInPage() {
  return (
    <main className="centered-shell" style={{ maxWidth: "440px" }}>
      <div className="app-page-brand"><BrandMark /><strong>CODEEX Studio</strong><DevelopmentBadge /></div>
      <div className="stack" style={{ gap: "0.25rem" }}>
        <h1>Sign in</h1>
        <p className="muted">Sign in to access your dashboard and cloud library, or use the board without an account.</p>
      </div>
      <SignInPanel />
      <div className="card" style={{ padding: "1rem", marginTop: "1.25rem", display: "grid", gap: "0.75rem" }}>
        <strong>Use without signing in</strong>
        <p className="muted">Open a PDF on this device without uploading it. Export your work before leaving.</p>
        <Link href="/viewer?local=1" className="btn btn-secondary btn-block">Open a local PDF</Link>
      </div>

      {/* Download App — available without login */}
      <div className="card" style={{ padding: "1rem", marginTop: "1.25rem", display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <span className="icon-badge" aria-hidden="true"><DeviceMobile size={22} /></span>
          <div style={{ display: "grid" }}>
            <strong style={{ fontSize: "0.95rem" }}>Get the Android app</strong>
            <span className="muted" style={{ fontSize: "0.85rem" }}>Install on your phone or tablet — no login required</span>
          </div>
        </div>
        <Link href="/download" className="btn btn-secondary btn-block">
          <DownloadSimple size={18} aria-hidden="true" /> Download APK
        </Link>
        <a href="/CODEEX-STUDIO.apk" download="CODEEX-STUDIO.apk" className="btn btn-ghost btn-block" style={{ minHeight: "44px" }}>
          Direct APK link
        </a>
      </div>
    </main>
  );
}
