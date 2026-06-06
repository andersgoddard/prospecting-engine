import Reveal from "../components/reveal";

const tools = [
  {
    title: "On-Market Properties",
    description:
      "Browse on-market properties matched to your landlord database — identify and act on prospecting opportunities.",
    href: "/properties",
    live: true,
  },
  {
    title: "New Starter Checklist",
    description:
      "A guided checklist covering everything to complete in your first weeks — track your progress as you go.",
    href: "/tools/new-starter-checklist",
    live: true,
  },
  {
    title: "Fee Calculator",
    description:
      "Show a seller how much more you need to achieve to match a lower-fee agent on net proceeds.",
    href: "/tools/fee-calculator",
    live: true,
  },
  {
    title: "Generate Follow-Up",
    description:
      "Create a personalised follow-up message based on your call notes.",
    href: null,
    live: false,
  },
  {
    title: "Call Coach",
    description:
      "Get real-time guidance on how to handle the call you are in.",
    href: null,
    live: false,
  },
  {
    title: "Question Library",
    description:
      "Browse situation-matched questions to keep the conversation moving.",
    href: null,
    live: false,
  },
  {
    title: "Objection Handling",
    description: "Find the right response to any objection, fast.",
    href: null,
    live: false,
  },
  {
    title: "Next Best Question",
    description:
      "When you are stuck, find the question most likely to unlock the conversation.",
    href: null,
    live: false,
  },
  {
    title: "Saved Examples",
    description:
      "Your saved call examples, responses and talking points in one place.",
    href: null,
    live: false,
  },
];

function ChevronIcon() {
  return (
    <span className="pe-chevron">
      <svg
        width="10"
        height="6"
        viewBox="0 0 10 6"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M1 1L5 5L9 1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function ToolsPage() {
  return (
    <main className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>

          <nav className="pe-nav" aria-label="Main navigation">
            <div className="pe-nav-item pe-nav-simple">
              <a href="/">Home</a>
            </div>

            <div className="pe-nav-item">
              <a href="/tools" className="pe-nav-button">
                Tools
                <ChevronIcon />
              </a>

              <div className="pe-dropdown">
                <div className="pe-container pe-dropdown-inner">
                  <div className="pe-dropdown-links">
                    <a href="/properties">On-Market Properties</a>
                    <a href="/tools/new-starter-checklist">New Starter Checklist</a>
                    <a href="/tools/fee-calculator">Fee Calculator</a>
                    <span>Generate Follow-Up</span>
                  </div>

                  <div className="pe-dropdown-links">
                    <a href="/tools/call-coach">Call Coach</a>
                    <span>Question Library</span>
                    <span>Objection Handling</span>
                    <span>Next Best Question</span>
                    <span>Saved Examples</span>
                  </div>

                  <div className="pe-dropdown-feature">
                    <h3>Work smarter</h3>
                    <p>
                      Guided tools to help consultants produce better
                      follow-up, ask stronger questions and move conversations
                      forward.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pe-nav-item">
              <button type="button" className="pe-nav-button">
                Guidance
                <ChevronIcon />
              </button>
              <div className="pe-dropdown">
                <div className="pe-container pe-dropdown-inner">
                  <div className="pe-dropdown-links">
                    <span>Call Principles</span>
                    <span>Email Principles</span>
                    <span>Daily Rhythm</span>
                  </div>
                  <div className="pe-dropdown-links">
                    <a href="/guidance/lead-ownership">Lead Ownership</a>
                    <span>Pipeline Thinking</span>
                    <span>Data Quality</span>
                  </div>
                  <div className="pe-dropdown-feature">
                    <h3>Know the standard</h3>
                    <p>Clear principles, rules and expectations for how strong prospecting should work.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pe-nav-item pe-nav-simple">
              <a href="#">Coaching</a>
            </div>
          </nav>
        </div>
      </header>

      <section className="pe-landing-hero">
        <div className="pe-container pe-landing-hero-inner">
          <Reveal delay={250}>
            <h1 className="pe-landing-title">Tools</h1>
          </Reveal>

          <Reveal delay={450}>
            <p className="pe-landing-subtitle">
              Guided tools to help you prepare better, respond faster and move
              every conversation forward.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="pe-card-section">
        <div className="pe-container">
          <div className="pe-card-grid">
            {tools.map((tool, index) => (
              <Reveal
                key={tool.title}
                className="pe-tool"
                direction="left"
                delay={(index % 3) * 200}
              >
                {!tool.live && (
                  <span className="pe-tool-badge">Coming soon</span>
                )}
                <h3>{tool.title}</h3>
                <p>{tool.description}</p>
                {tool.href && (
                  <a href={tool.href} className="pe-showcase-link">
                    Open tool <span>›</span>
                  </a>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
