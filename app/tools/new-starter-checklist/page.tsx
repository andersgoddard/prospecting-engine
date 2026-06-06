"use client";

import { useState, useEffect } from "react";
import Reveal from "../../components/reveal";

const SECTIONS = [
  {
    id: "general-training",
    title: "General Training",
    items: [
      { id: "system-setup", label: "System set up / logins" },
      { id: "training-modules", label: "Completion of all training modules" },
      { id: "training-sessions", label: "Online and in-person training sessions" },
      { id: "shadowing", label: "Shadowing different members of the team" },
      { id: "role-play", label: "Role-play sessions with Team Leaders" },
      { id: "prospector-pro", label: "Listening to successful calls via Prospector Pro, highlighting key trigger points and signs to look out for during conversations" },
      { id: "scripts", label: "Scripts / templates for common scenarios" },
    ],
  },
  {
    id: "daily-structure",
    title: "Daily Structure & Lead Management",
    items: [
      { id: "daily-routine", label: "Daily routine / structure guidance (lists, chases, working a certain office per day etc.)" },
      { id: "chase-system", label: "Having a solid chase system in place to avoid overdue follow-ups" },
      { id: "follow-ups", label: "Ensuring follow-up calls are diarised and completed at least weekly" },
      { id: "email-management", label: "Email management and organisation" },
      { id: "kpis", label: "KPI / target expectations" },
    ],
  },
  {
    id: "business-process",
    title: "Business & Process Understanding",
    items: [
      { id: "office-visits", label: "Visiting offices to gain insight into how they operate, meet the team and see what happens after a valuation is booked — opportunity to go on a valuation" },
      { id: "relationships", label: "Building relationships across different teams / offices" },
      { id: "full-process", label: "Understanding the full sales / lettings process from instruction through to completion" },
    ],
  },
  {
    id: "ongoing-support",
    title: "Ongoing Support",
    items: [
      { id: "checkins", label: "Weekly progress check-ins during probation" },
      { id: "feedback", label: "Regular feedback / review sessions to track development and identify any support needed" },
    ],
  },
];

const STORAGE_KEY = "pe_new_starter_checklist";
const ALL_IDS = SECTIONS.flatMap((s) => s.items.map((i) => i.id));
const TOTAL = ALL_IDS.length;

function ChevronIcon() {
  return (
    <span className="pe-chevron">
      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function NewStarterChecklistPage() {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setChecked(new Set(JSON.parse(saved)));
    } catch {}
    setMounted(true);
  }, []);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...next])); } catch {}
      return next;
    });
  }

  function resetAll() {
    setChecked(new Set());
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  const completedCount = ALL_IDS.filter((id) => checked.has(id)).length;
  const pct = Math.round((completedCount / TOTAL) * 100);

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
                Tools <ChevronIcon />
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
                    <p>Guided tools to help consultants prepare better, respond faster and move every conversation forward.</p>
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
            <div className="pe-nav-item pe-nav-simple"><a href="#">Coaching</a></div>
          </nav>
        </div>
      </header>

      <section className="pe-landing-hero">
        <div className="pe-container pe-landing-hero-inner">
          <Reveal delay={250}>
            <h1 className="pe-landing-title">New Starter Checklist</h1>
          </Reveal>
          <Reveal delay={450}>
            <p className="pe-landing-subtitle">
              Everything you need to complete in your first weeks — work through each section at your own pace.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="pe-nsc-section">
        <div className="pe-container pe-nsc-inner">

          <Reveal>
            <div className="pe-nsc-progress-block">
              <div className="pe-nsc-progress-header">
                <span className="pe-nsc-progress-label">
                  {mounted ? `${completedCount} of ${TOTAL} completed` : `0 of ${TOTAL} completed`}
                </span>
                {mounted && completedCount > 0 && (
                  <button className="pe-nsc-reset" onClick={resetAll}>Reset</button>
                )}
              </div>
              <div className="pe-nsc-progress-track">
                <div
                  className="pe-nsc-progress-fill"
                  style={{ width: mounted ? `${pct}%` : "0%" }}
                />
              </div>
            </div>
          </Reveal>

          <div className="pe-nsc-sections">
            {SECTIONS.map((section, si) => {
              const sectionDone = section.items.filter((i) => checked.has(i.id)).length;
              return (
                <Reveal key={section.id} delay={si * 100}>
                  <div className="pe-nsc-card">
                    <div className="pe-nsc-card-header">
                      <h2 className="pe-nsc-card-title">{section.title}</h2>
                      <span className="pe-nsc-card-count">
                        {mounted ? `${sectionDone} / ${section.items.length}` : `0 / ${section.items.length}`}
                      </span>
                    </div>
                    <ul className="pe-nsc-list">
                      {section.items.map((item) => {
                        const isChecked = mounted && checked.has(item.id);
                        return (
                          <li key={item.id} className={`pe-nsc-item${isChecked ? " is-done" : ""}`}>
                            <label className="pe-nsc-label">
                              <span className="pe-nsc-checkbox-wrap">
                                <input
                                  type="checkbox"
                                  className="pe-nsc-checkbox-input"
                                  checked={isChecked}
                                  onChange={() => toggle(item.id)}
                                />
                                <span className="pe-nsc-checkbox-box">
                                  {isChecked && (
                                    <svg width="11" height="8" viewBox="0 0 11 8" fill="none">
                                      <path d="M1 4L4 7L10 1" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </span>
                              </span>
                              <span className="pe-nsc-item-text">{item.label}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </Reveal>
              );
            })}
          </div>

        </div>
      </section>

      <style>{`
        .pe-nsc-section { padding: 48px 0 96px; }
        .pe-nsc-inner { display: flex; flex-direction: column; gap: 32px; max-width: 760px; }

        .pe-nsc-progress-block { display: flex; flex-direction: column; gap: 10px; }
        .pe-nsc-progress-header { display: flex; align-items: center; justify-content: space-between; }
        .pe-nsc-progress-label {
          font-family: var(--font-primary); font-size: 13px;
          font-weight: var(--semi-bold); color: var(--lomond-text);
          letter-spacing: 0.04em; text-transform: uppercase;
        }
        .pe-nsc-reset {
          background: none; border: none; cursor: pointer;
          font-family: var(--font-primary); font-size: 12px;
          color: var(--lomond-text); text-decoration: underline;
          padding: 0; transition: color 150ms ease;
        }
        .pe-nsc-reset:hover { color: var(--lomond-main); }
        .pe-nsc-progress-track {
          height: 4px; background: #e8eaf0; width: 100%;
        }
        .pe-nsc-progress-fill {
          height: 100%; background: var(--lomond-secondary);
          transition: width 400ms ease;
        }

        .pe-nsc-sections { display: flex; flex-direction: column; gap: 20px; }

        .pe-nsc-card {
          border: 1px solid var(--lomond-border);
          background: var(--lomond-white);
        }
        .pe-nsc-card-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 20px 24px 16px;
          border-bottom: 1px solid var(--lomond-border);
        }
        .pe-nsc-card-title {
          font-family: var(--font-secondary); font-size: 18px;
          font-weight: var(--semi-bold); color: var(--lomond-main);
          margin: 0; letter-spacing: -0.2px;
        }
        .pe-nsc-card-count {
          font-family: var(--font-primary); font-size: 12px;
          color: var(--lomond-text); font-weight: var(--medium);
          white-space: nowrap; flex-shrink: 0;
        }

        .pe-nsc-list { list-style: none; margin: 0; padding: 0; }

        .pe-nsc-item {
          border-bottom: 1px solid var(--lomond-border);
          transition: background 150ms ease;
        }
        .pe-nsc-item:last-child { border-bottom: none; }
        .pe-nsc-item.is-done { background: #f7f8fb; }

        .pe-nsc-label {
          display: flex; align-items: flex-start; gap: 14px;
          padding: 16px 24px; cursor: pointer;
        }

        .pe-nsc-checkbox-wrap { flex-shrink: 0; padding-top: 1px; }
        .pe-nsc-checkbox-input { position: absolute; opacity: 0; width: 0; height: 0; }

        .pe-nsc-checkbox-box {
          display: flex; align-items: center; justify-content: center;
          width: 18px; height: 18px;
          border: 1.5px solid #c8ccd8; background: var(--lomond-white);
          transition: border-color 150ms ease, background 150ms ease;
          flex-shrink: 0;
        }
        .pe-nsc-item.is-done .pe-nsc-checkbox-box {
          background: var(--lomond-secondary); border-color: var(--lomond-secondary);
          color: var(--lomond-white);
        }

        .pe-nsc-item-text {
          font-family: var(--font-primary); font-size: 14px;
          color: var(--lomond-main); line-height: 1.55;
          transition: color 150ms ease;
        }
        .pe-nsc-item.is-done .pe-nsc-item-text {
          color: var(--lomond-text); text-decoration: line-through;
        }
      `}</style>
    </main>
  );
}
