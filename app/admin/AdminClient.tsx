"use client";

import { createClient } from "../../utils/supabase/client";
import { DEMO_MODE } from "../../utils/demo/mode";
import Reveal from "../components/reveal";

export default function AdminClient({
  currentUserEmail,
}: {
  currentUserEmail: string;
}) {
  async function handleSignOut() {
    if (DEMO_MODE) {
      window.location.href = "/login";
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <div className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/properties" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <div className="pe-admin-header-right">
            <span className="pe-dash-user">{currentUserEmail}</span>
            <button className="pe-dash-signout" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <section className="pe-admin-hero">
        <div className="pe-container pe-admin-hero-inner">
          <h1 className="pe-admin-hero-title">Admin</h1>
        </div>
      </section>

      <section className="pe-card-section">
        <div className="pe-container">
          <div className="pe-showcase-grid">
            <Reveal className="pe-showcase-card" direction="left" delay={0}>
              <div className="pe-showcase-image">
                <span>01</span>
              </div>
              <div className="pe-showcase-content">
                <h3>Outcomes</h3>
                <p>Track converted leads and already instructed properties, and log valuations, fees and rental figures.</p>
                <a href="/admin/outcomes" className="pe-showcase-link">View outcomes <span>›</span></a>
              </div>
            </Reveal>

            <Reveal className="pe-showcase-card" direction="left" delay={680}>
              <div className="pe-showcase-image">
                <span>02</span>
              </div>
              <div className="pe-showcase-content">
                <h3>Users</h3>
                <p>Manage team access and restrict each user to specific postcode areas within the prospecting view.</p>
                <a href="/admin/users" className="pe-showcase-link">Manage users <span>›</span></a>
              </div>
            </Reveal>

            <Reveal className="pe-showcase-card" direction="left" delay={1360}>
              <div className="pe-showcase-image">
                <span>03</span>
              </div>
              <div className="pe-showcase-content">
                <h3>User Analytics</h3>
                <p>View activity, engagement and performance data across the team.</p>
                <a href="/admin/analytics" className="pe-showcase-link">View analytics <span>›</span></a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes peHeroBlueFade {
          from { opacity: 0; background-color: var(--lomond-white); filter: saturate(0.6); }
          to { opacity: 1; filter: saturate(1); }
        }

        .pe-admin-header-right { display: flex; align-items: center; gap: 24px; }

        .pe-admin-hero {
          height: calc(100vh - 128px - 6px); min-height: 620px;
          background:
            linear-gradient(90deg, rgba(12, 6, 90, 0.96), rgba(12, 6, 90, 0.86)),
            radial-gradient(circle at 75% 35%, rgba(0, 115, 180, 0.45), transparent 36%),
            var(--lomond-main);
          color: var(--lomond-white); position: relative; overflow: hidden;
          display: flex; align-items: flex-end; padding: 0 0 96px;
          animation: peHeroBlueFade 1100ms ease-out both;
        }
        .pe-admin-hero::before {
          content: ""; position: absolute;
          inset: -180px auto auto 80px;
          width: 420px; height: 760px;
          background: rgba(255, 255, 255, 0.07); transform: rotate(-42deg);
        }
        .pe-admin-hero::after {
          content: ""; position: absolute;
          right: -120px; top: -90px;
          width: 520px; height: 1100px;
          background: rgba(0, 115, 180, 0.22); transform: rotate(42deg);
        }
        .pe-admin-hero-inner { position: relative; z-index: 1; }
        .pe-admin-hero-title {
          margin: 0; color: var(--lomond-white); font-family: var(--font-secondary);
          font-size: clamp(56px, 7vw, 92px); line-height: 0.98;
          font-weight: var(--semi-bold); letter-spacing: -1.8px;
        }

        .pe-admin-coming-soon {
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          color: var(--lomond-text); opacity: 0.5; letter-spacing: 0.02em;
        }

        .pe-dash-user { color: var(--lomond-text); font-size: 14px; }
        .pe-dash-signout {
          background: transparent; border: 1px solid var(--lomond-border);
          color: var(--lomond-main); padding: 8px 18px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          cursor: pointer; transition: border-color 240ms ease, color 240ms ease;
        }
        .pe-dash-signout:hover { border-color: var(--lomond-secondary); color: var(--lomond-secondary); }
      `}</style>
    </div>
  );
}
