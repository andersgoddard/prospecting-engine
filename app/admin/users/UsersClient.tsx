"use client";

import { useState } from "react";
import { createClient } from "../../../utils/supabase/client";
import { DEMO_MODE } from "../../../utils/demo/mode";
import type { UserWithAreas } from "../page";

export default function UsersClient({
  users: initialUsers,
  currentUserEmail,
  readOnly = false,
}: {
  users: UserWithAreas[];
  currentUserEmail: string;
  readOnly?: boolean;
}) {
  const [users, setUsers] = useState<UserWithAreas[]>(initialUsers);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [addInputs, setAddInputs] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePostcodes, setInvitePostcodes] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [showBulk, setShowBulk] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<{
    invited: { email: string; user_id: string; postcodes: string[] }[];
    failed: { email: string; error: string }[];
  } | null>(null);

  function fmtRelative(val: string | null) {
    if (!val) return "Never logged in";
    const diffDays = Math.floor((Date.now() - new Date(val).getTime()) / 86400000);
    if (diffDays === 0) return "Active today";
    if (diffDays === 1) return "Active yesterday";
    if (diffDays < 7) return `Active ${diffDays}d ago`;
    if (diffDays < 30) return `Active ${Math.floor(diffDays / 7)}w ago`;
    if (diffDays < 365) return `Active ${Math.floor(diffDays / 30)}mo ago`;
    return `Active ${Math.floor(diffDays / 365)}y ago`;
  }

  async function handleSignOut() {
    if (!DEMO_MODE) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    window.location.href = "/login";
  }

  function toggleUser(userId: string) {
    setExpandedUserId((prev) => (prev === userId ? null : userId));
  }

  async function addArea(userId: string) {
    if (DEMO_MODE) return;
    const raw = (addInputs[userId] ?? "").trim().toUpperCase();
    if (!raw) return;

    const user = users.find((u) => u.user_id === userId);
    if (user?.postcode_areas.includes(raw)) {
      setErrors((prev) => ({ ...prev, [userId]: `${raw} is already assigned` }));
      return;
    }

    setErrors((prev) => ({ ...prev, [userId]: "" }));
    setAddInputs((prev) => ({ ...prev, [userId]: "" }));

    const supabase = createClient();
    const { error } = await supabase
      .from("user_postcode_areas")
      .insert({ user_id: userId, postcode_area: raw });

    if (error) {
      setErrors((prev) => ({ ...prev, [userId]: "Failed to add area" }));
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.user_id === userId
            ? { ...u, postcode_areas: [...u.postcode_areas, raw].sort() }
            : u
        )
      );
    }
  }

  function parseInvites(text: string): { email: string; postcodes: string[] }[] {
    return text
      .split("\n")
      .map((line) => {
        const parts = line.split(",").map((p) => p.trim());
        const email = parts[0].toLowerCase();
        const postcodes = parts.slice(1).map((p) => p.toUpperCase()).filter(Boolean);
        return { email, postcodes };
      })
      .filter(({ email }) => email.includes("@") && email.includes("."));
  }

  async function handleInvite(users: { email: string; postcodes: string[] }[]) {
    if (DEMO_MODE) return;
    if (users.length === 0) return;
    setInviting(true);
    setInviteResult(null);
    const res = await fetch("/api/admin/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ users }),
    });
    const data = await res.json();
    setInviting(false);
    if (res.ok) {
      setInviteResult(data);
      setInviteEmail("");
      setInvitePostcodes("");
      setBulkText("");
      setUsers((prev) => {
        const existing = new Set(prev.map((u) => u.email));
        const newUsers: UserWithAreas[] = (data.invited as { email: string; user_id: string; postcodes: string[] }[])
          .filter((u) => !existing.has(u.email))
          .map((u) => ({ user_id: u.user_id, email: u.email, is_admin: false, postcode_areas: u.postcodes, last_sign_in_at: null }));
        return [...prev, ...newUsers].sort((a, b) => a.email.localeCompare(b.email));
      });
    } else {
      setInviteResult({ invited: [], failed: users.map(({ email }) => ({ email, error: data.error ?? "Unknown error" })) });
    }
  }

  async function removeArea(userId: string, area: string) {
    if (DEMO_MODE) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.user_id === userId
          ? { ...u, postcode_areas: u.postcode_areas.filter((a) => a !== area) }
          : u
      )
    );

    const supabase = createClient();
    await supabase
      .from("user_postcode_areas")
      .delete()
      .eq("user_id", userId)
      .eq("postcode_area", area);
  }

  return (
    <div className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/properties" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <div className="pe-users-header-right">
            <span className="pe-dash-user">{currentUserEmail}</span>
            <button className="pe-dash-signout" onClick={handleSignOut}>Sign out</button>
          </div>
        </div>
      </header>

      <section className="pe-dash-hero">
        <div className="pe-container pe-dash-hero-inner">
          <div>
            <h1 className="pe-dash-title">Users</h1>
          </div>
        </div>
        <div className="pe-dash-hero-deco-a" />
        <div className="pe-dash-hero-deco-b" />
      </section>

      <section className="pe-dash-filters-bar">
        <div className="pe-container pe-dash-filters-inner">
          <a href="/admin" className="pe-users-back">← Admin</a>
          <span className="pe-users-count">{users.length} user{users.length !== 1 ? "s" : ""}</span>
        </div>
      </section>

      <section className="pe-section pe-users-section">
        <div className="pe-container">

          {!readOnly && <div className="pe-invite-block">
            <div className="pe-invite-tabs">
              <button
                className={`pe-invite-tab${!showBulk ? " is-active" : ""}`}
                onClick={() => { setShowBulk(false); setInviteResult(null); }}
              >Invite user</button>
              <button
                className={`pe-invite-tab${showBulk ? " is-active" : ""}`}
                onClick={() => { setShowBulk(true); setInviteResult(null); }}
              >Bulk invite</button>
            </div>

            {!showBulk ? (
              <div className="pe-invite-single">
                <input
                  className="pe-invite-input"
                  type="email"
                  placeholder="Email address"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleInvite([{ email: inviteEmail.trim(), postcodes: invitePostcodes.split(",").map((p) => p.trim().toUpperCase()).filter(Boolean) }])}
                />
                <input
                  className="pe-invite-input pe-invite-input-postcodes"
                  type="text"
                  placeholder="Postcode areas e.g. N1, E2 (optional)"
                  value={invitePostcodes}
                  onChange={(e) => setInvitePostcodes(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleInvite([{ email: inviteEmail.trim(), postcodes: invitePostcodes.split(",").map((p) => p.trim().toUpperCase()).filter(Boolean) }])}
                />
                <button
                  className="pe-invite-btn"
                  onClick={() => handleInvite([{ email: inviteEmail.trim(), postcodes: invitePostcodes.split(",").map((p) => p.trim().toUpperCase()).filter(Boolean) }])}
                  disabled={inviting || !inviteEmail.trim().includes("@")}
                >
                  {inviting ? "Sending…" : "Send invite"}
                </button>
              </div>
            ) : (
              <div className="pe-invite-bulk">
                <textarea
                  className="pe-invite-textarea"
                  placeholder={"One entry per line — postcodes are optional:\nalice@example.com\nbob@example.com, N1, E2"}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  rows={5}
                />
                <div className="pe-invite-bulk-footer">
                  <span className="pe-invite-bulk-count">
                    {parseInvites(bulkText).length > 0
                      ? `${parseInvites(bulkText).length} user${parseInvites(bulkText).length !== 1 ? "s" : ""} detected`
                      : ""}
                  </span>
                  <button
                    className="pe-invite-btn"
                    onClick={() => handleInvite(parseInvites(bulkText))}
                    disabled={inviting || parseInvites(bulkText).length === 0}
                  >
                    {inviting ? "Sending…" : "Send invites"}
                  </button>
                </div>
              </div>
            )}

            {inviteResult && (
              <div className="pe-invite-results">
                {inviteResult.invited.length > 0 && (
                  <p className="pe-invite-result-ok">
                    {inviteResult.invited.length} invite{inviteResult.invited.length !== 1 ? "s" : ""} sent
                  </p>
                )}
                {inviteResult.failed.map(({ email, error }) => (
                  <p key={email} className="pe-invite-result-fail">
                    {email} — {error}
                  </p>
                ))}
              </div>
            )}
          </div>}

          <div className="pe-users-list">
            {users.map((u) => {
              const isOpen = expandedUserId === u.user_id;
              return (
                <div key={u.user_id} className={`pe-users-item${isOpen ? " is-open" : ""}`}>
                  <button
                    className="pe-users-row"
                    onClick={() => toggleUser(u.user_id)}
                    aria-expanded={isOpen}
                  >
                    <div className="pe-users-email-col">
                      <span className="pe-users-email">{u.email}</span>
                      <span className="pe-users-last-active">{fmtRelative(u.last_sign_in_at)}</span>
                    </div>
                    <div className="pe-users-row-right">
                      {u.is_admin && <span className="pe-users-badge">Admin</span>}
                      {u.postcode_areas.length > 0 && (
                        <span className="pe-users-area-count">
                          {u.postcode_areas.length} area{u.postcode_areas.length !== 1 ? "s" : ""}
                        </span>
                      )}
                      <svg className="pe-users-chevron" width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="pe-users-panel">
                      <p className="pe-users-panel-label">
                        {u.postcode_areas.length === 0
                          ? "No restrictions — all postcode areas are visible."
                          : "This user can only see properties in the following areas:"}
                      </p>
                      <div className="pe-users-areas-row">
                        {u.postcode_areas.map((area) => (
                          <span key={area} className="pe-users-area-chip">
                            {area}
                            {!readOnly && (
                              <button
                                className="pe-users-area-remove"
                                onClick={() => removeArea(u.user_id, area)}
                                title={`Remove ${area}`}
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                      {!readOnly && (
                        <div className="pe-users-add-row">
                          <input
                            className="pe-users-add-input"
                            type="text"
                            placeholder="Add postcode area e.g. N1"
                            value={addInputs[u.user_id] ?? ""}
                            onChange={(e) =>
                              setAddInputs((prev) => ({ ...prev, [u.user_id]: e.target.value }))
                            }
                            onKeyDown={(e) => e.key === "Enter" && addArea(u.user_id)}
                          />
                          <button
                            className="pe-users-add-btn"
                            onClick={() => addArea(u.user_id)}
                            disabled={!(addInputs[u.user_id] ?? "").trim()}
                          >
                            Add
                          </button>
                          {errors[u.user_id] && (
                            <span className="pe-users-error">{errors[u.user_id]}</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <style>{`
        .pe-users-header-right { display: flex; align-items: center; gap: 24px; }

        .pe-dash-filters-bar {
          background: var(--lomond-white); border-bottom: 1px solid var(--lomond-border);
          padding: 20px 0; position: sticky; top: 0; z-index: 40;
        }
        .pe-dash-filters-inner { display: flex; align-items: center; gap: 24px; }

        .pe-users-back {
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          color: var(--lomond-text); text-decoration: none; white-space: nowrap;
          transition: color 200ms ease;
        }
        .pe-users-back:hover { color: var(--lomond-main); }

        .pe-users-count {
          margin-left: auto; font-family: var(--font-primary); font-size: 13px;
          color: var(--lomond-text);
        }

        .pe-users-section { padding: 40px 0 80px; }

        .pe-invite-block {
          max-width: 720px; margin-bottom: 40px;
          border: 1px solid var(--lomond-border); background: var(--lomond-white);
        }

        .pe-invite-tabs { display: flex; border-bottom: 1px solid var(--lomond-border); }
        .pe-invite-tab {
          flex: 1; padding: 14px 20px; background: transparent; border: none;
          font-family: var(--font-primary); font-size: 13px; font-weight: var(--medium);
          color: var(--lomond-text); cursor: pointer; transition: all 150ms ease;
          border-bottom: 2px solid transparent; margin-bottom: -1px;
        }
        .pe-invite-tab:hover { color: var(--lomond-main); }
        .pe-invite-tab.is-active { color: var(--lomond-main); font-weight: var(--semi-bold); border-bottom-color: var(--lomond-main); }

        .pe-invite-single { display: flex; flex-wrap: wrap; gap: 10px; padding: 20px; }
        .pe-invite-input-postcodes { flex: 1.2; min-width: 200px; }

        .pe-invite-input {
          flex: 1; border: 1px solid #d7dcea; background: #f7f8fb;
          color: var(--lomond-main); padding: 9px 12px;
          font-family: var(--font-primary); font-size: 14px;
          outline: none; transition: border-color 200ms ease;
        }
        .pe-invite-input:focus { border-color: var(--lomond-secondary); background: var(--lomond-white); }

        .pe-invite-bulk { padding: 20px; display: flex; flex-direction: column; gap: 12px; }
        .pe-invite-textarea {
          width: 100%; border: 1px solid #d7dcea; background: #f7f8fb;
          color: var(--lomond-main); padding: 10px 12px;
          font-family: var(--font-primary); font-size: 13px; line-height: 1.6;
          outline: none; resize: vertical; transition: border-color 200ms ease;
          box-sizing: border-box;
        }
        .pe-invite-textarea:focus { border-color: var(--lomond-secondary); background: var(--lomond-white); }

        .pe-invite-bulk-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .pe-invite-bulk-count {
          font-family: var(--font-primary); font-size: 12px; color: var(--lomond-text);
        }

        .pe-invite-btn {
          background: var(--lomond-main); color: var(--lomond-white);
          border: 0; padding: 9px 24px; white-space: nowrap;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          cursor: pointer; transition: background 200ms ease;
        }
        .pe-invite-btn:hover:not(:disabled) { background: var(--lomond-secondary); }
        .pe-invite-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .pe-invite-results {
          border-top: 1px solid var(--lomond-border); padding: 14px 20px;
          display: flex; flex-direction: column; gap: 4px;
        }
        .pe-invite-result-ok {
          font-family: var(--font-primary); font-size: 13px;
          color: #1e8449; font-weight: var(--medium); margin: 0;
        }
        .pe-invite-result-fail {
          font-family: var(--font-primary); font-size: 13px; color: #c0392b; margin: 0;
        }

        .pe-users-list {
          display: flex; flex-direction: column; max-width: 720px;
          border: 1px solid var(--lomond-border);
        }

        .pe-users-item { border-bottom: 1px solid var(--lomond-border); }
        .pe-users-item:last-child { border-bottom: none; }

        .pe-users-row {
          width: 100%; display: flex; align-items: center; justify-content: space-between;
          padding: 18px 24px; background: var(--lomond-white); border: none;
          cursor: pointer; text-align: left; gap: 12px;
          transition: background 150ms ease;
        }
        .pe-users-row:hover { background: #f7f8fb; }
        .pe-users-item.is-open > .pe-users-row { background: #f7f8fb; }

        .pe-users-email-col { display: flex; flex-direction: column; gap: 2px; text-align: left; }
        .pe-users-email {
          font-family: var(--font-primary); font-size: 14px;
          font-weight: var(--medium); color: var(--lomond-main);
        }
        .pe-users-last-active {
          font-family: var(--font-primary); font-size: 12px; color: var(--lomond-text);
        }

        .pe-users-row-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }

        .pe-users-badge {
          padding: 2px 8px; font-family: var(--font-primary);
          font-size: 11px; font-weight: var(--semi-bold); letter-spacing: 0.06em;
          text-transform: uppercase; background: rgba(12,6,90,0.08); color: var(--lomond-main);
        }

        .pe-users-area-count {
          font-family: var(--font-primary); font-size: 12px; color: var(--lomond-text);
        }

        .pe-users-chevron {
          color: var(--lomond-text); transition: transform 220ms ease; flex-shrink: 0;
        }
        .pe-users-item.is-open .pe-users-chevron { transform: rotate(180deg); }

        .pe-users-panel {
          padding: 20px 24px 24px;
          background: #f7f8fb; border-top: 1px solid var(--lomond-border);
          display: flex; flex-direction: column; gap: 14px;
        }

        .pe-users-panel-label {
          font-family: var(--font-primary); font-size: 13px; color: var(--lomond-text);
          margin: 0; font-style: italic;
        }

        .pe-users-areas-row {
          display: flex; flex-wrap: wrap; gap: 8px; min-height: 10px;
        }

        .pe-users-area-chip {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 4px 8px 4px 12px;
          background: rgba(0,115,180,0.08); color: var(--lomond-secondary);
          font-family: var(--font-primary); font-size: 13px; font-weight: var(--semi-bold);
        }

        .pe-users-area-remove {
          background: none; border: none; cursor: pointer; padding: 0;
          color: inherit; font-size: 16px; line-height: 1;
          opacity: 0.6; transition: opacity 150ms ease; display: flex; align-items: center;
        }
        .pe-users-area-remove:hover { opacity: 1; }

        .pe-users-add-row { display: flex; align-items: center; gap: 10px; }

        .pe-users-add-input {
          width: 220px; border: 1px solid #d7dcea; background: var(--lomond-white);
          color: var(--lomond-main); padding: 8px 12px;
          font-family: var(--font-primary); font-size: 14px;
          outline: none; transition: border-color 200ms ease;
        }
        .pe-users-add-input:focus { border-color: var(--lomond-secondary); }

        .pe-users-add-btn {
          background: var(--lomond-main); color: var(--lomond-white);
          border: 0; padding: 8px 20px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          cursor: pointer; transition: background 200ms ease;
        }
        .pe-users-add-btn:hover:not(:disabled) { background: var(--lomond-secondary); }
        .pe-users-add-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .pe-users-error {
          font-family: var(--font-primary); font-size: 13px; color: #c0392b;
        }

        @keyframes peHeroBlueFade {
          from { opacity: 0; background-color: var(--lomond-white); filter: saturate(0.6); }
          to { opacity: 1; filter: saturate(1); }
        }

        .pe-dash-hero {
          background:
            linear-gradient(90deg, rgba(12, 6, 90, 0.97), rgba(12, 6, 90, 0.88)),
            radial-gradient(circle at 75% 35%, rgba(0, 115, 180, 0.45), transparent 40%),
            var(--lomond-main);
          color: var(--lomond-white); padding: 64px 0 72px;
          position: relative; overflow: hidden;
          animation: peHeroBlueFade 1100ms ease-out both;
        }
        .pe-dash-hero-inner {
          position: relative; z-index: 1; display: flex;
          align-items: flex-end; justify-content: space-between; gap: 48px;
        }
        .pe-dash-hero-deco-a {
          position: absolute; left: -80px; top: -120px;
          width: 320px; height: 520px; background: rgba(255,255,255,0.06); transform: rotate(-42deg);
        }
        .pe-dash-hero-deco-b {
          position: absolute; right: -100px; bottom: -80px;
          width: 280px; height: 460px; background: rgba(0,115,180,0.18); transform: rotate(42deg);
        }
        .pe-dash-title {
          margin: 8px 0 0; color: var(--lomond-white); font-family: var(--font-secondary);
          font-size: clamp(40px, 5vw, 64px); line-height: 1;
          font-weight: var(--semi-bold); letter-spacing: -1.2px;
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
