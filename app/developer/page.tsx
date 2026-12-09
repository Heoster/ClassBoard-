import Link from "next/link";
import { BrandMark, DevelopmentBadge } from "../../components/app/brand";
import { ArrowRight, ArrowUpRight, CaretLeft, Code, Globe, GithubLogo, InstagramLogo, LinkedinLogo, XLogo } from "@phosphor-icons/react/ssr";
import "../product.css";

export const metadata = {
  title: "Meet Heoster | CODEEX Studio",
  description: "Meet Heoster, developer of CODEEX Studio and founder of CODEEX-AI.",
};

const links = [
  { label: "GitHub", handle: "@Heoster", href: "https://github.com/Heoster", icon: GithubLogo },
  { label: "Instagram", handle: "@codeex._.heoster", href: "https://instagram.com/codeex._.heoster", icon: InstagramLogo },
  { label: "LinkedIn", handle: "codeex-heoster", href: "https://www.linkedin.com/in/codeex-heoster/", icon: LinkedinLogo },
  { label: "X / Twitter", handle: "@The_Heoster_", href: "https://x.com/The_Heoster_", icon: XLogo },
  { label: "Portfolio", handle: "heoster.vercel.app", href: "https://heoster.vercel.app/", icon: Globe },
];

export default function DeveloperPage() {
  return (
    <div className="product-page developer-page">
      <header className="product-header"><div className="product-nav product-container">
        <Link href="/dashboard" className="product-brand"><BrandMark /><span>CODEEX <b>Studio</b></span></Link>
        <DevelopmentBadge />
        <div className="product-nav-actions"><Link href="/dashboard" className="product-sign-in">My workspace</Link><Link href="/viewer?local=1" className="product-nav-cta">Open the board <ArrowUpRight size={16} weight="bold" /></Link></div>
      </div></header>
      <main className="product-container developer-main">
        <Link href="/dashboard" className="developer-back"><CaretLeft size={16} /> Back to workspace</Link>
        <section className="developer-hero">
          <div><div className="product-eyebrow"><span /> THE PERSON BEHIND THE BOARD</div><h1>Hi, I’m <em>Heoster.</em></h1><p>Harsh Saini is a full-stack developer, founder of CODEEX-AI and the developer behind CODEEX Studio. He builds accessible tools that help people teach, create and explore ideas.</p><div className="developer-actions"><a className="product-button product-button-dark" href="https://heoster.vercel.app/" target="_blank" rel="noopener noreferrer">Explore his portfolio <ArrowUpRight size={18} /></a><Link className="product-text-link" href="/viewer?local=1">Try CODEEX Studio <ArrowRight size={17} /></Link></div></div>
          <div className="developer-art" aria-hidden="true"><div className="developer-art-top"><span>DEVELOPER / FOUNDER</span><span>✳</span></div><div className="developer-monogram">H<span>.</span></div><div className="developer-art-bottom"><div><strong>HEOSTER</strong><small>BUILDING WITH PURPOSE</small></div><Code size={26} /></div></div>
        </section>
        <section className="developer-connect"><div className="section-intro"><div><div className="product-eyebrow"><span /> FIND HIM ONLINE</div><h2>Let’s stay <em>connected.</em></h2></div><p>Follow Heoster’s work and explore the projects behind CODEEX.</p></div><div className="social-grid">{links.map(({ label, handle, href, icon: Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="social-card"><span className="social-icon"><Icon size={23} /></span><span className="social-name"><strong>{label}</strong><small>{handle}</small></span><ArrowUpRight size={18} /></a>)}</div><p className="developer-source">Profile and social links from <a href="https://github.com/Heoster" target="_blank" rel="noopener noreferrer">Heoster’s public GitHub profile ↗</a>.</p></section>
      </main>
      <footer className="product-footer product-container"><Link href="/dashboard" className="product-brand"><BrandMark /><span>CODEEX <b>Studio</b></span></Link><span>Made for ideas worth sharing.</span><div><Link href="/dashboard">My workspace</Link><Link href="/viewer?local=1">Open the board</Link><a href="https://github.com/Heoster/ClassBoard-" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div></footer>
    </div>
  );
}
