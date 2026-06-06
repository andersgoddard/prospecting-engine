"use client";

import { useMemo, useState } from "react";
import Reveal from "../../components/reveal";

function formatCurrency(value: number) {
  if (!Number.isFinite(value)) return "£0";

  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(value);
}

function parseNumber(value: string) {
  const cleaned = value.replace(/,/g, "").replace(/[£%]/g, "").trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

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

const VAT_RATE = 0.20;

export default function FeeCalculatorPage() {
  const [askingPrice, setAskingPrice] = useState("700000");
  const [ourFeePercent, setOurFeePercent] = useState("2");
  const [otherFeePercent, setOtherFeePercent] = useState("1.5");

  const calculation = useMemo(() => {
    const asking = parseNumber(askingPrice);
    const ourFee = parseNumber(ourFeePercent) / 100;
    const otherFee = parseNumber(otherFeePercent) / 100;

    const ourFeeWithVat = ourFee * (1 + VAT_RATE);
    const otherFeeWithVat = otherFee * (1 + VAT_RATE);

    const otherAgentNet = asking * (1 - otherFeeWithVat);
    const requiredPrice = otherAgentNet / (1 - ourFeeWithVat);
    const extraNeeded = requiredPrice - asking;

    return {
      asking,
      otherAgentNet,
      requiredPrice,
      extraNeeded,
    };
  }, [askingPrice, ourFeePercent, otherFeePercent]);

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
            <h1 className="pe-landing-title">Fee Calculator</h1>
          </Reveal>
          <Reveal delay={450}>
            <p className="pe-landing-subtitle">
              Show a seller how much more we need to achieve in order to leave
              them with the same amount after fees.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="pe-fee-section">
        <div className="pe-container">
          <Reveal className="pe-fee-form-panel">
            <div className="pe-fee-panel-heading">
              <h2>Enter the figures</h2>
            </div>

            <div className="pe-fee-field-grid">
              <label className="pe-fee-field">
                <span>Asking price</span>
                <div className="pe-fee-input-prefix">
                  <i>£</i>
                  <input
                    value={askingPrice}
                    onChange={(event) => setAskingPrice(event.target.value)}
                    inputMode="decimal"
                    placeholder="700000"
                  />
                </div>
              </label>

              <label className="pe-fee-field">
                <span>Our fee %</span>
                <input
                  value={ourFeePercent}
                  onChange={(event) => setOurFeePercent(event.target.value)}
                  inputMode="decimal"
                  placeholder="2"
                />
              </label>

              <label className="pe-fee-field">
                <span>Other agent fee %</span>
                <input
                  value={otherFeePercent}
                  onChange={(event) => setOtherFeePercent(event.target.value)}
                  inputMode="decimal"
                  placeholder="1.5"
                />
              </label>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="pe-fee-result-section">
        <div className="pe-container">
          <Reveal className="pe-fee-result-panel">
            <h2>
              We need to achieve{" "}
              <span>{formatCurrency(calculation.requiredPrice)}</span>
            </h2>

            <div className="pe-fee-stat-grid">
              <div className="pe-fee-stat">
                <p>Asking price</p>
                <strong>{formatCurrency(calculation.asking)}</strong>
              </div>

              <div className="pe-fee-stat">
                <p>Other agent net</p>
                <strong>{formatCurrency(calculation.otherAgentNet)}</strong>
              </div>

              <div className="pe-fee-stat">
                <p>Price we need</p>
                <strong>{formatCurrency(calculation.requiredPrice)}</strong>
              </div>

              <div className="pe-fee-stat pe-fee-stat-accent">
                <p>Extra needed</p>
                <strong>{formatCurrency(calculation.extraNeeded)}</strong>
              </div>
            </div>

            <div className="pe-fee-talk-track">
              <h3>Suggested wording</h3>
              <p>
                If your existing agent finds you a buyer at{" "}
                <strong>{formatCurrency(calculation.asking)}</strong>, you would
                net <strong>{formatCurrency(calculation.otherAgentNet)}</strong>{" "}
                after their fees.
              </p>
              <p>
                For us to leave you in the same position, we would need to
                achieve <strong>{formatCurrency(calculation.requiredPrice)}</strong>.
                That is <strong>{formatCurrency(calculation.extraNeeded)}</strong>{" "}
                more.
              </p>
              <p>
                That gives a useful way to frame the conversation: the question
                is whether our approach can realistically outperform by that
                amount.
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}