import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import "./Home.css";

const tools = [
  {
    to: "/studio",
    title: "Studio Brainstorm",
    text: "Bring your brief. Explore concepts, references, and your next design move.",
    action: "Open studio",
    image: "/model-vault.webp",
    alt: "Timber study model of a ribbed barrel vault with a scale figure inside",
  },
  {
    to: "/learning",
    title: "Chat with a Tutor",
    text: "Ask a question, work through a topic, and develop your understanding.",
    action: "Start learning",
    image: "/model-screen.webp",
    alt: "Timber study model of a curved screen of fins around a small courtyard",
  },
  {
    to: "/profile",
    title: "Your Profile",
    text: "Your textbooks, appearance, and account settings, together in one place.",
    action: "Open profile",
    image: "/model-terrace.webp",
    alt: "Museum board study model of a stepped terrace building with a pergola and tree on top",
  },
];

const steps = [
  { title: "Understand", text: "Read the brief. Find the questions worth asking." },
  { title: "Explore", text: "Compare ideas through space, light, movement, and form." },
  { title: "Develop", text: "Reflect, refine, and prepare to share your thinking." },
];

export default function Home() {
  const { user, loading, setShowSignIn } = useAuth();
  return <main className="hm">
    <header className="hm-nav" data-hm-nav>
      <Link to="/" className="hm-brand">AI Tutor</Link>
      <nav className="hm-nav-links" aria-label="Home navigation">
        <Link to="/studio" className="hm-link">Workspace</Link>
        <Link to="/learning" className="hm-link">Chat with a Tutor</Link>
        {user
          ? <Link className="hm-link" to="/profile">My profile</Link>
          : <button type="button" className="hm-link" disabled={loading} onClick={() => setShowSignIn(true)}>Sign in</button>}
      </nav>
    </header>

    <section className="hm-hero" aria-labelledby="hm-title">
      <h1 id="hm-title" className="hm-title" data-reveal="lines">
        <span className="hm-line"><span>A space</span></span>
        <span className="hm-line"><em>for your</em></span>
        <span className="hm-line"><span>next idea.</span></span>
      </h1>
      <div className="hm-hero-copy" data-reveal>
        <p>Explore, question, and develop. Your studio companion, from the first sketch.</p>
        <div className="hm-actions">
          <Link to="/studio" className="hm-button">Enter the studio</Link>
          <Link to="/learning" className="hm-link">{user ? "Continue learning" : "Chat with a Tutor"}</Link>
        </div>
        {!loading && user && <p className="hm-welcome">Welcome back, {user.isAnonymous ? "Guest" : user.displayName || user.email}.</p>}
      </div>
    </section>

    <figure className="hm-feature" data-reveal="clip">
      <div className="hm-feature-frame">
        <img
          src="/hero-ring-pavilion.webp"
          srcSet="/hero-ring-pavilion-1200.webp 1200w, /hero-ring-pavilion.webp 2400w"
          sizes="(max-width: 600px) 210vw, 96vw"
          width="2400"
          height="1600"
          alt="Timber study model of a ring-shaped pavilion around a stepped courtyard with a tree"
          data-parallax="0.14"
        />
      </div>
    </figure>

    <section className="hm-intro" aria-labelledby="hm-intro-title">
      <h2 id="hm-intro-title" data-reveal>Your process. <em>Room to grow.</em></h2>
      <p className="hm-intro-text" data-reveal>A place to collect ideas, build understanding, and keep moving.</p>
    </section>

    <section className="hm-tools" aria-label="Tools">
      {tools.map(tool => <article className="hm-tool" key={tool.to}>
        <div className="hm-tool-media" data-reveal="clip">
          <img src={tool.image} alt={tool.alt} loading="lazy" />
        </div>
        <div className="hm-tool-text" data-reveal>
          <h3>{tool.title}</h3>
          <p>{tool.text}</p>
          <Link to={tool.to} className="hm-button hm-button--outline">{tool.action}</Link>
        </div>
      </article>)}
    </section>

    <section className="hm-process" aria-labelledby="hm-process-title">
      <h2 id="hm-process-title" data-reveal>From a starting point. <em>To a point of view.</em></h2>
      <ol>
        {steps.map((step, i) => <li key={step.title} data-reveal style={{ "--reveal-order": i } as CSSProperties}>
          <span className="hm-step-number">{String(i + 1).padStart(2, "0")}</span>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </li>)}
      </ol>
    </section>

    <footer className="hm-footer">
      <Link to="/studio" className="hm-footer-cta" data-reveal="lines">
        <span className="hm-line"><span>Make a</span></span>
        <span className="hm-line"><em>start.</em></span>
      </Link>
      <div className="hm-footer-bottom">
        <span>© 2026 AI Tutor</span>
        <span>Built for curious minds.</span>
        {user
          ? <Link to="/learning" className="hm-link">Continue learning</Link>
          : <button type="button" className="hm-link" onClick={() => setShowSignIn(true)}>Create an account</button>}
      </div>
    </footer>
  </main>;
}
