"use client";

import React, { useState } from "react";
import { createClient } from "../../../utils/supabase/client";
import { DEMO_MODE } from "../../../utils/demo/mode";
import type { OutcomeRecord } from "./page";

type ReasonFilter = "all" | "Lead Converted" | "Already Instructed" | "excluded";

const LEAD_STATUSES = [
  "Pre Appraisal",
  "Valued",
  "Valued - Lost",
  "Instructed",
  "Withdrawn",
  "Let Agreed",
  "Let",
] as const;

const FILTERS: { value: ReasonFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Lead Converted", label: "Lead Converted" },
  { value: "Already Instructed", label: "Already Instructed" },
  { value: "excluded", label: "Excluded" },
];

function fmtDate(val: string | null | undefined) {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  return d.toLocaleDateString("en-GB");
}

function statusSlug(s: string) {
  return s.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export default function OutcomesClient({
  outcomes: initialOutcomes,
  currentUserEmail,
  readOnly = false,
}: {
  outcomes: OutcomeRecord[];
  currentUserEmail: string;
  readOnly?: boolean;
}) {
  const [filter, setFilter] = useState<ReasonFilter>("all");
  const [records, setRecords] = useState<OutcomeRecord[]>(initialOutcomes);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});

  async function handleSignOut() {
    if (DEMO_MODE) {
      window.location.href = "/login";
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  function updateLocal(id: string, patch: Partial<OutcomeRecord>) {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function handleReclassify(id: string) {
    if (DEMO_MODE) {
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, reason: "Lead Converted" } : r)));
      setExpandedId(null);
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("converted_properties")
      .update({ reason: "Lead Converted" })
      .eq("id", id);
    if (error) {
      console.error("reclassify failed:", error);
      setSaveErrors((prev) => ({ ...prev, [id]: error.message }));
    } else {
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, reason: "Lead Converted" } : r)));
      setExpandedId(null);
    }
  }

  async function handleReintroduce(id: string) {
    if (DEMO_MODE) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.from("excluded_properties").delete().eq("id", id);
    if (error) {
      console.error("reintroduce failed:", error);
      setSaveErrors((prev) => ({ ...prev, [id]: error.message }));
    } else {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  }

  async function handleSave(id: string) {
    const record = records.find((r) => r.id === id);
    if (!record) return;
    if (DEMO_MODE) {
      setSavedId(id);
      setTimeout(() => setSavedId((prev) => (prev === id ? null : prev)), 2500);
      return;
    }
    setSavingId(id);
    setSavedId(null);
    const supabase = createClient();
    const { error } = await supabase
      .from("converted_properties")
      .update({
        lead_status: record.lead_status,
        valuation_date: record.valuation_date,
        instruction_date: record.instruction_date,
        move_in_date: record.move_in_date,
        fee_type: record.fee_type,
        fee_value: record.fee_value,
        monthly_rental: record.monthly_rental,
      })
      .eq("id", id);
    setSavingId(null);
    if (error) {
      console.error("save failed:", error);
      setSaveErrors((prev) => ({ ...prev, [id]: error.message }));
    } else {
      setSaveErrors((prev) => { const n = { ...prev }; delete n[id]; return n; });
      setSavedId(id);
      setTimeout(() => setSavedId((prev) => (prev === id ? null : prev)), 2500);
    }
  }

  const filtered =
    filter === "all" ? records
    : filter === "excluded" ? records.filter((o) => o.source === "excluded")
    : records.filter((o) => o.reason === filter);

  return (
    <div className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/properties" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <div className="pe-oc-header-right">
            <span className="pe-dash-user">{currentUserEmail}</span>
            <button className="pe-dash-signout" onClick={handleSignOut}>Sign out</button>
          </div>
        </div>
      </header>

      <section className="pe-dash-hero">
        <div className="pe-container pe-dash-hero-inner">
          <div>
            <h1 className="pe-dash-title">Outcomes</h1>
          </div>
        </div>
        <div className="pe-dash-hero-deco-a" />
        <div className="pe-dash-hero-deco-b" />
      </section>

      <section className="pe-dash-filters-bar">
        <div className="pe-container pe-dash-filters-inner">
          <a href="/admin" className="pe-oc-back">← Admin</a>
          <div className="pe-dash-status-filters">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                className={`pe-dash-filter-btn${filter === value ? " is-active" : ""}`}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="pe-oc-count">{filtered.length} record{filtered.length !== 1 ? "s" : ""}</span>
        </div>
      </section>

      <section className="pe-section pe-oc-table-section">
        <div className="pe-container">
          {filtered.length === 0 ? (
            <p className="pe-large-copy">No records here yet.</p>
          ) : (
            <div className="pe-dash-table-wrap">
              <table className="pe-dash-table">
                <thead>
                  <tr>
                    <th>Address</th>
                    <th>Lead Status</th>
                    <th>Reason</th>
                    <th>Date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => {
                    const isOpen = expandedId === o.id;
                    const status = o.lead_status || "Pre Appraisal";
                    const feeType = o.fee_type || "percent";
                    const isConverted = o.source === "converted" && o.reason === "Lead Converted";
                    const isInstructed = o.source === "converted" && o.reason === "Already Instructed";
                    const isExcluded = o.source === "excluded";

                    return (
                      <React.Fragment key={o.id}>
                        <tr
                          className={`pe-oc-row${isOpen ? " is-open" : ""}`}
                          onClick={() => setExpandedId(isOpen ? null : o.id)}
                        >
                          <td className="pe-oc-address">{o.address || "—"}</td>
                          <td className="pe-oc-status-cell">
                            {isConverted ? (
                              <span className={`pe-oc-status-badge pe-oc-status-${statusSlug(status)}`}>
                                {status}
                              </span>
                            ) : <span className="pe-oc-status-blank">—</span>}
                          </td>
                          <td className="pe-oc-reason-cell">
                            <span className={`pe-outcome-badge${isConverted ? " is-converted" : isInstructed ? " is-instructed" : " is-excluded"}`}>
                              {o.reason}
                            </span>
                          </td>
                          <td className="pe-dash-meta">{fmtDate(o.created_at)}</td>
                          <td className="pe-oc-chevron-cell">
                            <svg className={`pe-oc-chevron${isOpen ? " is-open" : ""}`} width="14" height="14" viewBox="0 0 14 14" fill="none">
                              <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="pe-oc-detail-row">
                            <td colSpan={5}>

                              {isExcluded && (
                                <div className="pe-oc-detail-panel pe-oc-detail-panel--simple" onClick={(e) => e.stopPropagation()}>
                                  <p className="pe-oc-action-note">
                                    This property was excluded with reason: <strong>{o.reason}</strong>. Removing it from the excluded list will return it to the main properties view.
                                  </p>
                                  {!readOnly && (
                                    <div className="pe-oc-save-row">
                                      <button className="pe-oc-reintroduce-btn" onClick={() => handleReintroduce(o.id)}>
                                        Re-introduce to properties list
                                      </button>
                                      {saveErrors[o.id] && <span className="pe-oc-save-error">{saveErrors[o.id]}</span>}
                                    </div>
                                  )}
                                </div>
                              )}

                              {isInstructed && (
                                <div className="pe-oc-detail-panel pe-oc-detail-panel--simple" onClick={(e) => e.stopPropagation()}>
                                  <p className="pe-oc-action-note">
                                    If you have since been appointed to let this property, mark it as a converted lead to begin tracking the outcome.
                                  </p>
                                  {!readOnly && (
                                    <div className="pe-oc-save-row">
                                      <button className="pe-oc-reclassify-btn" onClick={() => handleReclassify(o.id)}>
                                        Mark lead as converted
                                      </button>
                                      {saveErrors[o.id] && <span className="pe-oc-save-error">{saveErrors[o.id]}</span>}
                                    </div>
                                  )}
                                </div>
                              )}

                              {isConverted && (
                                <div className="pe-oc-detail-panel" onClick={(e) => e.stopPropagation()}>
                                  <div className="pe-oc-fields-section">
                                    <div className="pe-oc-field" style={{ maxWidth: 240 }}>
                                      <label className="pe-oc-field-label">Lead Status</label>
                                      <select
                                        className="pe-oc-select"
                                        value={status}
                                        onChange={(e) => updateLocal(o.id, { lead_status: e.target.value })}
                                        disabled={readOnly}
                                      >
                                        {LEAD_STATUSES.map((s) => (
                                          <option key={s} value={s}>{s}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>

                                  <div className="pe-oc-fields-section pe-oc-fields-row">
                                    <div className="pe-oc-field">
                                      <label className="pe-oc-field-label">Valuation Date</label>
                                      <input type="date" className="pe-oc-input"
                                        value={o.valuation_date || ""}
                                        onChange={(e) => updateLocal(o.id, { valuation_date: e.target.value || null })}
                                        disabled={readOnly}
                                      />
                                    </div>
                                    <div className="pe-oc-field">
                                      <label className="pe-oc-field-label">Instruction Date</label>
                                      <input type="date" className="pe-oc-input"
                                        value={o.instruction_date || ""}
                                        onChange={(e) => updateLocal(o.id, { instruction_date: e.target.value || null })}
                                        disabled={readOnly}
                                      />
                                    </div>
                                    <div className="pe-oc-field">
                                      <label className="pe-oc-field-label">Move-in Date</label>
                                      <input type="date" className="pe-oc-input"
                                        value={o.move_in_date || ""}
                                        onChange={(e) => updateLocal(o.id, { move_in_date: e.target.value || null })}
                                        disabled={readOnly}
                                      />
                                    </div>
                                  </div>

                                  <div className="pe-oc-fields-section pe-oc-fields-row">
                                    <div className="pe-oc-field">
                                      <label className="pe-oc-field-label">Fee</label>
                                      <div className="pe-oc-fee-row">
                                        <div className="pe-oc-fee-toggle">
                                          <button
                                            className={`pe-oc-fee-btn${feeType === "percent" ? " is-active" : ""}`}
                                            onClick={() => updateLocal(o.id, { fee_type: "percent" })}
                                            disabled={readOnly}
                                          >%</button>
                                          <button
                                            className={`pe-oc-fee-btn${feeType === "cash" ? " is-active" : ""}`}
                                            onClick={() => updateLocal(o.id, { fee_type: "cash" })}
                                            disabled={readOnly}
                                          >£</button>
                                        </div>
                                        <input
                                          type="number"
                                          className="pe-oc-input pe-oc-input--num"
                                          placeholder={feeType === "percent" ? "e.g. 10" : "e.g. 1200"}
                                          value={o.fee_value ?? ""}
                                          onChange={(e) => updateLocal(o.id, { fee_value: e.target.value === "" ? null : parseFloat(e.target.value) })}
                                          min="0"
                                          step={feeType === "percent" ? "0.1" : "1"}
                                          disabled={readOnly}
                                        />
                                      </div>
                                    </div>
                                    <div className="pe-oc-field">
                                      <label className="pe-oc-field-label">Monthly Rental</label>
                                      <div className="pe-oc-prefix-wrap">
                                        <span className="pe-oc-prefix">£</span>
                                        <input
                                          type="number"
                                          className="pe-oc-input pe-oc-input--num pe-oc-input--prefixed"
                                          placeholder="e.g. 1500"
                                          value={o.monthly_rental ?? ""}
                                          onChange={(e) => updateLocal(o.id, { monthly_rental: e.target.value === "" ? null : parseFloat(e.target.value) })}
                                          min="0" step="1"
                                          disabled={readOnly}
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  {(() => {
                                    const companyFee =
                                      feeType === "cash" && o.fee_value != null
                                        ? o.fee_value
                                        : feeType === "percent" && o.fee_value != null && o.monthly_rental != null
                                        ? o.monthly_rental * 12 * (o.fee_value / 100)
                                        : null;
                                    return companyFee != null ? (
                                      <div className="pe-oc-company-fee">
                                        <span className="pe-oc-company-fee-label">Company Fee</span>
                                        <span className="pe-oc-company-fee-value">
                                          {new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(companyFee)}
                                        </span>
                                      </div>
                                    ) : null;
                                  })()}

                                  {!readOnly && (
                                    <div className="pe-oc-save-row">
                                      <button
                                        className="pe-oc-save-btn"
                                        onClick={() => handleSave(o.id)}
                                        disabled={savingId === o.id}
                                      >
                                        {savingId === o.id ? "Saving…" : "Save"}
                                      </button>
                                      {savedId === o.id && <span className="pe-oc-saved-confirm">Saved</span>}
                                      {saveErrors[o.id] && <span className="pe-oc-save-error">{saveErrors[o.id]}</span>}
                                    </div>
                                  )}
                                </div>
                              )}

                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <style>{`
        .pe-oc-header-right { display: flex; align-items: center; gap: 24px; }

        .pe-dash-filters-bar {
          background: var(--lomond-white); border-bottom: 1px solid var(--lomond-border);
          padding: 20px 0; position: sticky; top: 0; z-index: 40;
        }
        .pe-dash-filters-inner { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }

        .pe-oc-back {
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          color: var(--lomond-text); text-decoration: none; white-space: nowrap;
          transition: color 200ms ease;
        }
        .pe-oc-back:hover { color: var(--lomond-main); }

        .pe-oc-count {
          margin-left: auto; font-family: var(--font-primary); font-size: 13px;
          color: var(--lomond-text);
        }

        .pe-dash-status-filters { display: flex; gap: 6px; flex-wrap: wrap; }
        .pe-dash-filter-btn {
          background: transparent; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 7px 14px; font-family: var(--font-primary); font-size: 13px;
          font-weight: var(--medium); cursor: pointer; transition: all 200ms ease;
        }
        .pe-dash-filter-btn:hover, .pe-dash-filter-btn.is-active {
          background: var(--lomond-main); border-color: var(--lomond-main); color: var(--lomond-white);
        }

        .pe-oc-table-section { padding-top: 40px; }

        .pe-dash-table-wrap { overflow-x: auto; }
        .pe-dash-table {
          width: 100%; border-collapse: collapse;
          font-family: var(--font-primary); font-size: 13px;
        }
        .pe-dash-table thead tr { border-bottom: 2px solid var(--lomond-main); }
        .pe-dash-table th {
          text-align: left; padding: 0 16px 12px; color: var(--lomond-main);
          font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap;
        }
        .pe-dash-table th:first-child, .pe-dash-table td:first-child { padding-left: 0; }
        .pe-dash-table td { padding: 14px 16px; vertical-align: middle; }

        .pe-oc-row { border-bottom: 1px solid var(--lomond-border); cursor: pointer; transition: background 150ms ease; }
        .pe-oc-row:hover, .pe-oc-row.is-open { background: #f7f8fb; }
        .pe-oc-detail-row { border-bottom: 1px solid var(--lomond-border); }
        .pe-oc-detail-row td { padding: 0; }

        .pe-oc-address { color: var(--lomond-main); font-weight: var(--medium); }
        .pe-oc-reason-cell, .pe-oc-status-cell { white-space: nowrap; }
        .pe-dash-meta { color: var(--lomond-text); white-space: nowrap; }
        .pe-oc-status-blank { color: var(--lomond-text); }

        .pe-oc-chevron-cell { width: 32px; padding-right: 0 !important; }
        .pe-oc-chevron { color: var(--lomond-text); transition: transform 220ms ease; }
        .pe-oc-chevron.is-open { transform: rotate(180deg); }

        .pe-outcome-badge {
          display: inline-block; padding: 3px 10px;
          font-family: var(--font-primary); font-size: 11px;
          font-weight: var(--semi-bold); letter-spacing: 0.05em; text-transform: uppercase;
        }
        .pe-outcome-badge.is-converted  { background: rgba(0,115,180,0.1); color: var(--lomond-secondary); }
        .pe-outcome-badge.is-instructed { background: rgba(12,6,90,0.08); color: var(--lomond-main); }
        .pe-outcome-badge.is-excluded   { background: #f0f1f5; color: #6b6f80; }

        .pe-oc-status-badge {
          display: inline-block; padding: 3px 10px;
          font-family: var(--font-primary); font-size: 11px;
          font-weight: var(--semi-bold); letter-spacing: 0.04em; text-transform: uppercase;
        }
        .pe-oc-status-pre-appraisal  { background: #f0f1f5; color: #6b6f80; }
        .pe-oc-status-valued          { background: rgba(0,115,180,0.1); color: var(--lomond-secondary); }
        .pe-oc-status-valued-lost     { background: rgba(192,57,43,0.08); color: #c0392b; }
        .pe-oc-status-instructed      { background: rgba(39,174,96,0.1); color: #1e8449; }
        .pe-oc-status-withdrawn       { background: #f0f1f5; color: #6b6f80; }
        .pe-oc-status-let-agreed      { background: rgba(230,126,34,0.1); color: #d35400; }
        .pe-oc-status-let             { background: rgba(39,174,96,0.15); color: #1a6b3a; }

        .pe-oc-detail-panel {
          padding: 24px 0 28px;
          display: flex; flex-direction: column; gap: 20px;
        }
        .pe-oc-detail-panel--simple { padding: 20px 0 24px; gap: 14px; }

        .pe-oc-action-note {
          font-family: var(--font-primary); font-size: 13px; color: var(--lomond-text);
          margin: 0; max-width: 560px; line-height: 1.6;
        }

        .pe-oc-fields-section { display: flex; flex-direction: column; }
        .pe-oc-fields-row { flex-direction: row; flex-wrap: wrap; gap: 24px; }

        .pe-oc-field { display: flex; flex-direction: column; gap: 6px; }
        .pe-oc-field-label {
          font-family: var(--font-primary); font-size: 11px;
          font-weight: var(--semi-bold); letter-spacing: 0.07em; text-transform: uppercase;
          color: var(--lomond-text);
        }

        .pe-oc-select, .pe-oc-input {
          border: 1px solid #d7dcea; background: var(--lomond-white);
          color: var(--lomond-main); padding: 8px 10px;
          font-family: var(--font-primary); font-size: 13px;
          outline: none; transition: border-color 200ms ease;
        }
        .pe-oc-select:focus, .pe-oc-input:focus { border-color: var(--lomond-secondary); }
        .pe-oc-select { cursor: pointer; appearance: auto; }
        .pe-oc-input--num { width: 120px; }

        .pe-oc-fee-row { display: flex; align-items: center; }
        .pe-oc-fee-toggle { display: flex; }
        .pe-oc-fee-btn {
          background: #f0f1f5; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 8px 12px; font-family: var(--font-primary); font-size: 13px;
          font-weight: var(--semi-bold); cursor: pointer; transition: all 180ms ease;
        }
        .pe-oc-fee-btn:first-child { border-right: none; }
        .pe-oc-fee-btn.is-active { background: var(--lomond-main); border-color: var(--lomond-main); color: var(--lomond-white); }
        .pe-oc-fee-toggle + .pe-oc-input { border-left: none; }

        .pe-oc-prefix-wrap { display: flex; align-items: stretch; }
        .pe-oc-prefix {
          display: flex; align-items: center; padding: 0 10px;
          background: #f0f1f5; border: 1px solid #d7dcea; border-right: none;
          font-family: var(--font-primary); font-size: 13px; color: var(--lomond-text);
        }
        .pe-oc-input--prefixed { border-left: none; }

        .pe-oc-company-fee {
          display: flex; align-items: baseline; gap: 12px;
          padding: 14px 20px; background: rgba(12,6,90,0.04);
          border-left: 3px solid var(--lomond-main); width: fit-content;
        }
        .pe-oc-company-fee-label {
          font-family: var(--font-primary); font-size: 12px; font-weight: var(--semi-bold);
          letter-spacing: 0.07em; text-transform: uppercase; color: var(--lomond-text);
        }
        .pe-oc-company-fee-value {
          font-family: var(--font-secondary); font-size: 22px; font-weight: var(--semi-bold);
          color: var(--lomond-main); letter-spacing: -0.3px;
        }

        .pe-oc-save-row { display: flex; align-items: center; gap: 14px; }

        .pe-oc-save-btn {
          background: var(--lomond-main); color: var(--lomond-white);
          border: 0; padding: 9px 28px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          cursor: pointer; transition: background 200ms ease;
        }
        .pe-oc-save-btn:hover:not(:disabled) { background: var(--lomond-secondary); }
        .pe-oc-save-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .pe-oc-reclassify-btn {
          background: var(--lomond-main); color: var(--lomond-white);
          border: 0; padding: 9px 24px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--semi-bold);
          cursor: pointer; transition: background 200ms ease;
        }
        .pe-oc-reclassify-btn:hover { background: var(--lomond-secondary); }

        .pe-oc-reintroduce-btn {
          background: transparent; border: 1px solid var(--lomond-border);
          color: var(--lomond-main); padding: 9px 24px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          cursor: pointer; transition: border-color 200ms ease, color 200ms ease;
        }
        .pe-oc-reintroduce-btn:hover { border-color: var(--lomond-secondary); color: var(--lomond-secondary); }

        .pe-oc-saved-confirm {
          font-family: var(--font-primary); font-size: 13px;
          color: #1e8449; font-weight: var(--medium);
        }

        .pe-oc-save-error {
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
