import Link from "next/link";
import { BrandMark, DevelopmentBadge } from "../components/app/brand";
import {
  ArrowRight, ArrowUpRight, CheckCircle, CloudSlash, Cursor, DownloadSimple, FilePdf,
  Highlighter, PenNib, PencilSimple, Presentation, Shapes, TextT,
} from "@phosphor-icons/react/ssr";
import { installedAppEntryScript } from "../lib/device/app-entry";
import "./product.css";

const features = [
  { icon: PencilSimple, number: "01", title: "Make your point.", text: "Write naturally with pens, calligraphy and highlighters. Circle the details that matter." },
  { icon: Shapes, number: "02", title: "Bring ideas to life.", text: "Add shapes, text and images to turn a static page into a conversation." },
  { icon: Presentation, number: "03", title: "Own the room.", text: "Present on the big screen, move between pages and keep everyone focused on the lesson." },
];

/** A visual illustration of the board, not an interactive viewer. */
function BoardPreview() {
  return (
    <div className="product-preview" aria-label="Illustration of a PDF lesson with handwritten annotations">
      <div className="preview-top"><span className="preview-dots"><i /><i /><i /></span><span>Today’s lesson.pdf</span><span className="preview-live"><i /> BOARD READY</span></div>
      <div className="preview-workspace">
        <div className="preview-sidebar"><span className="preview-sidebar-label">PAGES</span><div className="preview-thumb active"><span /><i /><i /></div><div className="preview-thumb"><span /><i /><i /></div><div className="preview-thumb"><span /><i /><i /></div></div>
        <div className="preview-canvas">
          <div className="preview-slide">
            <div className="slide-kicker">SCIENCE · LESSON 04</div>
            <div className="slide-heading">Every idea<br /><em>starts somewhere.</em></div>
            <div className="slide-sub">Let’s explore how things grow.</div>
            <div className="preview-diagram" aria-hidden="true">
              <svg viewBox="0 0 300 150" fill="none">
                <path d="M80 127 C80 100 84 75 101 43 M83 108 C68 91 53 88 43 91 C48 109 61 116 83 112 M89 85 C104 61 122 61 133 64 C127 82 111 91 89 90" stroke="#727c80" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M42 128 C78 132 112 132 145 128" stroke="#8ab8ef" strokeWidth="4" strokeLinecap="round" />
                <path d="M171 64 C189 36 240 27 264 45 C282 59 280 99 255 115 C233 130 189 128 174 110 C161 94 162 78 171 64Z" stroke="#3b82c4" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M172 120 C156 131 146 134 137 134" stroke="#3b82c4" strokeWidth="3" strokeLinecap="round" />
                <path d="M142 129 L136 134 L143 137" stroke="#3b82c4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Let’s look closer!</span>
            </div>
            <div className="slide-bottom"><span>CLASS NOTES</span><span>01 / 08</span></div>
          </div>
          <div className="preview-tools" aria-hidden="true"><Cursor size={17} /><span className="active"><PencilSimple size={17} /></span><Highlighter size={17} /><Shapes size={17} /><TextT size={17} /><span className="preview-color" /></div>
        </div>
      </div>
      <div className="preview-caption"><span><i /> YOUR SPACE TO CREATE</span><span>Built for the way you teach</span></div>
    </div>
  );
}

export default function ProductPage() {
  return (
    <>
    {/* Installed apps start in the board rather than showing the marketing page. */}
    <script dangerouslySetInnerHTML={{ __html: installedAppEntryScript }} />
    <div className="product-page">
      <header className="product-header">
        <div className="product-nav product-container">
          <Link href="/" className="product-brand" aria-label="CODEEX Studio home"><BrandMark /><span>CODEEX <b>Studio</b></span></Link>
          <DevelopmentBadge />
          <nav className="product-nav-links" aria-label="Product navigation"><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#audiences">Who it’s for</a><Link href="/developer">Developer</Link></nav>
          <div className="product-nav-actions"><Link href="/dashboard" className="product-sign-in">My workspace</Link><Link href="/viewer?local=1" className="product-nav-cta">Open the board <ArrowUpRight size={16} weight="bold" /></Link></div>
        </div>
      </header>

      <main>
        <section className="product-hero product-container">
          <div className="hero-copy">
            <div className="product-eyebrow"><span /> SMARTBOARD SOFTWARE FOR EVERY SPACE</div>
            <h1>A smarter board. <em>Without the big price tag.</em></h1>
            <p>Turn the device you already have into a space to teach, sketch and present. CODEEX Studio helps you bring smartboard-style lessons to your classroom without buying a dedicated smartboard.</p>
            <div className="hero-actions"><Link href="/viewer?local=1" className="product-button product-button-dark">Open a PDF locally <ArrowRight size={19} /></Link><a href="#how-it-works" className="product-text-link">See how it works <span>↓</span></a></div>
            <div className="hero-note"><CheckCircle size={17} weight="fill" /> No account needed <span /> <CheckCircle size={17} weight="fill" /> No upload required</div>
          </div>
          <div className="hero-art"><div className="hero-art-label"><span>THE INTERACTIVE BOARD</span><span>01 — 03</span></div><BoardPreview /><div className="hero-art-foot"><span>MADE FOR CURIOUS MINDS</span><span>✳</span></div></div>
        </section>

        <div className="product-proof"><div className="product-container"><span>YOUR IDEAS, YOUR WAY</span><div><PenNib size={18} /> Write naturally</div><div><FilePdf size={18} /> Work with PDFs</div><div><CloudSlash size={18} /> Open locally</div><div><DownloadSimple size={18} /> Export your work</div></div></div>

        <section className="product-features product-container" id="features">
          <div className="section-intro"><div><div className="product-eyebrow"><span /> THOUGHTFULLY SIMPLE</div><h2>Less setup.<br /><em>More lightbulb moments.</em></h2></div><p>From the first idea to the final slide, CODEEX Studio gives you room to teach your way.</p></div>
          <div className="feature-grid">{features.map(({ icon: Icon, number, title, text }) => <article className="feature-card" key={number}><div className="feature-top"><span className="feature-icon"><Icon size={24} weight="light" /></span><span>{number} / 03</span></div><h3>{title}</h3><p>{text}</p><span className="feature-line" /></article>)}</div>
        </section>

        <section className="product-audiences product-container" id="audiences">
          <div className="section-intro"><div><div className="product-eyebrow"><span /> A BOARD FOR EVERY IDEA</div><h2>Made for the way <em>you share.</em></h2></div><p>From classrooms to meeting rooms, give your ideas a place to grow.</p></div>
          <div className="audience-grid">
            <article><span>01 / TEACHERS & SCHOOLS</span><h3>Make lessons interactive.</h3><p>Explain concepts, annotate worksheets and present on an existing classroom screen or projector.</p></article>
            <article><span>02 / TUTORS & STUDENTS</span><h3>Work through it together.</h3><p>Sketch solutions, mark up study notes and export a PDF to review later.</p></article>
            <article><span>03 / TRAINERS & TEAMS</span><h3>Put ideas on the board.</h3><p>Walk through a proposal, lead a workshop or brainstorm on a blank canvas.</p></article>
            <article><span>04 / COMMUNITY & HOME</span><h3>Share what you know.</h3><p>Present a club activity, practice a lesson at home or explain an idea to a group.</p></article>
          </div>
          <p className="hardware-note">Use an existing laptop, tablet, display or projector. Drawing directly on a display requires compatible touch or pen hardware; mouse and touchpad work too.</p>
        </section>

        <section className="product-story product-container" id="about">
          <div className="story-image"><img src="/images/classroom-board.jpg" alt="A teacher and students learning together at an interactive display" /><span className="story-image-label">MADE FOR MOMENTS THAT MATTER</span></div>
          <div className="story-copy"><div className="product-eyebrow"><span /> MADE FOR EDUCATORS</div><h2>Good teaching is<br /><em>the real superpower.</em></h2><p>Technology should make space for connection, not get in its way. Whether you’re teaching a class or sharing an idea, keep the focus where it belongs.</p><blockquote className="teacher-quote"><span>For teachers</span><p>A teacher can build a nation or destroy it.</p></blockquote><Link href="/viewer?local=1" className="product-text-link">Take it for a spin <ArrowUpRight size={18} /></Link><div className="story-signature"><span>✳</span><div><strong>Designed for the classroom.</strong><small>Ready wherever ideas happen.</small></div></div></div>
        </section>

        <section className="product-steps" id="how-it-works"><div className="product-container"><div className="section-intro"><div><div className="product-eyebrow"><span /> AS EASY AS 1, 2, 3</div><h2>Ready when <em>you are.</em></h2></div><p>No complicated setup. Just open your lesson and get straight to the good stuff.</p></div><div className="steps-grid"><div><span>01</span><h3>Open a PDF</h3><p>Choose a file from your device. It stays local unless you choose cloud upload.</p></div><div><span>02</span><h3>Make your mark</h3><p>Draw, highlight, add shapes and present your ideas on the board.</p></div><div><span>03</span><h3>Take it with you</h3><p>Export your annotated PDF before leaving to keep your local work.</p></div></div></div></section>

        <section className="product-final product-container"><div className="final-inner"><div><div className="product-eyebrow"><span /> LET’S GET STARTED</div><h2>Make the next lesson<br /><em>one to remember.</em></h2><p>Your ideas are ready for a bigger canvas.</p></div><Link href="/viewer?local=1" className="product-button product-button-light">Open the board <ArrowRight size={19} /></Link><span className="final-spark" aria-hidden="true">✳</span></div></section>
      </main>

      <footer className="product-footer product-container"><Link href="/" className="product-brand"><BrandMark /><span>CODEEX <b>Studio</b></span></Link><span>Made for ideas worth sharing.</span><div><Link href="/dashboard">My workspace</Link><Link href="/developer">Meet the developer</Link><Link href="/download">Android app</Link><a href="https://github.com/Heoster/ClassBoard-" target="_blank" rel="noreferrer">GitHub ↗</a></div></footer>
    </div>
    </>
  );
}
