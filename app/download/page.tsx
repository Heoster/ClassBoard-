import Link from "next/link";
import { BrandMark, DevelopmentBadge } from "../../components/app/brand";
import { CaretLeft, DeviceMobile } from "@phosphor-icons/react/ssr";

export const metadata = {
  title: "CODEEX Studio on Android",
  description: "Use CODEEX Studio in a browser on your Android device.",
};

export default function DownloadPage() {
  return (
    <main className="centered-shell" style={{ maxWidth: "520px" }}>
      <Link href="/" className="btn btn-ghost" style={{ justifySelf: "start", paddingLeft: "0.5rem" }}><CaretLeft size={18} aria-hidden="true" /> Back</Link>
      <div className="brand-lockup"><BrandMark /><div><strong>CODEEX Studio</strong><small>Android devices</small><DevelopmentBadge /></div></div>
      <div className="stack">
        <h1>Use CODEEX Studio on Android</h1>
        <p className="muted">Open the board in your browser to annotate PDFs and present from your device.</p>
      </div>
      <div className="notice"><DeviceMobile size={20} aria-hidden="true" /><span>A verified Android APK is not available yet. The older package is not offered as a current release.</span></div>
      <Link href="/viewer?local=1" className="btn btn-primary btn-block">Open the board</Link>
      <p className="helper">Local work is temporary. Export your annotated PDF before leaving or refreshing.</p>
    </main>
  );
}
