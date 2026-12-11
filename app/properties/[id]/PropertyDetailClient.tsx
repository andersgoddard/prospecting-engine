"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../utils/supabase/client";
import { DEMO_MODE } from "../../../utils/demo/mode";
import type { ProspectRow } from "../page";

const REMOVE_REASONS = [
  "Already Instructed",
  "Lead Converted",
  "Let OA",
  "Withdrawn from Market",
  "Don't Want",
  "Out of Area",
  "Other",
];

function fmt(val: string | number | null) {
  if (val === null || val === undefined || val === "" || val === "nan") return "—";
  return String(val);
}

function fmtDate(val: string | null) {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  return d.toLocaleDateString("en-GB");
}

function fmtPrice(val: number | null) {
  if (!val) return "—";
  return `£${val.toLocaleString("en-GB")}`;
}

function CopyButton({ text, light = false }: { text: string; light?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      className={`pe-copy-btn${light ? " pe-copy-btn--light" : ""}`}
      onClick={handleCopy}
      title="Copy to clipboard"
    >
      {copied ? (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2 7L5.5 10.5L12 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="5" y="1" width="8" height="9" rx="1" stroke="currentColor" strokeWidth="1.4" />
          <path d="M3 4H2a1 1 0 00-1 1v7a1 1 0 001 1h7a1 1 0 001-1v-1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}

function CopyCell({ value }: { value: string | null }) {
  const display = fmt(value);
  return (
    <div className="pe-copy-cell">
      <span className="pe-copy-cell-text">{display}</span>
      {display !== "—" && <CopyButton text={display} />}
    </div>
  );
}

export default function PropertyDetailClient({
  property,
  matches: initialMatches,
  userEmail,
  isAdminOrManager = false,
}: {
  property: ProspectRow;
  matches: ProspectRow[];
  userEmail: string | null;
  isAdminOrManager?: boolean;
}) {
  const router = useRouter();
  const [navList, setNavList] = useState<string[]>([]);
  const [matches, setMatches] = useState<ProspectRow[]>(initialMatches);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [removeReason, setRemoveReason] = useState("");
  const [removeNote, setRemoveNote] = useState("");

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("pe_property_list");
      if (stored) setNavList(JSON.parse(stored));
    } catch {}
  }, []);

  const currentId = property.propalt_property_id ?? "";
  const currentIndex = navList.indexOf(currentId);
  const prevId = currentIndex > 0 ? navList[currentIndex - 1] : null;
  const nextId = currentIndex !== -1 && currentIndex < navList.length - 1 ? navList[currentIndex + 1] : null;

  async function handleSignOut() {
    if (DEMO_MODE) {
      window.location.href = "/login";
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function handleRemove() {
    if (!removeReason) return;
    const propId = property.propalt_property_id ?? "";
    const brandId = property.brand_id;
    const address = property.propalt_address ?? "";

    if (["Don't Want", "Lead Converted", "Already Instructed", "Let OA", "Withdrawn from Market"].includes(removeReason)) {
      if (DEMO_MODE) {
        setShowRemoveModal(false);
        router.push(nextId ? `/properties/${nextId}` : "/properties");
        return;
      }

      const table = ["Lead Converted", "Already Instructed"].includes(removeReason)
        ? "converted_properties"
        : "excluded_properties";
      const supabase = createClient();
      const { error } = await supabase.from(table).upsert(
        { propalt_property_id: propId, brand_id: brandId, reason: removeReason, address },
        { onConflict: "propalt_property_id" }
      );
      if (error) {
        alert(`Failed to save: ${error.message}`);
        return;
      }
    }

    try {
      const existing = JSON.parse(localStorage.getItem("pe_removed") ?? "[]");
      const next = Array.from(new Set([...existing, propId]));
      localStorage.setItem("pe_removed", JSON.stringify(next));
      const log = JSON.parse(localStorage.getItem("pe_removed_log") ?? "[]");
      log.push({ id: propId, reason: removeReason, note: removeNote, at: new Date().toISOString() });
      localStorage.setItem("pe_removed_log", JSON.stringify(log));
    } catch {}

    setShowRemoveModal(false);
    router.push(nextId ? `/properties/${nextId}` : "/properties");
  }

  async function handleNotOwner(contactCode: string) {
    if (DEMO_MODE) {
      const remaining = matches.filter((m) => m.contact_code !== contactCode);
      if (remaining.length === 0) {
        router.push(nextId ? `/properties/${nextId}` : "/properties");
      } else {
        setMatches(remaining);
      }
      return;
    }

    const supabase = createClient();
    const { error } = await supabase
      .from("excluded_contacts")
      .upsert({ contact_code: contactCode }, { onConflict: "contact_code" });
    if (error) return;
    const remaining = matches.filter((m) => m.contact_code !== contactCode);
    if (remaining.length === 0) {
      router.push(nextId ? `/properties/${nextId}` : "/properties");
    } else {
      setMatches(remaining);
    }
  }

  return (
    <div className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/properties" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <div className="pe-dash-header-right">
            <div className="pe-dash-header-top-row">
              {userEmail && <span className="pe-dash-user">{userEmail}</span>}
              <button className="pe-dash-signout" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
            {isAdminOrManager && (
              <a href="/admin" className="pe-dash-mgmt-link">Management Dashboard</a>
            )}
          </div>
        </div>
      </header>

      <section className="pe-detail-hero">
        {prevId && (
          <button className="pe-detail-nav pe-detail-nav--prev" onClick={() => router.push(`/properties/${prevId}`)} title="Previous property">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M13 4L7 10L13 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        {nextId && (
          <button className="pe-detail-nav pe-detail-nav--next" onClick={() => router.push(`/properties/${nextId}`)} title="Next property">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M7 4L13 10L7 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        <div className="pe-container pe-detail-hero-inner">
          <div className="pe-detail-hero-content">
            <div className="pe-detail-breadcrumb-row">
              <a href="/properties" className="pe-detail-breadcrumb">← Back to Properties</a>
              {currentIndex !== -1 && navList.length > 0 && (
                <span className="pe-detail-nav-counter">{currentIndex + 1} of {navList.length}</span>
              )}
            </div>
            <div className="pe-detail-title-row">
              <h1 className="pe-detail-title">
                {property.propalt_address || "Unknown address"}
              </h1>
              {property.propalt_address && (
                <CopyButton text={property.propalt_address} light />
              )}
            </div>
            <div className="pe-detail-hero-actions">
              <button className="pe-detail-remove-btn" onClick={() => { setRemoveReason(""); setRemoveNote(""); setShowRemoveModal(true); }}>
                Remove from call list
              </button>
            </div>
          </div>
        </div>
        <div className="pe-dash-hero-deco-a" />
        <div className="pe-dash-hero-deco-b" />
      </section>

      <section className="pe-section pe-detail-meta-section">
        <div className="pe-container">
          {(() => {
            const listedDay = property.listed_date?.slice(0, 10);
            const eventDay = property.event_date?.slice(0, 10);
            const showDateReduced = eventDay && listedDay && eventDay !== listedDay;
            const showOriginalPrice =
              property.first_listed_price &&
              property.price &&
              property.first_listed_price > property.price;
            return (
              <div className="pe-detail-meta-grid">
                <div className="pe-detail-meta-item">
                  <span className="pe-detail-meta-label">Price</span>
                  <span className="pe-detail-meta-value">{fmtPrice(property.price)}</span>
                </div>
                <div className="pe-detail-meta-item">
                  <span className="pe-detail-meta-label">Brand</span>
                  <span className="pe-detail-meta-value">{fmt(property.brand_name)}</span>
                </div>
                <div className="pe-detail-meta-item">
                  <span className="pe-detail-meta-label">Listing status</span>
                  <span className="pe-detail-meta-value">{fmt(property.listing_status)}</span>
                </div>
                <div className="pe-detail-meta-item">
                  <span className="pe-detail-meta-label">Listed date</span>
                  <span className="pe-detail-meta-value">{fmtDate(property.listed_date)}</span>
                </div>
                {showDateReduced && (
                  <div className="pe-detail-meta-item">
                    <span className="pe-detail-meta-label">Date Reduced</span>
                    <span className="pe-detail-meta-value">{fmtDate(property.event_date)}</span>
                  </div>
                )}
                {showOriginalPrice && (
                  <div className="pe-detail-meta-item">
                    <span className="pe-detail-meta-label">Original price</span>
                    <span className="pe-detail-meta-value">{fmtPrice(property.first_listed_price)}</span>
                  </div>
                )}
                <div className="pe-detail-meta-item">
                  <span className="pe-detail-meta-label">Last sold</span>
                  <span className="pe-detail-meta-value">{fmtDate(property.last_sold_date)}</span>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

<section className="pe-section pe-detail-matches-section">
        <div className="pe-container">
          <h2 className="pe-detail-section-heading">Matching contacts</h2>
          <div className="pe-dash-table-wrap">
            <table className="pe-dash-table">
              <thead>
                <tr>
                  <th>Contact Name</th>
                  <th>Contact Type</th>
                  <th>Contact Code</th>
                  <th>Property Code</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Branch</th>
                  <th>Registered</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m) => (
                  <tr key={m.id}>
                    <td className="pe-dash-name"><CopyCell value={m.name} /></td>
                    <td className="pe-dash-meta">{fmt(m.contact_type)}</td>
                    <td className="pe-dash-code"><CopyCell value={m.contact_code} /></td>
                    <td className="pe-dash-code"><CopyCell value={m.property_code} /></td>
                    <td className="pe-dash-meta">{fmt(m.type)}</td>
                    <td className="pe-dash-meta">{fmt(m.status)}</td>
                    <td className="pe-dash-meta">{fmt(m.branch)}</td>
                    <td className="pe-dash-meta">{fmtDate(m.registered)}</td>
                    <td className="pe-dash-action-cell">
                      <button
                        className="pe-not-owner-btn"
                        onClick={() => m.contact_code && handleNotOwner(m.contact_code)}
                        title="Not the Owner"
                      >
                        Not the Owner
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {showRemoveModal && (
        <div className="pe-modal-overlay" onClick={() => setShowRemoveModal(false)}>
          <div className="pe-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="pe-modal-title">Remove from call list</h2>
            <p className="pe-modal-address">{property.propalt_address}</p>
            <p className="pe-modal-label">Why are you removing this property?</p>
            <div className="pe-modal-reasons">
              {REMOVE_REASONS.map((r) => (
                <label key={r} className={`pe-modal-reason${removeReason === r ? " is-selected" : ""}`}>
                  <input type="radio" name="reason" value={r} checked={removeReason === r} onChange={() => setRemoveReason(r)} />
                  {r}
                </label>
              ))}
            </div>
            {removeReason === "Other" && (
              <textarea
                className="pe-modal-note"
                placeholder="Add a note (optional)"
                rows={3}
                value={removeNote}
                onChange={(e) => setRemoveNote(e.target.value)}
              />
            )}
            <div className="pe-modal-actions">
              <button className="pe-modal-cancel" onClick={() => setShowRemoveModal(false)}>Cancel</button>
              <button className="pe-modal-confirm" onClick={handleRemove} disabled={!removeReason}>Remove</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .pe-dash-header-right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
        .pe-dash-header-top-row { display: flex; align-items: center; gap: 24px; }
        .pe-dash-mgmt-link {
          display: inline-block;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          color: #fff; text-decoration: none;
          background: #0073B4; border: 1px solid #0073B4; padding: 9px 20px;
          transition: background 200ms ease, border-color 200ms ease;
          white-space: nowrap;
        }
        .pe-dash-mgmt-link:hover { background: #005f96; border-color: #005f96; }
        .pe-dash-user { color: var(--lomond-text); font-size: 14px; }
        .pe-dash-signout {
          background: transparent; border: 1px solid var(--lomond-border);
          color: var(--lomond-main); padding: 8px 18px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          cursor: pointer; transition: border-color 240ms ease, color 240ms ease;
        }
        .pe-dash-signout:hover { border-color: var(--lomond-secondary); color: var(--lomond-secondary); }

        .pe-detail-hero {
          background:
            linear-gradient(90deg, rgba(12, 6, 90, 0.97), rgba(12, 6, 90, 0.88)),
            radial-gradient(circle at 75% 35%, rgba(0, 115, 180, 0.45), transparent 40%),
            var(--lomond-main);
          color: var(--lomond-white);
          height: 280px; display: flex; flex-direction: column; justify-content: center;
          position: relative; overflow: hidden;
        }
        .pe-detail-hero-inner {
          position: relative; z-index: 1; display: flex;
          align-items: flex-end; justify-content: space-between; gap: 48px;
        }
        .pe-detail-breadcrumb-row { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
        .pe-detail-breadcrumb {
          color: rgba(255,255,255,0.65); font-family: var(--font-primary);
          font-size: 14px; font-weight: var(--medium); text-decoration: none;
          letter-spacing: 0.02em; transition: color 200ms ease;
        }
        .pe-detail-breadcrumb:hover { color: var(--lomond-white); }
        .pe-detail-nav-counter {
          color: rgba(255,255,255,0.45); font-family: var(--font-primary);
          font-size: 13px; font-weight: var(--medium);
        }
        .pe-detail-nav {
          position: absolute; top: 50%; transform: translateY(-50%); z-index: 2;
          background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
          color: rgba(255,255,255,0.8); width: 44px; height: 44px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: background 200ms ease, color 200ms ease;
        }
        .pe-detail-nav:hover { background: rgba(255,255,255,0.2); color: var(--lomond-white); }
        .pe-detail-nav--prev { left: 16px; }
        .pe-detail-nav--next { right: 16px; }
        .pe-detail-title-row { display: flex; align-items: flex-start; gap: 12px; }
        .pe-detail-title-row .pe-copy-btn { margin-top: 10px; flex-shrink: 0; }
        .pe-detail-title {
          margin: 0; color: var(--lomond-white); font-family: var(--font-secondary);
          font-size: clamp(28px, 4vw, 52px); line-height: 1.1;
          font-weight: var(--semi-bold); letter-spacing: -0.8px;
        }

        .pe-detail-meta-section { padding: 36px 0; background: #f7f8fb; border-bottom: 1px solid var(--lomond-border); }
        .pe-detail-meta-grid {
          display: flex; flex-wrap: wrap; justify-content: center; gap: 20px 48px;
        }
        .pe-detail-meta-item { display: flex; flex-direction: column; gap: 4px; align-items: center; text-align: center; }
        .pe-detail-meta-label {
          font-family: var(--font-primary); font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.07em; text-transform: uppercase; color: var(--lomond-text);
        }
        .pe-detail-meta-value {
          font-family: var(--font-primary); font-size: 15px; font-weight: var(--medium);
          color: var(--lomond-main);
        }

        .pe-detail-matches-section { padding: 40px 0 72px; }
        .pe-detail-section-heading {
          font-family: var(--font-secondary); font-size: 28px; font-weight: var(--semi-bold);
          color: var(--lomond-main); letter-spacing: -0.4px; margin: 0 0 24px;
        }

        .pe-dash-table-wrap { overflow-x: auto; }
        .pe-dash-table { width: 100%; border-collapse: collapse; font-family: var(--font-primary); font-size: 13px; }
        .pe-dash-table thead tr { border-bottom: 2px solid var(--lomond-main); }
        .pe-dash-table th {
          text-align: left; padding: 0 16px 12px; color: var(--lomond-main);
          font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap;
        }
        .pe-dash-table th:first-child, .pe-dash-table td:first-child { padding-left: 0; }
        .pe-dash-table tbody tr { border-bottom: 1px solid var(--lomond-border); transition: background 160ms ease; }
        .pe-dash-table td { padding: 14px 16px; vertical-align: middle; }
        .pe-dash-name { color: var(--lomond-main); font-weight: var(--medium); max-width: 180px; }
        .pe-dash-code { color: var(--lomond-text); font-family: monospace; font-size: 12px; white-space: nowrap; }
        .pe-dash-meta { color: var(--lomond-text); white-space: nowrap; }

        .pe-copy-cell { display: flex; align-items: center; gap: 6px; min-width: 0; }
        .pe-copy-cell-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; flex: 1; }

        .pe-copy-btn {
          flex-shrink: 0; background: none; border: none; padding: 3px;
          cursor: pointer; color: #c0c8dc; border-radius: 3px;
          display: inline-flex; align-items: center; justify-content: center;
          transition: color 160ms ease, background 160ms ease;
        }
        .pe-copy-btn:hover { color: var(--lomond-secondary); background: rgba(0,115,180,0.08); }
        .pe-copy-btn--light { color: rgba(255,255,255,0.4); }
        .pe-copy-btn--light:hover { color: var(--lomond-white); background: rgba(255,255,255,0.12); }

        .pe-dash-action-cell { white-space: nowrap; padding-right: 0; }
        .pe-not-owner-btn {
          background: none; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 4px 10px; font-family: var(--font-primary); font-size: 12px;
          font-weight: var(--medium); cursor: pointer; white-space: nowrap;
          transition: border-color 160ms ease, color 160ms ease;
        }
        .pe-not-owner-btn:hover { border-color: #c0392b; color: #c0392b; }

        .pe-detail-hero-content { width: 100%; }
        .pe-detail-hero-actions { margin-top: 20px; display: flex; justify-content: center; }
        .pe-detail-remove-btn {
          background: var(--lomond-secondary); border: none;
          color: #fff; padding: 8px 18px;
          font-family: var(--font-primary); font-size: 13px; font-weight: var(--medium);
          cursor: pointer; transition: background 160ms ease;
        }
        .pe-detail-remove-btn:hover { background: #005a8e; }

        .pe-modal-overlay {
          position: fixed; inset: 0; background: rgba(12,6,90,0.4);
          z-index: 100; display: flex; align-items: center; justify-content: center;
        }
        .pe-modal {
          background: var(--lomond-white); border-top: 4px solid var(--lomond-main);
          padding: 36px 40px 40px; max-width: 480px; width: 100%;
          box-shadow: 0 24px 48px rgba(12,6,90,0.18);
        }
        .pe-modal-title {
          margin: 0 0 6px; font-family: var(--font-secondary); font-size: 24px;
          font-weight: var(--semi-bold); color: var(--lomond-main); letter-spacing: -0.3px;
        }
        .pe-modal-address {
          margin: 0 0 24px; font-family: var(--font-primary); font-size: 14px;
          color: var(--lomond-text);
        }
        .pe-modal-label {
          margin: 0 0 12px; font-family: var(--font-primary); font-size: 14px;
          font-weight: var(--semi-bold); color: var(--lomond-main);
        }
        .pe-modal-reasons { display: flex; flex-direction: column; gap: 6px; }
        .pe-modal-reason {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 14px; border: 1px solid #d7dcea; cursor: pointer;
          font-family: var(--font-primary); font-size: 14px; color: var(--lomond-main);
          transition: border-color 160ms ease, background 160ms ease;
        }
        .pe-modal-reason input[type="radio"] { accent-color: var(--lomond-secondary); flex-shrink: 0; }
        .pe-modal-reason.is-selected { border-color: var(--lomond-secondary); background: rgba(0,115,180,0.04); }
        .pe-modal-note {
          margin-top: 12px; width: 100%; border: 1px solid #d7dcea; padding: 10px 14px;
          font-family: var(--font-primary); font-size: 14px; color: var(--lomond-main);
          outline: none; resize: vertical; box-sizing: border-box;
          transition: border-color 200ms ease;
        }
        .pe-modal-note:focus { border-color: var(--lomond-secondary); }
        .pe-modal-actions { display: flex; gap: 12px; margin-top: 24px; justify-content: flex-end; }
        .pe-modal-cancel {
          background: transparent; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 10px 20px; font-family: var(--font-primary); font-size: 14px;
          font-weight: var(--medium); cursor: pointer; transition: border-color 200ms ease;
        }
        .pe-modal-cancel:hover { border-color: var(--lomond-main); color: var(--lomond-main); }
        .pe-modal-confirm {
          background: #c0392b; border: 0; color: #fff;
          padding: 10px 24px; font-family: var(--font-primary); font-size: 14px;
          font-weight: var(--semi-bold); cursor: pointer; transition: background 200ms ease;
        }
        .pe-modal-confirm:hover:not(:disabled) { background: #a93226; }
        .pe-modal-confirm:disabled { opacity: 0.5; cursor: not-allowed; }

        @media (max-width: 900px) {
          .pe-detail-hero-inner { flex-direction: column; align-items: flex-start; }
        }
      `}</style>
    </div>
  );
}
