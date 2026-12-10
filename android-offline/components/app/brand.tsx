/** Shared visual identity and honest preview status across public and app pages. */
export function BrandMark({ className = "" }: { className?: string }) {
  return <img src="/images/codeex-logo.png" alt="" aria-hidden="true" className={`codeex-mark ${className}`} />;
}

export function DevelopmentBadge() {
  return <span className="development-badge">Still in development</span>;
}
