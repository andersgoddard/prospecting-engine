import Reveal from "../../components/reveal";

function ChevronIcon() {
  return (
    <span className="pe-chevron">
      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const LEAD_CATEGORIES = [
  {
    title: "General Database Calls",
    rules: [
      { type: "Conversation / email reply", time: "3 months" },
      { type: "Voicemail / email", time: "1 week" },
    ],
    note: null,
  },
  {
    title: "Big Landlords (3+ properties)",
    rules: [
      { type: "Conversation / email reply", time: "1 month" },
      { type: "Voicemail / email", time: "1 week" },
    ],
    note: "It isn't clear from the notes that the consultant is chasing the portfolio rather than an individual property.",
  },
  {
    title: "On Market (Lettings)",
    rules: [
      { type: "Conversation / email reply", time: "1 week" },
      { type: "Voicemail / email", time: "2 days" },
    ],
    note: null,
  },
  {
    title: "On Market (Sales)",
    rules: [
      { type: "Conversation / email reply", time: "2 weeks" },
      { type: "Voicemail / email", time: "1 week" },
    ],
    note: null,
  },
];

const BRANCH_CAVEATS = [
  "A voicemail or an email sent without a reply isn't a conversation.",
  "If a branch is chasing a property but it is obvious that the lead owns multiple properties, it's sensible we call to find out about the wider portfolio.",
  "If a property is on the market and it doesn't appear that the branches are aware, then we can call.",
  "Be sensible with this but, if a Sales branch is speaking to a lead and it is clear that we should be speaking to them from a Lettings perspective but aren't, then it is likely to be legitimate that we make a call.",
];

const CLAIM_RULES = [
  "If we have only left voicemails or emailed. People aren't contacting the branches because of our emails, voicemails or missed calls — if they were, they'd be replying to us directly.",
  "If we haven't made contact in the past 3 months. Claiming is asking for commission for keeping in touch with people instead of converting them, so we do need to keep in touch with them. (When a property is on the market, the keep in touch time is a week for Lettings and a fortnight for Sales.)",
  "Similar to the above, we can't claim something that instructed more than 3 months ago or a valuation that was valued more than 3 months ago. This causes problems with reporting and pay, and if we're on top of our pipeline, we should be seeing these within 3 months anyway.",
  "If we were supposed to call at a particular time and didn't. For example, if someone asks for a call back in April and we forget to call, we can't claim an instruction in June.",
];

export default function LeadOwnershipPage() {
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
              <a href="/tools" className="pe-nav-button">Tools <ChevronIcon /></a>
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
                    <p>Guided tools to help consultants prepare better, respond faster and move every conversation forward.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="pe-nav-item">
              <button type="button" className="pe-nav-button">Guidance <ChevronIcon /></button>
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
            <div className="pe-nav-item pe-nav-simple"><a href="#">Coaching</a></div>
          </nav>
        </div>
      </header>

      <section className="pe-landing-hero">
        <div className="pe-container pe-landing-hero-inner">
          <Reveal delay={250}>
            <p className="pe-lo-eyebrow">Guidance</p>
            <h1 className="pe-landing-title">Lead Ownership</h1>
          </Reveal>
          <Reveal delay={450}>
            <p className="pe-landing-subtitle">
              Rules of engagement with the branches, within the team, and on unconverted instructions.
            </p>
          </Reveal>
        </div>
      </section>

      <div className="pe-lo-body">
        <div className="pe-container pe-lo-container">

          {/* Section 1 */}
          <Reveal>
            <section className="pe-lo-section">
              <h2 className="pe-lo-section-title">With the Branches</h2>
              <p className="pe-lo-lead">
                Our agreement with the branches has always been that we won't call leads that they've spoken to within 3 months. However, the following caveats apply:
              </p>
              <ol className="pe-lo-list pe-lo-list--numbered">
                {BRANCH_CAVEATS.map((item, i) => (
                  <li key={i}>
                    <span className="pe-lo-num">{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>

          {/* Section 2 */}
          <Reveal>
            <section className="pe-lo-section">
              <h2 className="pe-lo-section-title">Within the Team</h2>
              <p className="pe-lo-lead">
                You can take a lead over from someone else in Client Services once the following time thresholds have passed since their last contact:
              </p>
              <div className="pe-lo-cards">
                {LEAD_CATEGORIES.map((cat) => (
                  <div key={cat.title} className="pe-lo-card">
                    <h3 className="pe-lo-card-title">{cat.title}</h3>
                    <div className="pe-lo-card-rules">
                      {cat.rules.map((rule) => (
                        <div key={rule.type} className="pe-lo-rule">
                          <span className="pe-lo-rule-type">{rule.type}</span>
                          <span className="pe-lo-rule-time">{rule.time}</span>
                        </div>
                      ))}
                    </div>
                    {cat.note && (
                      <p className="pe-lo-card-note">{cat.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Section 3 */}
          <Reveal>
            <section className="pe-lo-section">
              <h2 className="pe-lo-section-title">When a Lead We Don't Convert Instructs</h2>
              <p className="pe-lo-lead">
                Some Client Services departments claim commission on unconverted leads that instruct the company directly via the branches. Your contract includes the following clause covering this:
              </p>
              <blockquote className="pe-lo-clause">
                <span className="pe-lo-clause-ref">e.</span>
                <p>
                  At the discretion of management, a consultant may be rewarded with commission in cases where they have been unable to schedule a valuation but have{" "}
                  <strong className="pe-lo-clause-highlight">contributed significantly to the opportunity.</strong>{" "}
                  These instances will be reviewed on a case by case basis, depending on the market conditions and needs of the business at the time, and one reward will not set precedents for future rewards.
                </p>
              </blockquote>
              <p className="pe-lo-lead">
                Below are the parameters for when we <strong>should not</strong> ask about claiming — if your example isn't knocked down by any of these four points and you strongly feel it wouldn't have instructed without your involvement, email it to Andrew Goddard for review. Keep in mind that the bar for commission rewards on unconverted leads is very high.
              </p>
              <ol className="pe-lo-list pe-lo-list--numbered">
                {CLAIM_RULES.map((item, i) => (
                  <li key={i}>
                    <span className="pe-lo-num">{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>

        </div>
      </div>

      <style>{`
        .pe-lo-eyebrow {
          font-family: var(--font-primary); font-size: 12px; font-weight: var(--semi-bold);
          letter-spacing: 0.1em; text-transform: uppercase;
          color: rgba(255,255,255,0.6); margin: 0 0 10px;
        }

        .pe-lo-body { padding: 64px 0 96px; }
        .pe-lo-container { display: flex; flex-direction: column; gap: 64px; max-width: 820px; }

        .pe-lo-section { display: flex; flex-direction: column; gap: 24px; }

        .pe-lo-section-title {
          font-family: var(--font-secondary); font-size: clamp(22px, 3vw, 30px);
          font-weight: var(--semi-bold); color: var(--lomond-main);
          margin: 0; letter-spacing: -0.4px;
          padding-bottom: 16px; border-bottom: 2px solid var(--lomond-main);
        }

        .pe-lo-lead {
          font-family: var(--font-primary); font-size: 15px; line-height: 1.7;
          color: var(--lomond-text); margin: 0;
        }

        .pe-lo-list--numbered {
          list-style: none; margin: 0; padding: 0;
          display: flex; flex-direction: column; gap: 0;
        }
        .pe-lo-list--numbered li {
          display: flex; gap: 16px; align-items: flex-start;
          padding: 16px 0; border-bottom: 1px solid var(--lomond-border);
          font-family: var(--font-primary); font-size: 15px;
          line-height: 1.65; color: var(--lomond-text);
        }
        .pe-lo-list--numbered li:first-child { border-top: 1px solid var(--lomond-border); }

        .pe-lo-num {
          flex-shrink: 0; width: 26px; height: 26px;
          background: var(--lomond-main); color: var(--lomond-white);
          font-family: var(--font-primary); font-size: 12px; font-weight: var(--semi-bold);
          display: flex; align-items: center; justify-content: center;
          margin-top: 1px;
        }

        .pe-lo-cards {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }

        .pe-lo-card {
          border: 1px solid var(--lomond-border); background: var(--lomond-white);
          padding: 20px 24px; display: flex; flex-direction: column; gap: 14px;
        }

        .pe-lo-card-title {
          font-family: var(--font-secondary); font-size: 17px; font-weight: var(--semi-bold);
          color: var(--lomond-main); margin: 0; letter-spacing: -0.2px;
        }

        .pe-lo-card-rules { display: flex; flex-direction: column; gap: 10px; }

        .pe-lo-rule {
          display: flex; justify-content: space-between; align-items: baseline;
          gap: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--lomond-border);
        }
        .pe-lo-rule:last-child { border-bottom: none; padding-bottom: 0; }

        .pe-lo-rule-type {
          font-family: var(--font-primary); font-size: 13px;
          color: var(--lomond-text); flex: 1;
        }
        .pe-lo-rule-time {
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          color: var(--lomond-secondary); white-space: nowrap;
        }

        .pe-lo-clause {
          margin: 0; padding: 20px 24px;
          border-left: 3px solid var(--lomond-main);
          background: #f7f8fb;
          display: flex; gap: 16px; align-items: flex-start;
        }
        .pe-lo-clause p {
          font-family: var(--font-primary); font-size: 15px; line-height: 1.7;
          color: var(--lomond-text); margin: 0;
        }
        .pe-lo-clause-ref {
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          color: var(--lomond-main); flex-shrink: 0; padding-top: 2px;
        }
        .pe-lo-clause-highlight {
          color: var(--lomond-main);
          background: rgba(255, 220, 0, 0.35);
          padding: 0 2px;
        }

        .pe-lo-card-note {
          font-family: var(--font-primary); font-size: 13px; line-height: 1.6;
          color: var(--lomond-text); margin: 0; font-style: italic;
          border-top: 1px solid var(--lomond-border); padding-top: 14px;
        }

        @keyframes peHeroBlueFade {
          from { opacity: 0; background-color: var(--lomond-white); filter: saturate(0.6); }
          to { opacity: 1; filter: saturate(1); }
        }
        .pe-landing-hero {
          animation: peHeroBlueFade 1100ms ease-out both;
        }
      `}</style>
    </main>
  );
}
