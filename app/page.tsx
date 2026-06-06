import Reveal from "./components/reveal";

const cards = [
  {
    title: "Tools",
    copy: "Use guided generators, call support and question flows in the moment.",
    link: "Explore tools",
  },
  {
    title: "Guidance",
    copy: "Understand the standards, principles and rules behind better prospecting.",
    link: "Read guidance",
  },
  {
    title: "Coaching",
    copy: "Improve through examples, scorecards, manager notes and practice scenarios.",
    link: "Start coaching",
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

export default function Home() {
  return (
    <main className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="#" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>

<nav className="pe-nav" aria-label="Main navigation">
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
            Guided tools to help consultants produce better follow-up,
            ask stronger questions and move conversations forward.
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
          <p>
            Clear principles, rules and expectations for how strong
            prospecting should work.
          </p>
        </div>
      </div>
    </div>
  </div>

  <div className="pe-nav-item">
    <button type="button" className="pe-nav-button">
      Coaching
      <ChevronIcon />
    </button>

    <div className="pe-dropdown">
      <div className="pe-container pe-dropdown-inner">
        <div className="pe-dropdown-links">
          <span>Best Practice Examples</span>
          <span>Call Review Framework</span>
          <span>Common Mistakes</span>
        </div>

        <div className="pe-dropdown-links">
          <span>Manager Notes</span>
          <span>Roleplay Scenarios</span>
          <span>Weekly Focus</span>
        </div>

        <div className="pe-dropdown-feature">
          <h3>Improve the skill</h3>
          <p>
            Examples, scorecards and coaching prompts to help consultants
            keep improving.
          </p>
        </div>
      </div>
    </div>
  </div>
</nav>
        </div>
      </header>

      <section className="pe-landing-hero">
        <div className="pe-container pe-landing-hero-inner">
          <Reveal delay={250}>
            <h1 className="pe-landing-title">Prospecting Engine</h1>
          </Reveal>

          <Reveal delay={450}>
            <p className="pe-landing-subtitle">
              In sales, you’re either prepared or you’re guessing. <br />
              This is where to come if you’re ever guessing.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="pe-card-section">
        <div className="pe-container">
          <div className="pe-card-section-intro">
            <Reveal>
              <h2>Three pillars for better conversations</h2>
            </Reveal>

            <Reveal delay={150}>
              <p>
                A good call does not need to book a valuation immediately. <br /> It
                does need to move the relationship forward.
              </p>
            </Reveal>
          </div>

          <div className="pe-showcase-grid">
            {cards.map((card, index) => (
              <Reveal
                key={card.title}
                className="pe-showcase-card"
                direction="left"
                delay={index * 680}
              >
                <div className="pe-showcase-image">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                </div>

                <div className="pe-showcase-content">
                  <h3>{card.title}</h3>
                  <p>{card.copy}</p>

                  <a href={card.title === "Tools" ? "/tools" : "#"} className="pe-showcase-link">
                    {card.link}
                    <span>›</span>
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}