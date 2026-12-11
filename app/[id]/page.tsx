"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { use } from "react";
import { DEMO_MODE } from "../../utils/demo/mode";
import { DEMO_LEGACY_LISTINGS, DEMO_LEGACY_PROPERTY } from "../../utils/demo/data";

const supabase = DEMO_MODE
  ? null
  : createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

type Property = {
  property_id: string;
  address: string;
  property_type: string;
  num_beds: number;
  last_seen_price: number;
  status: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  notes: string | null;
  uprn: string | null;
  updated_at: string;
};

type Listing = {
  listing_id: string;
  property_id: string;
  event_date: string;
  listed_date: string;
  price: number;
  brand_name: string;
  first_listed_price: number;
  recent_reduced_price: number | null;
  letting_type: string | null;
  listing_status: string;
};

const STATUSES = ["new", "in progress", "contacted", "converted", "not interested"];

const STATUS_COLOURS: Record<string, string> = {
  new: "#0073b4",
  "in progress": "#d4820a",
  contacted: "#6a36b5",
  converted: "#1a8a4a",
  "not interested": "#7f7f86",
};

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [property, setProperty] = useState<Property | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    async function load() {
      if (DEMO_MODE) {
        if (id === DEMO_LEGACY_PROPERTY.property_id) {
          setProperty(DEMO_LEGACY_PROPERTY);
          setNotes(DEMO_LEGACY_PROPERTY.notes ?? "");
          setStatus(DEMO_LEGACY_PROPERTY.status ?? "new");
          setListings(DEMO_LEGACY_LISTINGS);
        }
        setLoading(false);
        return;
      }

      if (!supabase) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = "/login"; return; }

      const [{ data: prop }, { data: listingData }] = await Promise.all([
        supabase.from("properties").select("*").eq("property_id", id).single(),
        supabase
          .from("listings")
          .select("*")
          .eq("property_id", id)
          .order("event_date", { ascending: false }),
      ]);

      if (prop) {
        setProperty(prop);
        setNotes(prop.notes ?? "");
        setStatus(prop.status ?? "new");
      }
      setListings(listingData ?? []);
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleSave() {
    setSaving(true);
    if (supabase) {
      await supabase
        .from("properties")
        .update({ notes, status, updated_at: new Date().toISOString() })
        .eq("property_id", id);
    }
    setSaving(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  }

  if (loading) {
    return (
      <div className="pe-page">
        <div className="pe-container" style={{ paddingTop: 80 }}>
          <p className="pe-large-copy">Loading…</p>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="pe-page">
        <div className="pe-container" style={{ paddingTop: 80 }}>
          <p className="pe-large-copy">Property not found.</p>
          <Link href="/properties" className="pe-link pe-link-dark" style={{ marginTop: 24, display: "inline-flex" }}>
            ← Back to properties
          </Link>
        </div>
      </div>
    );
  }

  const priceReduced =
    listings.length > 0 &&
    listings[0].recent_reduced_price &&
    listings[0].recent_reduced_price < listings[0].first_listed_price;

  return (
    <div className="pe-page">
      {/* Header */}
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/properties" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <Link href="/properties" className="pe-detail-back">
            ← All properties
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="pe-hero">
        <div className="pe-container pe-detail-hero-inner">
          <div>
            <p className="pe-fee-result-kicker" style={{ color: "#a7d9f4" }}>
              {property.property_type ?? "Property"} · ID {property.property_id}
            </p>
            <h1 className="pe-hero-title" style={{ fontSize: "clamp(24px, 3.5vw, 44px)", maxWidth: 800 }}>
              {property.address}
            </h1>
            {property.uprn && (
              <p style={{ margin: "12px 0 0", color: "rgba(255,255,255,0.55)", fontSize: 13 }}>
                UPRN: {property.uprn}
              </p>
            )}
          </div>

          <div className="pe-detail-hero-meta">
            {property.num_beds != null && (
              <div className="pe-detail-meta-item">
                <strong>{property.num_beds}</strong>
                <span>Bedrooms</span>
              </div>
            )}
            {property.last_seen_price && (
              <div className="pe-detail-meta-item">
                <strong>£{property.last_seen_price.toLocaleString()}</strong>
                <span>Last price</span>
              </div>
            )}
            <div className="pe-detail-meta-item">
              <strong>{listings.length}</strong>
              <span>Listing events</span>
            </div>
          </div>
        </div>

        <div className="pe-hero" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <div className="pe-hero::before" />
        </div>
      </section>

      {/* Main content */}
      <section className="pe-section">
        <div className="pe-container">
          <div className="pe-detail-layout">

            {/* Left: work panel */}
            <div className="pe-detail-work-panel">
              <div className="pe-fee-form-panel" style={{ padding: 36 }}>
                <div className="pe-fee-panel-heading">
                  <h2>Progress this lead</h2>
                  <p>
                    Update the status and add notes.{" "}
                    {DEMO_MODE
                      ? "Changes are only kept in this browser session."
                      : "Changes are saved to the shared database — everyone on the team sees this."}
                  </p>
                </div>

                {/* Status */}
                <div style={{ marginTop: 28 }}>
                  <p style={{
                    margin: "0 0 12px",
                    color: "var(--lomond-main)",
                    fontSize: 14,
                    fontWeight: "var(--medium)" as any,
                  }}>
                    Status
                  </p>
                  <div className="pe-detail-status-options">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        className={`pe-detail-status-btn${status === s ? " is-active" : ""}`}
                        style={status === s ? {
                          background: `${STATUS_COLOURS[s]}18`,
                          borderColor: STATUS_COLOURS[s],
                          color: STATUS_COLOURS[s],
                        } : {}}
                        onClick={() => setStatus(s)}
                      >
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Assignment */}
                <div style={{ marginTop: 24 }}>
                  <p style={{
                    margin: "0 0 8px",
                    color: "var(--lomond-main)",
                    fontSize: 14,
                    fontWeight: "var(--medium)" as any,
                  }}>
                    Assigned to
                  </p>
                  <p style={{ margin: 0, color: "var(--lomond-text)", fontSize: 15 }}>
                    {property.assigned_to_name ?? "Unassigned"}
                  </p>
                </div>

                {/* Notes */}
                <div style={{ marginTop: 24 }}>
                  <label className="pe-fee-field" style={{ display: "block" }}>
                    <span>Notes</span>
                    <textarea
                      className="pe-detail-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add any notes about this property or your outreach…"
                      rows={5}
                    />
                  </label>
                </div>

                <div className="pe-detail-save-row">
                  <button
                    className="pe-login-submit"
                    style={{ width: "auto", padding: "14px 32px" }}
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                  {savedMsg && (
                    <span className="pe-detail-saved-msg">✓ Saved</span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: listings history */}
            <div className="pe-detail-listings-panel">
              <h2 className="pe-section-title" style={{ fontSize: 28, marginBottom: 24 }}>
                Listing history
              </h2>

              {priceReduced && (
                <div className="pe-detail-reduced-banner">
                  Price reduced since first listed — now{" "}
                  <strong>£{listings[0].recent_reduced_price?.toLocaleString()}</strong>
                  {" "}from £{listings[0].first_listed_price.toLocaleString()}
                </div>
              )}

              {listings.length === 0 ? (
                <p className="pe-large-copy">No listing events recorded.</p>
              ) : (
                <div className="pe-detail-listings">
                  {listings.map((l, i) => (
                    <div key={l.listing_id} className="pe-detail-listing-row">
                      <div className="pe-detail-listing-date">
                        {new Date(l.event_date).toLocaleDateString("en-GB", {
                          day: "numeric", month: "short", year: "numeric"
                        })}
                      </div>
                      <div className="pe-detail-listing-body">
                        <div className="pe-detail-listing-top">
                          <span className="pe-detail-listing-status">{l.listing_status}</span>
                          <span className="pe-detail-listing-agent">{l.brand_name}</span>
                        </div>
                        <div className="pe-detail-listing-price">
                          £{l.price.toLocaleString()}
                          {l.recent_reduced_price && l.recent_reduced_price < l.first_listed_price && (
                            <span className="pe-detail-reduced-tag">Reduced</span>
                          )}
                        </div>
                        <div className="pe-detail-listing-id">ID: {l.listing_id}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <style>{`
        .pe-detail-back {
          color: var(--lomond-text);
          font-size: 14px;
          font-weight: var(--medium);
          transition: color 200ms ease;
        }
        .pe-detail-back:hover { color: var(--lomond-secondary); }

        .pe-detail-hero-inner {
          position: relative;
          z-index: 1;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 48px;
        }

        .pe-detail-hero-meta {
          display: flex;
          gap: 0;
          flex-shrink: 0;
        }

        .pe-detail-meta-item {
          padding: 0 28px;
          border-left: 1px solid rgba(255,255,255,0.18);
          text-align: right;
        }

        .pe-detail-meta-item strong {
          display: block;
          color: var(--lomond-white);
          font-family: var(--font-secondary);
          font-size: 32px;
          line-height: 1;
          font-weight: var(--semi-bold);
          letter-spacing: -0.4px;
        }

        .pe-detail-meta-item span {
          display: block;
          margin-top: 6px;
          color: rgba(255,255,255,0.55);
          font-size: 12px;
          font-weight: var(--medium);
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        /* Layout */
        .pe-detail-layout {
          display: grid;
          grid-template-columns: minmax(320px, 0.9fr) 1fr;
          gap: 48px;
          align-items: start;
        }

        /* Work panel */
        .pe-detail-status-options {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .pe-detail-status-btn {
          background: transparent;
          border: 1px solid #d7dcea;
          color: var(--lomond-text);
          padding: 8px 16px;
          font-family: var(--font-primary);
          font-size: 13px;
          font-weight: var(--medium);
          cursor: pointer;
          transition: all 200ms ease;
        }

        .pe-detail-status-btn:hover {
          border-color: var(--lomond-main);
          color: var(--lomond-main);
        }

        .pe-detail-notes {
          width: 100%;
          border: 1px solid #d7dcea;
          background: #fff;
          color: var(--lomond-main);
          padding: 12px 14px;
          font-family: var(--font-primary);
          font-size: 15px;
          line-height: 1.5;
          resize: vertical;
          outline: none;
          transition: border-color 240ms ease, box-shadow 240ms ease;
          margin-top: 8px;
        }

        .pe-detail-notes:focus {
          border-color: var(--lomond-secondary);
          box-shadow: 0 0 0 3px rgba(0, 115, 180, 0.1);
        }

        .pe-detail-save-row {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-top: 28px;
        }

        .pe-detail-saved-msg {
          color: #1a8a4a;
          font-size: 14px;
          font-weight: var(--medium);
        }

        /* Listings */
        .pe-detail-reduced-banner {
          background: #fff8e6;
          border-left: 3px solid #d4820a;
          padding: 14px 18px;
          margin-bottom: 24px;
          color: var(--lomond-main);
          font-size: 14px;
          line-height: 1.4;
        }

        .pe-detail-listings {
          display: flex;
          flex-direction: column;
          border-top: 2px solid var(--lomond-main);
        }

        .pe-detail-listing-row {
          display: grid;
          grid-template-columns: 120px 1fr;
          gap: 20px;
          padding: 20px 0;
          border-bottom: 1px solid var(--lomond-border);
        }

        .pe-detail-listing-date {
          color: var(--lomond-text);
          font-size: 13px;
          font-weight: var(--medium);
          padding-top: 2px;
          white-space: nowrap;
        }

        .pe-detail-listing-top {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .pe-detail-listing-status {
          font-size: 12px;
          font-weight: var(--semi-bold);
          color: var(--lomond-secondary);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .pe-detail-listing-agent {
          color: var(--lomond-text);
          font-size: 13px;
        }

        .pe-detail-listing-price {
          margin-top: 6px;
          color: var(--lomond-main);
          font-family: var(--font-secondary);
          font-size: 22px;
          font-weight: var(--semi-bold);
          letter-spacing: -0.3px;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pe-detail-reduced-tag {
          font-family: var(--font-primary);
          font-size: 11px;
          font-weight: var(--semi-bold);
          color: #d4820a;
          background: #fff8e6;
          padding: 3px 8px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .pe-detail-listing-id {
          margin-top: 4px;
          color: #b0b0ba;
          font-size: 12px;
        }

        /* Login submit reuse */
        .pe-login-submit {
          margin-top: 0;
          background: var(--lomond-main);
          color: var(--lomond-white);
          border: 0;
          font-family: var(--font-primary);
          font-size: 15px;
          font-weight: var(--semi-bold);
          cursor: pointer;
          transition: background 280ms ease;
        }

        .pe-login-submit:hover:not(:disabled) { background: var(--lomond-secondary); }
        .pe-login-submit:disabled { opacity: 0.6; cursor: not-allowed; }

        @media (max-width: 960px) {
          .pe-detail-layout {
            grid-template-columns: 1fr;
          }
          .pe-detail-hero-inner {
            flex-direction: column;
            align-items: flex-start;
          }
          .pe-detail-hero-meta {
            gap: 0;
          }
          .pe-detail-meta-item:first-child {
            padding-left: 0;
            border-left: 0;
          }
        }
      `}</style>
    </div>
  );
}
