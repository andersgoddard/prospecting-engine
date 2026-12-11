"use client";

import { useState } from "react";
import { DEMO_MODE } from "../../../utils/demo/mode";

function ChevronIcon() {
  return (
    <span className="pe-chevron">
      <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const SCENARIOS = [
  {
    id: "living-no-plans",
    label: "Living in it — no plans",
    questions: [
      "Have you done any work on the property you'd like our opinion on?",
      "Have you thought about where you'll live when you eventually move out of this property?",
      "What could change to make you want to move?",
      "When did you last have the property valued?",
      "What was the valuation for?",
    ],
  },
  {
    id: "has-tenants",
    label: "They have tenants",
    questions: [
      "When are you next negotiating a renewal?",
      "Is there a break clause?",
      "How much is the current rent?",
      "When did you last have a second opinion on the rent?",
      "Do you have any other properties?",
      "Do you have any plans to expand your portfolio?",
      "Do you have any plans to reduce your portfolio?",
      "What are your plans beyond the next tenancy?",
    ],
  },
  {
    id: "renovating",
    label: "They are renovating",
    questions: [
      "If the work hasn't started, would it help for my director to visit and discuss how to get the most value out of the work you're doing?",
      "Would a valuation help once you've finished the work?",
      "When is the work due to complete?",
    ],
  },
  {
    id: "plans-to-move",
    label: "They plan to move",
    questions: [
      "When do you plan to move?",
      "Where are you going to move? Locally or a change of area?",
      "Have you had anyone round to give you their thoughts on the price yet?",
      "Would you have time next week for my director to visit and give his thoughts?",
    ],
  },
  {
    id: "on-market-lettings",
    label: "On the market — Lettings",
    questions: [
      "How is it going so far? Can we help?",
      "When is the property available?",
      "How many viewings have you had?",
      "How many offers have you had?",
      "Are they talking about reducing the price?",
      "When would you consider another agent?",
      "If we have someone perfect for it in the meantime, would you be open to one-off viewings?",
    ],
  },
  {
    id: "on-market-sales",
    label: "On the market — Sales",
    questions: [
      "How is it going so far? Can we help?",
      "How long is your sole agency period?",
      "How many viewings have you had?",
      "How many offers have you had?",
      "Are they talking about reducing the price?",
      "Have you heard of joint sole agency?",
    ],
  },
  {
    id: "london-base",
    label: "Used as a London base",
    questions: [
      "Would you ever consider a corporate short let when you're not using it?",
      "When did you last check the sales value?",
      "How long do you think you'll keep the property?",
    ],
  },
  {
    id: "sold",
    label: "They have sold",
    questions: [
      "Did you move locally?",
      "Do you still own properties in the area?",
      "Do you have any other properties we can help with?",
    ],
  },
];

const OPENING_QUESTIONS = [
  { id: "plans", label: "What are your plans for the property?" },
  { id: "situation", label: "What is the situation with the property?" },
];

type Step = "question" | "outcomes" | "questions";

export default function CallCoachClient({
  firstName,
  brandName,
}: {
  firstName: string;
  brandName: string;
}) {
  const [step, setStep] = useState<Step>("question");
  const [address, setAddress] = useState("");
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null);

  const selectedScenario = SCENARIOS.find((s) => s.id === selectedScenarioId) ?? null;

  function selectQuestion() {
    setSelectedScenarioId(null);
    setStep("outcomes");
  }

  function selectScenario(id: string) {
    setSelectedScenarioId(id);
    setStep("questions");
  }

  function goBack() {
    if (step === "questions") { setSelectedScenarioId(null); setStep("outcomes"); }
    else if (step === "outcomes") setStep("question");
  }

  async function handleSignOut() {
    if (DEMO_MODE) {
      window.location.href = "/login";
      return;
    }
    const { createClient } = await import("../../../utils/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <main className="pe-page">

      {/* ── Header ── */}
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <nav className="pe-nav" aria-label="Main navigation">
            <div className="pe-nav-item pe-nav-simple"><a href="/">Home</a></div>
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
          <button className="pe-dash-signout pe-cc-signout" onClick={handleSignOut}>Sign out</button>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="pe-landing-hero">
        <div className="pe-container pe-landing-hero-inner">
          <h1 className="pe-landing-title">Call Coach</h1>
          <p className="pe-landing-subtitle">
            A guided question flow for the moment you're on the call.
          </p>
        </div>
      </section>

      {/* ── Content ── */}
      <section className="pe-cc-section">
        <div className="pe-container pe-cc-inner">

          {/* Opening script — visible only on step 1 */}
          {step === "question" && <div className="pe-cc-script">
            <p className="pe-cc-script-eyebrow">Opening line</p>
            <p className="pe-cc-script-text">
              "Hi, it's{" "}
              <span className="pe-cc-token">{firstName}</span>
              {" "}calling from{" "}
              <span className="pe-cc-token">{brandName}</span>
              . We have helped you in the past with your property on{" "}
              <input
                className={`pe-cc-address-input${address ? " has-value" : ""}`}
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="address"
                aria-label="Property address"
              />
              ."
            </p>
          </div>}

          {/* Workflow area */}
          <div className="pe-cc-workflow">

            {step !== "question" && (
              <button className="pe-cc-back" onClick={goBack}>← Back</button>
            )}

            {/* Step 1 — two jumbo question buttons */}
            {step === "question" && (
              <div className="pe-cc-step" key="question">
                <p className="pe-cc-step-label">Which question do you lead with?</p>
                <div className="pe-cc-jumbo-grid">
                  {OPENING_QUESTIONS.map((q) => (
                    <button
                      key={q.id}
                      className="pe-cc-jumbo-btn"
                      onClick={selectQuestion}
                    >
                      "{q.label}"
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2 — outcome buttons */}
            {step === "outcomes" && (
              <div className="pe-cc-step" key="outcomes">
                <p className="pe-cc-step-label">How do they respond?</p>
                <div className="pe-cc-outcomes-grid">
                  {SCENARIOS.map((s) => (
                    <button
                      key={s.id}
                      className="pe-cc-outcome-btn"
                      onClick={() => selectScenario(s.id)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3 — questions list */}
            {step === "questions" && selectedScenario && (
              <div className="pe-cc-step" key="questions">
                <p className="pe-cc-step-label">{selectedScenario.label}</p>
                <ul className="pe-cc-questions">
                  {selectedScenario.questions.map((q, i) => (
                    <li key={i} className="pe-cc-question">
                      <span className="pe-cc-q-num">{i + 1}</span>
                      <span className="pe-cc-q-text">"{q}"</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>
        </div>
      </section>

      <style>{`
        .pe-cc-signout {
          margin-left: 32px; flex-shrink: 0;
          background: transparent; border: 1px solid var(--lomond-border);
          color: var(--lomond-main); padding: 8px 18px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          cursor: pointer; transition: border-color 240ms ease, color 240ms ease;
        }
        .pe-cc-signout:hover { border-color: var(--lomond-secondary); color: var(--lomond-secondary); }

        .pe-cc-section { padding: 56px 0 96px; }
        .pe-cc-inner { display: flex; flex-direction: column; gap: 48px; }

        /* Opening script */
        .pe-cc-script {
          background: #ebf5fb; padding: 32px 40px;
          display: flex; flex-direction: column; gap: 12px; align-items: center;
          max-width: 760px; margin: 0 auto; text-align: center;
        }
        .pe-cc-script-eyebrow {
          font-family: var(--font-primary); font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.1em; text-transform: uppercase;
          color: var(--lomond-secondary); margin: 0;
        }
        .pe-cc-script-text {
          font-family: var(--font-secondary); font-size: clamp(17px, 2.2vw, 22px);
          line-height: 1.6; color: var(--lomond-main); margin: 0; font-style: italic;
        }
        .pe-cc-token { font-style: normal; }
        .pe-cc-address-input {
          background: transparent; border: none;
          border-bottom: 1px solid rgba(0,115,180,0.35);
          color: rgba(12,6,90,0.4); font-style: normal; font-weight: var(--medium);
          font-family: var(--font-secondary); font-size: inherit;
          padding: 0 4px 1px; width: 200px; outline: none;
          transition: border-color 200ms ease, color 200ms ease;
        }
        .pe-cc-address-input::placeholder { color: rgba(0,115,180,0.35); }
        .pe-cc-address-input:focus { border-bottom-color: var(--lomond-secondary); color: var(--lomond-main); }
        .pe-cc-address-input.has-value { color: var(--lomond-main); }

        /* Workflow area */
        .pe-cc-workflow { display: flex; flex-direction: column; gap: 24px; max-width: 900px; margin: 0 auto; width: 100%; }

        .pe-cc-back {
          background: none; border: none; padding: 0; cursor: pointer;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          color: var(--lomond-text); transition: color 180ms ease; align-self: flex-start;
        }
        .pe-cc-back:hover { color: var(--lomond-main); }

        .pe-cc-step { display: flex; flex-direction: column; gap: 20px; animation: ccFadeIn 240ms ease both; }

        .pe-cc-step-label {
          font-family: var(--font-primary); font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.09em; text-transform: uppercase; color: var(--lomond-text); margin: 0;
          text-align: center;
        }

        /* Jumbo opening question buttons */
        .pe-cc-jumbo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; max-width: 760px; margin: 0 auto; width: 100%; }
        @media (max-width: 600px) { .pe-cc-jumbo-grid { grid-template-columns: 1fr; } }

        .pe-cc-jumbo-btn {
          background: var(--lomond-white); border: 2px solid #d7dcea;
          color: var(--lomond-main); padding: 44px 32px;
          font-family: var(--font-secondary); font-size: clamp(19px, 2.2vw, 26px);
          font-style: italic; font-weight: var(--semi-bold);
          line-height: 1.35; text-align: center; cursor: pointer;
          border-radius: 12px;
          transition: border-color 200ms ease, background 200ms ease, color 200ms ease, box-shadow 200ms ease;
        }
        .pe-cc-jumbo-btn:hover {
          border-color: var(--lomond-secondary); background: #ebf5fb;
          color: var(--lomond-secondary); box-shadow: 0 4px 20px rgba(0,115,180,0.12);
        }

        /* Outcome buttons */
        .pe-cc-outcomes-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px;
        }
        .pe-cc-outcome-btn {
          background: var(--lomond-white); border: 2px solid #d7dcea;
          color: var(--lomond-main); padding: 24px 22px;
          font-family: var(--font-secondary); font-size: clamp(15px, 1.6vw, 19px);
          font-weight: var(--semi-bold); line-height: 1.3; text-align: center;
          cursor: pointer; border-radius: 10px;
          transition: border-color 200ms ease, background 200ms ease, color 200ms ease, box-shadow 200ms ease;
        }
        .pe-cc-outcome-btn:hover {
          border-color: var(--lomond-secondary); background: #ebf5fb;
          color: var(--lomond-secondary); box-shadow: 0 4px 16px rgba(0,115,180,0.12);
        }

        /* Questions list */
        .pe-cc-questions { list-style: none; margin: 0; padding: 0; }
        .pe-cc-question {
          display: flex; gap: 16px; align-items: flex-start;
          padding: 18px 0; border-bottom: 1px solid var(--lomond-border);
        }
        .pe-cc-question:first-child { border-top: 1px solid var(--lomond-border); }
        .pe-cc-q-num {
          flex-shrink: 0; width: 28px; height: 28px;
          background: var(--lomond-main); color: var(--lomond-white);
          font-family: var(--font-primary); font-size: 12px; font-weight: var(--semi-bold);
          display: flex; align-items: center; justify-content: center; margin-top: 2px;
        }
        .pe-cc-q-text {
          font-family: var(--font-secondary); font-size: clamp(16px, 1.9vw, 21px);
          line-height: 1.5; color: var(--lomond-main); font-style: italic;
        }

        @keyframes ccFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes peHeroBlueFade {
          from { opacity: 0; background-color: var(--lomond-white); filter: saturate(0.6); }
          to { opacity: 1; filter: saturate(1); }
        }
        .pe-landing-hero { animation: peHeroBlueFade 1100ms ease-out both; }
      `}</style>
    </main>
  );
}
