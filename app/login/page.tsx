"use client";

import { useState } from "react";
import { createClient } from "../../utils/supabase/client";
import { DEMO_MODE } from "../../utils/demo/mode";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (DEMO_MODE) {
      window.location.href = "/properties";
      return;
    }

    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
    } else {
      if (data.user) {
        await supabase
          .from("profiles")
          .upsert({ user_id: data.user.id, email: data.user.email }, { onConflict: "user_id" });
      }
      window.location.href = "/properties";
    }
    setLoading(false);
  }

  return (
    <div className="pe-login-page">
      {/* Left: branding panel */}
      <div className="pe-login-brand">
        <div className="pe-login-brand-inner">
          <img src="/logo.svg" alt="Lomond" className="pe-login-logo" />
          <h1 className="pe-login-headline">Leads Dashboard</h1>
          <p className="pe-login-strapline">
            Track, assign and progress your property leads — all in one place.
          </p>
        </div>
        <div className="pe-login-brand-deco-a" />
        <div className="pe-login-brand-deco-b" />
      </div>

      {/* Right: form panel */}
      <div className="pe-login-form-panel">
        <div className="pe-login-form-inner">
          <p className="pe-fee-result-kicker">Secure access</p>
          <h2 className="pe-login-form-title">Sign in</h2>
          <p className="pe-login-form-subtitle">
            {DEMO_MODE
              ? "Demo mode is active. Continue with the sample account; no credentials are needed."
              : "Enter your credentials to access the leads dashboard."}
          </p>

          {!DEMO_MODE && <div className="pe-login-fields">
            <label className="pe-fee-field">
              <span>Email address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@lomond.co.uk"
                autoComplete="email"
              />
            </label>

            <label className="pe-fee-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </label>
          </div>}

          {error && <p className="pe-login-error">{error}</p>}

          <button
            className="pe-login-submit"
            onClick={handleLogin}
            disabled={loading}
          >
            {DEMO_MODE ? "Continue as demo user" : loading ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </div>

      <style>{`
        .pe-login-page {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1fr 1fr;
        }

        /* Brand panel */
        .pe-login-brand {
          background:
            linear-gradient(135deg, rgba(12, 6, 90, 0.97), rgba(12, 6, 90, 0.88)),
            radial-gradient(circle at 70% 30%, rgba(0, 115, 180, 0.5), transparent 50%),
            var(--lomond-main);
          color: var(--lomond-white);
          display: flex;
          align-items: flex-end;
          padding: 64px;
          position: relative;
          overflow: hidden;
        }

        .pe-login-brand-inner {
          position: relative;
          z-index: 1;
        }

        .pe-login-logo {
          width: 108px;
          height: auto;
          margin-bottom: 64px;
          filter: brightness(0) invert(1);
        }

        .pe-login-headline {
          margin: 0;
          color: var(--lomond-white);
          font-family: var(--font-secondary);
          font-size: clamp(40px, 4.5vw, 64px);
          line-height: 1;
          font-weight: var(--semi-bold);
          letter-spacing: -1.2px;
        }

        .pe-login-strapline {
          margin: 20px 0 0;
          max-width: 380px;
          color: rgba(255,255,255,0.72);
          font-family: var(--font-primary);
          font-size: 17px;
          line-height: 1.5;
          font-weight: var(--normal);
        }

        .pe-login-brand-deco-a {
          position: absolute;
          left: -80px;
          top: -120px;
          width: 340px;
          height: 560px;
          background: rgba(255,255,255,0.06);
          transform: rotate(-42deg);
        }

        .pe-login-brand-deco-b {
          position: absolute;
          right: -100px;
          bottom: -80px;
          width: 300px;
          height: 480px;
          background: rgba(0, 115, 180, 0.2);
          transform: rotate(42deg);
        }

        /* Form panel */
        .pe-login-form-panel {
          background: #f7f8fb;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 64px 48px;
        }

        .pe-login-form-inner {
          width: 100%;
          max-width: 400px;
          background: var(--lomond-white);
          border: 1px solid #e3e7f0;
          border-top: 4px solid var(--lomond-main);
          box-shadow: 0 20px 40px rgba(12, 6, 90, 0.06);
          padding: 44px 40px 48px;
        }

        .pe-login-form-title {
          margin: 8px 0 0;
          color: var(--lomond-main);
          font-family: var(--font-secondary);
          font-size: 32px;
          line-height: 1.05;
          font-weight: var(--semi-bold);
          letter-spacing: -0.48px;
        }

        .pe-login-form-subtitle {
          margin: 12px 0 0;
          color: var(--lomond-text);
          font-family: var(--font-primary);
          font-size: 15px;
          line-height: 1.5;
        }

        .pe-login-fields {
          display: flex;
          flex-direction: column;
          gap: 18px;
          margin-top: 32px;
        }

        .pe-login-error {
          margin: 16px 0 0;
          color: #c0392b;
          font-family: var(--font-primary);
          font-size: 14px;
          line-height: 1.4;
        }

        .pe-login-submit {
          margin-top: 28px;
          width: 100%;
          background: var(--lomond-main);
          color: var(--lomond-white);
          border: 0;
          padding: 16px 24px;
          font-family: var(--font-primary);
          font-size: 16px;
          font-weight: var(--semi-bold);
          cursor: pointer;
          transition: background 280ms ease;
        }

        .pe-login-submit:hover:not(:disabled) {
          background: var(--lomond-secondary);
        }

        .pe-login-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 800px) {
          .pe-login-page {
            grid-template-columns: 1fr;
          }
          .pe-login-brand {
            padding: 48px 32px;
            min-height: 300px;
          }
          .pe-login-logo {
            margin-bottom: 40px;
          }
          .pe-login-form-panel {
            padding: 40px 24px;
          }
          .pe-login-form-inner {
            padding: 32px 28px 36px;
          }
        }
      `}</style>
    </div>
  );
}
