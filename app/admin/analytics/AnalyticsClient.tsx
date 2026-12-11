"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { createClient } from "../../../utils/supabase/client";
import { DEMO_MODE } from "../../../utils/demo/mode";
import type { UserStat, UnclickedProperty } from "./page";

type SortKey = "last_sign_in_at" | "views_30d" | "views_total" | "important_count" | "email";

function fmtDate(val: string | null) {
  if (!val) return "—";
  return new Date(val).toLocaleDateString("en-GB");
}

function fmtPrice(val: number | null) {
  if (!val) return "—";
  return `£${val.toLocaleString("en-GB")}`;
}

function fmtRelative(val: string | null): string {
  if (!val) return "Never";
  const diffDays = Math.floor((Date.now() - new Date(val).getTime()) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

function activityClass(val: string | null): string {
  if (!val) return "pe-activity-none";
  const diffDays = Math.floor((Date.now() - new Date(val).getTime()) / 86400000);
  if (diffDays <= 7) return "pe-activity-recent";
  if (diffDays <= 30) return "pe-activity-ok";
  return "pe-activity-stale";
}

export default function AnalyticsClient({
  userStats,
  unclickedProperties,
  currentUserEmail,
}: {
  userStats: UserStat[];
  unclickedProperties: UnclickedProperty[];
  currentUserEmail: string;
}) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("last_sign_in_at");
  const [sortAsc, setSortAsc] = useState(false);
  const [showAllUnclicked, setShowAllUnclicked] = useState(false);
  const [postcodeFilter, setPostcodeFilter] = useState("");
  const [excludedAgents, setExcludedAgents] = useState<Set<string>>(new Set());
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [agentDropdownPos, setAgentDropdownPos] = useState({ top: 0, left: 0 });
  const [agentSearch, setAgentSearch] = useState("");

  const agentBtnRef = useRef<HTMLButtonElement>(null);
  const agentDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!agentDropdownOpen) return;
    function handleClick(e: MouseEvent) {
      const t = e.target as Node;
      if (!agentBtnRef.current?.contains(t) && !agentDropdownRef.current?.contains(t)) {
        setAgentDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [agentDropdownOpen]);

  async function handleSignOut() {
    if (DEMO_MODE) {
      window.location.href = "/login";
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(key === "email"); }
  }

  function openAgentDropdown() {
    if (agentBtnRef.current) {
      const rect = agentBtnRef.current.getBoundingClientRect();
      setAgentDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setAgentDropdownOpen((o) => !o);
  }

  function toggleAgent(agent: string) {
    setExcludedAgents((prev) => {
      const next = new Set(prev);
      if (next.has(agent)) next.delete(agent); else next.add(agent);
      return next;
    });
    setShowAllUnclicked(false);
  }

  function selectAllAgents() { setExcludedAgents(new Set()); }
  function deselectAllAgents() { setExcludedAgents(new Set(agents)); }

  const sorted = [...userStats].sort((a, b) => {
    const av: string | number = sortKey === "email" ? a.email : sortKey === "last_sign_in_at" ? (a.last_sign_in_at ?? "") : a[sortKey];
    const bv: string | number = sortKey === "email" ? b.email : sortKey === "last_sign_in_at" ? (b.last_sign_in_at ?? "") : b[sortKey];
    if (av < bv) return sortAsc ? -1 : 1;
    if (av > bv) return sortAsc ? 1 : -1;
    return 0;
  });

  const activeUsers30d = userStats.filter((u) => {
    if (!u.last_sign_in_at) return false;
    return Date.now() - new Date(u.last_sign_in_at).getTime() < 30 * 86400000;
  }).length;

  const totalViews30d = userStats.reduce((s, u) => s + u.views_30d, 0);

  const agents = useMemo(
    () => Array.from(new Set(unclickedProperties.map((p) => p.brand_name).filter(Boolean) as string[])).sort(),
    [unclickedProperties]
  );

  const agentFilterActive = excludedAgents.size > 0;

  const filteredUnclicked = useMemo(() => {
    const pc = postcodeFilter.trim().toUpperCase();
    return unclickedProperties.filter((p) => {
      const matchesPostcode = !pc || (p.postcode ?? "").toUpperCase().startsWith(pc);
      const matchesAgent = excludedAgents.size === 0 || !excludedAgents.has(p.brand_name ?? "");
      return matchesPostcode && matchesAgent;
    });
  }, [unclickedProperties, postcodeFilter, excludedAgents]);

  const displayedUnclicked = showAllUnclicked ? filteredUnclicked : filteredUnclicked.slice(0, 25);

  function handleUnclickedRowClick(p: UnclickedProperty) {
    const ids = filteredUnclicked.map((x) => x.propalt_property_id);
    sessionStorage.setItem("pe_property_list", JSON.stringify(ids));
    router.push(`/properties/${p.propalt_property_id}`);
  }

  function SortTh({ label, col }: { label: string; col: SortKey }) {
    const active = sortKey === col;
    return (
      <th
        className={`pe-analytics-th-sort${active ? " is-sorted" : ""}`}
        onClick={() => toggleSort(col)}
      >
        {label}
        <svg className="pe-sort-icon" width="10" height="10" viewBox="0 0 10 10" fill="none">
          {(!active || !sortAsc) && <path d="M5 7L2 3h6L5 7z" fill="currentColor" opacity={active && !sortAsc ? "1" : "0.3"} />}
          {(!active || sortAsc) && <path d="M5 3l3 4H2L5 3z" fill="currentColor" opacity={active && sortAsc ? "1" : "0.3"} />}
        </svg>
      </th>
    );
  }

  return (
    <div className="pe-page">
      <header className="pe-header">
        <div className="pe-container pe-header-inner">
          <a href="/properties" className="pe-brand">
            <img src="/logo.svg" alt="Lomond" className="pe-brand-logo" />
          </a>
          <div className="pe-analytics-header-right">
            <span className="pe-dash-user">{currentUserEmail}</span>
            <button className="pe-dash-signout" onClick={handleSignOut}>Sign out</button>
          </div>
        </div>
      </header>

      <section className="pe-dash-hero">
        <div className="pe-container pe-dash-hero-inner">
          <div>
            <h1 className="pe-dash-title">User Analytics</h1>
          </div>
          <div className="pe-analytics-hero-stats">
            <div className="pe-analytics-hero-stat">
              <strong>{activeUsers30d}</strong>
              <span>Active last 30 days</span>
            </div>
            <div className="pe-analytics-hero-stat">
              <strong>{totalViews30d}</strong>
              <span>Property views this month</span>
            </div>
            <div className="pe-analytics-hero-stat">
              <strong>{unclickedProperties.length}</strong>
              <span>Properties not yet viewed</span>
            </div>
          </div>
        </div>
        <div className="pe-dash-hero-deco-a" />
        <div className="pe-dash-hero-deco-b" />
      </section>

      <section className="pe-dash-filters-bar">
        <div className="pe-container pe-dash-filters-inner">
          <a href="/admin" className="pe-users-back">← Admin</a>
          <span className="pe-users-count">{userStats.length} user{userStats.length !== 1 ? "s" : ""}</span>
        </div>
      </section>

      <section className="pe-section pe-analytics-section">
        <div className="pe-container">

          <h2 className="pe-analytics-heading">Team activity</h2>
          <div className="pe-analytics-table-wrap">
            <table className="pe-analytics-table">
              <thead>
                <tr>
                  <SortTh label="User" col="email" />
                  <SortTh label="Last active" col="last_sign_in_at" />
                  <SortTh label="Views (30d)" col="views_30d" />
                  <SortTh label="Views (total)" col="views_total" />
                  <SortTh label="Starred" col="important_count" />
                  <th>Areas</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((u) => (
                  <tr key={u.user_id}>
                    <td>
                      <div className="pe-analytics-user-cell">
                        <span className="pe-analytics-email">{u.email}</span>
                        {u.is_admin && <span className="pe-users-badge">Admin</span>}
                      </div>
                    </td>
                    <td>
                      <span className={`pe-activity-dot ${activityClass(u.last_sign_in_at)}`} />
                      {fmtRelative(u.last_sign_in_at)}
                    </td>
                    <td className="pe-analytics-num">{u.views_30d}</td>
                    <td className="pe-analytics-num">{u.views_total}</td>
                    <td className="pe-analytics-num">{u.important_count}</td>
                    <td className="pe-analytics-areas">
                      {u.postcode_areas.length === 0
                        ? <span className="pe-analytics-all-areas">All areas</span>
                        : u.postcode_areas.map((a) => (
                            <span key={a} className="pe-analytics-area-chip">{a}</span>
                          ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pe-analytics-unclicked">
            <div className="pe-analytics-unclicked-header">
              <h2 className="pe-analytics-heading">Properties not yet viewed</h2>
              <span className="pe-analytics-unclicked-count">{unclickedProperties.length} properties</span>
            </div>
            {unclickedProperties.length === 0 ? (
              <p className="pe-analytics-empty">All active properties have been viewed by at least one team member.</p>
            ) : (
              <>
                <div className="pe-analytics-filters">
                  <input
                    className="pe-analytics-filter-input"
                    type="search"
                    placeholder="Postcode…"
                    value={postcodeFilter}
                    onChange={(e) => { setPostcodeFilter(e.target.value); setShowAllUnclicked(false); }}
                  />
                  <button
                    ref={agentBtnRef}
                    className={`pe-agent-filter-btn${agentFilterActive ? " is-active" : ""}${agentDropdownOpen ? " is-open" : ""}`}
                    onClick={openAgentDropdown}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M1 2.5h10M3 6h6M5 9.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    {agentFilterActive ? `${agents.length - excludedAgents.size} of ${agents.length} agents` : "Agent"}
                  </button>
                  {(postcodeFilter || agentFilterActive) && (
                    <button
                      className="pe-analytics-filter-clear"
                      onClick={() => { setPostcodeFilter(""); setExcludedAgents(new Set()); setShowAllUnclicked(false); }}
                    >
                      Clear filters
                    </button>
                  )}
                  {filteredUnclicked.length !== unclickedProperties.length && (
                    <span className="pe-analytics-filter-count">
                      {filteredUnclicked.length} of {unclickedProperties.length}
                    </span>
                  )}
                </div>

                <div className="pe-analytics-table-wrap">
                  <table className="pe-analytics-table">
                    <thead>
                      <tr>
                        <th>Address</th>
                        <th>Postcode</th>
                        <th>Agent</th>
                        <th>Listed</th>
                        <th>Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedUnclicked.map((p) => (
                        <tr
                          key={p.propalt_property_id}
                          className="pe-analytics-row-clickable"
                          onClick={() => handleUnclickedRowClick(p)}
                        >
                          <td className="pe-analytics-address">{p.propalt_address ?? "—"}</td>
                          <td>{p.postcode ?? "—"}</td>
                          <td className="pe-analytics-agent">{p.brand_name ?? "—"}</td>
                          <td>{fmtDate(p.event_date)}</td>
                          <td>{fmtPrice(p.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredUnclicked.length > 25 && !showAllUnclicked && (
                  <button
                    className="pe-analytics-show-more"
                    onClick={() => setShowAllUnclicked(true)}
                  >
                    Show all {filteredUnclicked.length} properties
                  </button>
                )}
              </>
            )}
          </div>

        </div>
      </section>

      {agentDropdownOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={agentDropdownRef}
          className="pe-agent-dropdown"
          style={{ top: agentDropdownPos.top, left: agentDropdownPos.left }}
        >
          <div className="pe-agent-dropdown-header">
            <span>Filter by agent</span>
          </div>
          <div className="pe-agent-search-wrap">
            <input
              className="pe-agent-search"
              type="search"
              placeholder="Search agents…"
              value={agentSearch}
              onChange={(e) => setAgentSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="pe-agent-list-header">
            <label className="pe-agent-option">
              <input
                type="checkbox"
                checked={excludedAgents.size === 0}
                ref={(el) => {
                  if (el) el.indeterminate = excludedAgents.size > 0 && excludedAgents.size < agents.length;
                }}
                onChange={() => excludedAgents.size === 0 ? deselectAllAgents() : selectAllAgents()}
              />
              <span className="pe-agent-all-label">Select all</span>
            </label>
          </div>
          <div className="pe-agent-list">
            {agents
              .filter((a) => a.toLowerCase().includes(agentSearch.toLowerCase()))
              .map((agent) => (
                <label key={agent} className="pe-agent-option">
                  <input
                    type="checkbox"
                    checked={!excludedAgents.has(agent)}
                    onChange={() => toggleAgent(agent)}
                  />
                  <span>{agent}</span>
                </label>
              ))}
          </div>
        </div>,
        document.body
      )}

      <style>{`
        .pe-analytics-header-right { display: flex; align-items: center; gap: 24px; }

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
          align-items: flex-end; justify-content: space-between; gap: 48px; flex-wrap: wrap;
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

        .pe-analytics-hero-stats { display: flex; gap: 0; flex-shrink: 0; position: relative; z-index: 1; }
        .pe-analytics-hero-stat { padding: 0 32px; border-left: 1px solid rgba(255,255,255,0.18); text-align: right; }
        .pe-analytics-hero-stat:first-child { border-left: none; }
        .pe-analytics-hero-stat strong {
          display: block; color: var(--lomond-white); font-family: var(--font-secondary);
          font-size: 40px; line-height: 1; font-weight: var(--semi-bold); letter-spacing: -0.5px;
        }
        .pe-analytics-hero-stat span {
          display: block; margin-top: 6px; color: rgba(255,255,255,0.6);
          font-family: var(--font-primary); font-size: 12px; font-weight: var(--medium);
          letter-spacing: 0.07em; text-transform: uppercase;
        }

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
        .pe-users-count { margin-left: auto; font-family: var(--font-primary); font-size: 13px; color: var(--lomond-text); }

        .pe-analytics-section { padding: 48px 0 80px; }

        .pe-analytics-heading {
          font-family: var(--font-secondary); font-size: 22px; font-weight: var(--semi-bold);
          color: var(--lomond-main); letter-spacing: -0.3px; margin: 0 0 20px;
        }

        .pe-analytics-table-wrap { overflow-x: auto; margin-bottom: 12px; }
        .pe-analytics-table {
          width: 100%; border-collapse: collapse;
          font-family: var(--font-primary); font-size: 13px;
          border: 1px solid var(--lomond-border);
        }
        .pe-analytics-table thead tr { border-bottom: 2px solid var(--lomond-main); background: #f7f8fb; }
        .pe-analytics-table th {
          padding: 12px 16px; text-align: left; color: var(--lomond-main);
          font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap;
        }
        .pe-analytics-table tbody tr { border-bottom: 1px solid var(--lomond-border); transition: background 120ms ease; }
        .pe-analytics-table tbody tr:last-child { border-bottom: none; }
        .pe-analytics-table tbody tr:hover { background: #f7f8fb; }
        .pe-analytics-table td { padding: 12px 16px; vertical-align: middle; color: var(--lomond-main); }

        .pe-analytics-th-sort { cursor: pointer; user-select: none; }
        .pe-analytics-th-sort:hover { color: var(--lomond-secondary); }
        .pe-analytics-th-sort.is-sorted { color: var(--lomond-secondary); }
        .pe-sort-icon { margin-left: 4px; vertical-align: middle; }

        .pe-analytics-user-cell { display: flex; align-items: center; gap: 8px; }
        .pe-analytics-email { font-weight: var(--medium); }
        .pe-users-badge {
          padding: 2px 8px; font-family: var(--font-primary);
          font-size: 11px; font-weight: var(--semi-bold); letter-spacing: 0.06em;
          text-transform: uppercase; background: rgba(12,6,90,0.08); color: var(--lomond-main);
        }

        .pe-activity-dot {
          display: inline-block; width: 7px; height: 7px; border-radius: 50%;
          margin-right: 6px; vertical-align: middle; flex-shrink: 0;
        }
        .pe-activity-recent { background: #27ae60; }
        .pe-activity-ok { background: #f0a500; }
        .pe-activity-stale { background: #c0392b; }
        .pe-activity-none { background: #c8d0e0; }

        .pe-analytics-num { text-align: center; font-weight: var(--medium); }
        .pe-analytics-areas { display: flex; flex-wrap: wrap; gap: 4px; }
        .pe-analytics-area-chip {
          padding: 2px 7px; background: rgba(0,115,180,0.08); color: var(--lomond-secondary);
          font-family: var(--font-primary); font-size: 12px; font-weight: var(--semi-bold);
        }
        .pe-analytics-all-areas { font-size: 12px; color: var(--lomond-text); font-style: italic; }

        .pe-analytics-unclicked { margin-top: 56px; }
        .pe-analytics-unclicked-header { display: flex; align-items: baseline; gap: 16px; margin-bottom: 20px; }
        .pe-analytics-unclicked-count { font-family: var(--font-primary); font-size: 13px; color: var(--lomond-text); }

        .pe-analytics-filters { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
        .pe-analytics-filter-input {
          border: 1px solid #d7dcea; background: #f7f8fb; color: var(--lomond-main);
          padding: 8px 12px; font-family: var(--font-primary); font-size: 13px;
          outline: none; width: 140px; transition: border-color 200ms ease;
        }
        .pe-analytics-filter-input:focus { border-color: var(--lomond-secondary); background: var(--lomond-white); }

        .pe-agent-filter-btn {
          display: inline-flex; align-items: center; gap: 6px;
          border: 1px solid #d7dcea; background: #f7f8fb; color: var(--lomond-text);
          padding: 8px 14px; font-family: var(--font-primary); font-size: 13px;
          font-weight: var(--medium); cursor: pointer; transition: all 200ms ease; white-space: nowrap;
        }
        .pe-agent-filter-btn:hover { border-color: var(--lomond-main); color: var(--lomond-main); }
        .pe-agent-filter-btn.is-active { background: var(--lomond-main); border-color: var(--lomond-main); color: var(--lomond-white); }
        .pe-agent-filter-btn.is-open { border-color: var(--lomond-secondary); color: var(--lomond-secondary); }
        .pe-agent-filter-btn.is-active.is-open { background: var(--lomond-secondary); border-color: var(--lomond-secondary); color: var(--lomond-white); }

        .pe-analytics-filter-clear {
          background: transparent; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 8px 14px; font-family: var(--font-primary); font-size: 13px;
          cursor: pointer; transition: border-color 200ms ease, color 200ms ease;
        }
        .pe-analytics-filter-clear:hover { border-color: var(--lomond-main); color: var(--lomond-main); }
        .pe-analytics-filter-count { font-family: var(--font-primary); font-size: 12px; color: var(--lomond-text); margin-left: 4px; }

        .pe-analytics-row-clickable { cursor: pointer; }
        .pe-analytics-row-clickable:hover { background: #f0f4ff !important; }

        .pe-analytics-empty { font-family: var(--font-primary); font-size: 14px; color: var(--lomond-text); font-style: italic; margin: 0; }
        .pe-analytics-address { font-weight: var(--medium); max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pe-analytics-agent { color: var(--lomond-text); max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .pe-analytics-show-more {
          margin-top: 16px; background: transparent; border: 1px solid var(--lomond-border);
          color: var(--lomond-text); padding: 9px 20px;
          font-family: var(--font-primary); font-size: 13px; font-weight: var(--medium);
          cursor: pointer; transition: border-color 200ms ease, color 200ms ease;
        }
        .pe-analytics-show-more:hover { border-color: var(--lomond-main); color: var(--lomond-main); }

        .pe-agent-dropdown {
          position: fixed; z-index: 999;
          background: var(--lomond-white); border: 1px solid #d7dcea;
          box-shadow: 0 8px 24px rgba(12,6,90,0.12);
          min-width: 220px;
        }
        .pe-agent-dropdown-header {
          padding: 10px 14px 8px; border-bottom: 1px solid #eef0f7;
          font-family: var(--font-primary); font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.07em; text-transform: uppercase; color: var(--lomond-text);
        }
        .pe-agent-search-wrap { padding: 8px 10px; border-bottom: 1px solid #eef0f7; }
        .pe-agent-search {
          width: 100%; border: 1px solid #d7dcea; background: #f7f8fb;
          padding: 6px 10px; font-family: var(--font-primary); font-size: 13px;
          color: var(--lomond-main); outline: none; transition: border-color 200ms ease;
          box-sizing: border-box;
        }
        .pe-agent-search:focus { border-color: var(--lomond-secondary); background: var(--lomond-white); }
        .pe-agent-list-header { border-bottom: 1px solid #eef0f7; }
        .pe-agent-list-header .pe-agent-option { padding: 8px 14px; }
        .pe-agent-all-label { font-weight: var(--semi-bold); color: var(--lomond-main); }
        .pe-agent-list { max-height: 240px; overflow-y: auto; padding: 4px 0; }
        .pe-agent-option {
          display: flex; align-items: center; gap: 10px;
          padding: 7px 14px; cursor: pointer;
          font-family: var(--font-primary); font-size: 13px; color: var(--lomond-main);
          transition: background 120ms ease;
        }
        .pe-agent-option:hover { background: #f0f4ff; }
        .pe-agent-option input[type="checkbox"] { width: 14px; height: 14px; accent-color: var(--lomond-secondary); cursor: pointer; flex-shrink: 0; }

        .pe-dash-user { color: var(--lomond-text); font-size: 14px; }
        .pe-dash-signout {
          background: transparent; border: 1px solid var(--lomond-border);
          color: var(--lomond-main); padding: 8px 18px;
          font-family: var(--font-primary); font-size: 14px; font-weight: var(--medium);
          cursor: pointer; transition: border-color 240ms ease, color 240ms ease;
        }
        .pe-dash-signout:hover { border-color: var(--lomond-secondary); color: var(--lomond-secondary); }

        @media (max-width: 700px) {
          .pe-analytics-hero-stats { flex-direction: column; gap: 16px; }
          .pe-analytics-hero-stat { border-left: none; text-align: left; padding: 0; }
        }
      `}</style>
    </div>
  );
}
