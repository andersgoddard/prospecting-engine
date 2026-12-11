"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";
import { DEMO_MODE } from "../../utils/demo/mode";
import type { PropertyGroup } from "./page";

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

const REMOVE_REASONS = [
  "Already Instructed",
  "Lead Converted",
  "Let OA",
  "Withdrawn from Market",
  "Don't Want",
  "Out of Area",
  "Other",
];

function CellTooltip({ text, className }: { text: string | null | undefined; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const display = !text || text === "nan" ? "—" : text;

  function handleMouseEnter() {
    const el = ref.current;
    if (el && display !== "—" && el.scrollWidth > el.clientWidth + 1) {
      setRect(el.getBoundingClientRect());
    }
  }

  return (
    <>
      <div ref={ref} className={className} onMouseEnter={handleMouseEnter} onMouseLeave={() => setRect(null)}>
        {display}
      </div>
      {rect && typeof document !== "undefined" && createPortal(
        <div className="pe-cell-tooltip" style={{ top: rect.top - 8, left: rect.left, transform: "translateY(-100%)" }}>
          {display}
        </div>,
        document.body
      )}
    </>
  );
}

const DATE_PRESETS = [
  { key: "this-week", label: "This week" },
  { key: "last-week", label: "Last week" },
  { key: "this-month", label: "This month" },
  { key: "last-month", label: "Last month" },
] as const;

type DatePreset = (typeof DATE_PRESETS)[number]["key"];

function getDateRange(preset: DatePreset): { from: string; to: string } {
  const today = new Date();
  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const day = today.getDay(); // 0=Sun
  const toMonday = day === 0 ? 6 : day - 1;

  if (preset === "this-week") {
    const mon = new Date(today); mon.setDate(today.getDate() - toMonday);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    return { from: fmt(mon), to: fmt(sun) };
  }
  if (preset === "last-week") {
    const mon = new Date(today); mon.setDate(today.getDate() - toMonday - 7);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    return { from: fmt(mon), to: fmt(sun) };
  }
  if (preset === "this-month") {
    return {
      from: fmt(new Date(today.getFullYear(), today.getMonth(), 1)),
      to: fmt(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
    };
  }
  // last-month
  return {
    from: fmt(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
    to: fmt(new Date(today.getFullYear(), today.getMonth(), 0)),
  };
}

function matchesArea(postcode: string, area: string): boolean {
  const p = postcode.toUpperCase();
  const a = area.toUpperCase();
  const charAfter = p[a.length];
  return p.startsWith(a) && (charAfter === undefined || !/\d/.test(charAfter));
}

export default function PropertiesClient({
  groups,
  userEmail,
  userId,
  allowedAreas,
  isAdminOrManager = false,
}: {
  groups: PropertyGroup[];
  userEmail: string | null;
  userId: string;
  allowedAreas: string[];
  isAdminOrManager?: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [listingFilter, setListingFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState(() => getDateRange("last-week").from);
  const [dateTo, setDateTo] = useState(() => getDateRange("last-week").to);
  const [excludedAgents, setExcludedAgents] = useState<Set<string>>(new Set());
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [agentDropdownPos, setAgentDropdownPos] = useState({ top: 0, left: 0 });
  const [agentSearch, setAgentSearch] = useState("");
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const [typeDropdownPos, setTypeDropdownPos] = useState({ top: 0, left: 0 });
  const [listingDropdownOpen, setListingDropdownOpen] = useState(false);
  const [listingDropdownPos, setListingDropdownPos] = useState({ top: 0, left: 0 });
  const [importantIds, setImportantIds] = useState<Set<string>>(new Set());
  const [importantOnly, setImportantOnly] = useState(false);
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const [removeModal, setRemoveModal] = useState<{ id: string; address: string; brandId: number } | null>(null);
  const [removeReason, setRemoveReason] = useState("");
  const [removeNote, setRemoveNote] = useState("");
  const agentThRef = useRef<HTMLTableCellElement>(null);
  const typeThRef = useRef<HTMLTableCellElement>(null);
  const listingThRef = useRef<HTMLTableCellElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const typeDropdownRef = useRef<HTMLDivElement>(null);
  const listingDropdownRef = useRef<HTMLDivElement>(null);
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [showGhost, setShowGhost] = useState(false);
  const [ghostColWidths, setGhostColWidths] = useState<number[]>([]);
  const [ghostPos, setGhostPos] = useState({ top: 0, left: 0, width: 0 });
  const showGhostRef = useRef(false);

  useEffect(() => {
    function check() {
      const thead = theadRef.current;
      const table = tableRef.current;
      if (!thead || !table) return;
      const filtersBar = document.querySelector(".pe-dash-filters-bar") as HTMLElement;
      const filtersBottom = filtersBar ? filtersBar.getBoundingClientRect().bottom : 0;
      const theadBottom = thead.getBoundingClientRect().bottom;
      if (theadBottom < filtersBottom) {
        if (!showGhostRef.current) {
          const ths = Array.from(thead.querySelectorAll("th"));
          setGhostColWidths(ths.map((th) => th.getBoundingClientRect().width));
          const tableRect = table.getBoundingClientRect();
          setGhostPos({ top: filtersBottom, left: tableRect.left, width: tableRect.width });
          setShowGhost(true);
          showGhostRef.current = true;
        }
      } else {
        if (showGhostRef.current) {
          setShowGhost(false);
          showGhostRef.current = false;
        }
      }
    }
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check, { passive: true });
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  useEffect(() => {
    try {
      const imp = localStorage.getItem("pe_important");
      if (imp) setImportantIds(new Set(JSON.parse(imp)));
      const rem = localStorage.getItem("pe_removed");
      if (rem) setRemovedIds(new Set(JSON.parse(rem)));
    } catch {}
  }, []);

  function logEvent(eventType: "view" | "important" | "unimportant", propertyId: string, brandId: number) {
    if (DEMO_MODE) return;
    const supabase = createClient();
    supabase.from("property_events").insert({ user_id: userId, brand_id: brandId, property_id: propertyId, event_type: eventType }).then();
  }

  function toggleImportant(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    const brandId = groups.find((g) => g.propalt_property_id === id)?.brand_id ?? 1;
    setImportantIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); logEvent("unimportant", id, brandId); }
      else { next.add(id); logEvent("important", id, brandId); }
      localStorage.setItem("pe_important", JSON.stringify([...next]));
      return next;
    });
  }

  function openRemoveModal(e: React.MouseEvent, id: string, address: string, brandId: number) {
    e.stopPropagation();
    setRemoveModal({ id, address, brandId });
    setRemoveReason("");
    setRemoveNote("");
  }

  async function confirmRemove() {
    if (!removeModal || !removeReason) return;
    const { id: propId } = removeModal;
    if (["Don't Want", "Lead Converted", "Already Instructed"].includes(removeReason)) {
      if (DEMO_MODE) {
        setRemovedIds((prev) => new Set(prev).add(propId));
        setRemoveModal(null);
        return;
      }

      const table = ["Lead Converted", "Already Instructed"].includes(removeReason)
        ? "converted_properties"
        : "excluded_properties";
      const supabase = createClient();
      const { error } = await supabase.from(table).upsert(
        { propalt_property_id: propId, brand_id: removeModal.brandId, reason: removeReason, address: removeModal.address },
        { onConflict: "propalt_property_id" }
      );
      if (error) {
        console.error(`${table} upsert failed:`, error);
        alert(`Failed to save: ${error.message}`);
        return;
      }
    }
    setRemovedIds((prev) => {
      const next = new Set(prev);
      next.add(propId);
      localStorage.setItem("pe_removed", JSON.stringify([...next]));
      try {
        const log = JSON.parse(localStorage.getItem("pe_removed_log") ?? "[]");
        log.push({ id: propId, reason: removeReason, note: removeNote, at: new Date().toISOString() });
        localStorage.setItem("pe_removed_log", JSON.stringify(log));
      } catch {}
      return next;
    });
    setRemoveModal(null);
  }

  const agents = useMemo(
    () => Array.from(new Set(groups.map((g) => g.brand_name).filter(Boolean) as string[])).sort(),
    [groups]
  );

  useEffect(() => {
    if (!agentDropdownOpen) return;
    function handleClick(e: MouseEvent) {
      const t = e.target as Node;
      if (!agentThRef.current?.contains(t) && !dropdownRef.current?.contains(t)) {
        setAgentDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [agentDropdownOpen]);

  useEffect(() => {
    if (!typeDropdownOpen) return;
    function handleClick(e: MouseEvent) {
      const t = e.target as Node;
      if (!typeThRef.current?.contains(t) && !typeDropdownRef.current?.contains(t)) {
        setTypeDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [typeDropdownOpen]);

  useEffect(() => {
    if (!listingDropdownOpen) return;
    function handleClick(e: MouseEvent) {
      const t = e.target as Node;
      if (!listingThRef.current?.contains(t) && !listingDropdownRef.current?.contains(t)) {
        setListingDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [listingDropdownOpen]);

  function openAgentFilter() {
    setTypeDropdownOpen(false);
    setListingDropdownOpen(false);
    if (agentThRef.current) {
      const rect = agentThRef.current.getBoundingClientRect();
      setAgentDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setAgentDropdownOpen((o) => !o);
  }

  function openTypeFilter() {
    setAgentDropdownOpen(false);
    setListingDropdownOpen(false);
    if (typeThRef.current) {
      const rect = typeThRef.current.getBoundingClientRect();
      setTypeDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setTypeDropdownOpen((o) => !o);
  }

  function openListingFilter() {
    setAgentDropdownOpen(false);
    setTypeDropdownOpen(false);
    if (listingThRef.current) {
      const rect = listingThRef.current.getBoundingClientRect();
      setListingDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setListingDropdownOpen((o) => !o);
  }

  function toggleAgent(agent: string) {
    setExcludedAgents((prev) => {
      const next = new Set(prev);
      if (next.has(agent)) next.delete(agent);
      else next.add(agent);
      return next;
    });
  }

  function selectAllAgents() {
    setExcludedAgents(new Set());
  }

  function deselectAllAgents() {
    setExcludedAgents(new Set(agents));
  }

  async function handleSignOut() {
    if (DEMO_MODE) {
      window.location.href = "/login";
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const filtered = groups.filter((g) => {
    const q = search.trim().toUpperCase();
    const postcode = g.postcode?.toUpperCase() ?? "";
    const charAfter = postcode[q.length];
    const matchesSearch =
      !q ||
      (postcode.startsWith(q) && (charAfter === undefined || !/\d/.test(charAfter)));
    const matchesFilter =
      statusFilter === "all" ||
      (statusFilter === "property" && (g.type ?? "").includes("Property"));
    const isReduced = (g.listing_status ?? "").toLowerCase().includes("reduced");
    const matchesListing =
      listingFilter === "all" ||
      (listingFilter === "reduced" && isReduced) ||
      (listingFilter === "listed" && !isReduced);
    const eventDay = g.event_date?.slice(0, 10) ?? "";
    const matchesFrom = !dateFrom || eventDay >= dateFrom;
    const matchesTo = !dateTo || eventDay <= dateTo;
    const matchesAgent = excludedAgents.size === 0 || !excludedAgents.has(g.brand_name ?? "");
    const matchesAllowedAreas =
      allowedAreas.length === 0 ||
      allowedAreas.some((area) => matchesArea(g.postcode ?? "", area));
    const notRemoved = !removedIds.has(g.propalt_property_id ?? "");
    const matchesImportant = !importantOnly || importantIds.has(g.propalt_property_id ?? "");
    return matchesSearch && matchesFilter && matchesListing && matchesFrom && matchesTo && matchesAgent && notRemoved && matchesImportant && matchesAllowedAreas;
  });

  const agentFilterActive = excludedAgents.size > 0;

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

      <section className="pe-dash-hero">
        <div className="pe-container pe-dash-hero-inner">
          <div>
            <h1 className="pe-dash-title">On-Market Properties</h1>
          </div>
        </div>
        <div className="pe-dash-hero-deco-a" />
        <div className="pe-dash-hero-deco-b" />
      </section>

      <section className="pe-dash-filters-bar">
        <div className="pe-container pe-dash-filters-inner">
          <input
            className="pe-dash-search"
            type="search"
            placeholder="Search by postcode…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            className={`pe-dash-filter-btn pe-dash-filter-important${importantOnly ? " is-active" : ""}`}
            onClick={() => setImportantOnly((v) => !v)}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
              <path d="M8 1.5l1.8 3.6 4 .58-2.9 2.82.68 3.98L8 10.35l-3.58 1.88.68-3.98L2.2 5.68l4-.58L8 1.5z"
                stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"
                fill={importantOnly ? "currentColor" : "none"} />
            </svg>
            Show Only Important
          </button>
          <div className="pe-dash-date-section">
            <div className="pe-dash-date-presets">
              {DATE_PRESETS.map(({ key, label }) => {
                const range = getDateRange(key);
                const isActive = dateFrom === range.from && dateTo === range.to;
                return (
                  <button
                    key={key}
                    className={`pe-dash-date-preset${isActive ? " is-active" : ""}`}
                    onClick={() => { setDateFrom(range.from); setDateTo(range.to); }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="pe-dash-date-filters">
              <label className="pe-dash-date-label">
                From
                <input
                  className="pe-dash-date-input"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </label>
              <label className="pe-dash-date-label">
                To
                <input
                  className="pe-dash-date-input"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="pe-section pe-dash-table-section">
        <div className="pe-container">
          {filtered.length === 0 ? (
            <p className="pe-large-copy">No results match your filters.</p>
          ) : (
            <div className="pe-dash-table-wrap">
              <table className="pe-dash-table" ref={tableRef}>
                <thead ref={theadRef}>
                  <tr>
                    <th>Propalt Address</th>
                    <th>Contact Name</th>
                    <th
                      ref={agentThRef}
                      className={`pe-th-filterable${agentFilterActive ? " is-filtered" : ""}`}
                    >
                      <span>Agent</span>
                      <button
                        className={`pe-th-filter-btn${agentFilterActive || agentDropdownOpen ? " is-visible" : ""}`}
                        onClick={openAgentFilter}
                        title="Filter by agent"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M1 2.5h10M3 6h6M5 9.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </th>
                    <th
                      ref={typeThRef}
                      className={`pe-th-filterable${statusFilter !== "all" ? " is-filtered" : ""}`}
                    >
                      <span>Type</span>
                      <button
                        className={`pe-th-filter-btn${statusFilter !== "all" || typeDropdownOpen ? " is-visible" : ""}`}
                        onClick={openTypeFilter}
                        title="Filter by type"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M1 2.5h10M3 6h6M5 9.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </th>
                    <th>Status</th>
                    <th
                      ref={listingThRef}
                      className={`pe-th-filterable${listingFilter !== "all" ? " is-filtered" : ""}`}
                    >
                      <span>Listing Status</span>
                      <button
                        className={`pe-th-filter-btn${listingFilter !== "all" || listingDropdownOpen ? " is-visible" : ""}`}
                        onClick={openListingFilter}
                        title="Filter by listing status"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M1 2.5h10M3 6h6M5 9.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </th>
                    <th>Event Date</th>
                    <th>Listing Price</th>
                    <th>Reapit Matches</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((g) => (
                    <tr
                      key={g.id}
                      className="pe-dash-row-clickable"
                      onClick={() => handleRowClick(g)}
                    >
                      <td><CellTooltip text={g.propalt_address} className="pe-dash-address" /></td>
                      <td><CellTooltip text={g.name} className="pe-dash-name" /></td>
                      <td><CellTooltip text={g.brand_name} className="pe-dash-agent" /></td>
                      <td><CellTooltip text={g.type} className="pe-dash-meta" /></td>
                      <td><CellTooltip text={g.status === "nan" ? null : g.status} className="pe-dash-status" /></td>
                      <td className="pe-dash-listing-status">
                        {g.listing_status
                          ? <span className={`pe-listing-badge${(g.listing_status).toLowerCase().includes("reduced") ? " is-reduced" : ""}`}>
                              {(g.listing_status).toLowerCase().includes("reduced") ? "Reduced" : "Listed"}
                            </span>
                          : "—"}
                      </td>
                      <td className="pe-dash-event-date">{fmtDate(g.event_date)}</td>
                      <td className="pe-dash-price">{fmtPrice(g.price)}</td>
                      <td className="pe-dash-matches">{g.match_count}</td>
                      <td className="pe-dash-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          className={`pe-action-star${importantIds.has(g.propalt_property_id ?? "") ? " is-active" : ""}`}
                          onClick={(e) => toggleImportant(e, g.propalt_property_id ?? "")}
                          title={importantIds.has(g.propalt_property_id ?? "") ? "Remove from important" : "Mark as important"}
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 1.5l1.8 3.6 4 .58-2.9 2.82.68 3.98L8 10.35l-3.58 1.88.68-3.98L2.2 5.68l4-.58L8 1.5z"
                              stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"
                              fill={importantIds.has(g.propalt_property_id ?? "") ? "currentColor" : "none"} />
                          </svg>
                        </button>
                        <button
                          className="pe-action-remove"
                          onClick={(e) => openRemoveModal(e, g.propalt_property_id ?? "", g.propalt_address ?? "", g.brand_id ?? 1)}
                          title="Remove"
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {showGhost && typeof document !== "undefined" && createPortal(
        <div
          className="pe-ghost-header"
          style={{ top: ghostPos.top, left: ghostPos.left, width: ghostPos.width }}
        >
          <table className="pe-ghost-table" style={{ tableLayout: "fixed", width: "100%" }}>
            <thead>
              <tr>
                {["Propalt Address","Contact Name","Agent","Type","Status","Listing Status","Event Date","Listing Price","Reapit Matches",""].map((label, i) => (
                  <th key={i} style={{ width: ghostColWidths[i] }}>{label}</th>
                ))}
              </tr>
            </thead>
          </table>
        </div>,
        document.body
      )}

      {removeModal && (
        <div className="pe-modal-overlay" onClick={() => setRemoveModal(null)}>
          <div className="pe-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="pe-modal-title">Remove property</h2>
            <p className="pe-modal-address">{removeModal.address}</p>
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
                placeholder="Please describe…"
                value={removeNote}
                onChange={(e) => setRemoveNote(e.target.value)}
                rows={3}
              />
            )}
            <div className="pe-modal-actions">
              <button className="pe-modal-cancel" onClick={() => setRemoveModal(null)}>Cancel</button>
              <button className="pe-modal-confirm" onClick={confirmRemove} disabled={!removeReason}>Remove</button>
            </div>
          </div>
        </div>
      )}

      {typeDropdownOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={typeDropdownRef}
          className="pe-filter-dropdown"
          style={{ top: typeDropdownPos.top, left: typeDropdownPos.left }}
        >
          <div className="pe-filter-dropdown-header">Filter by type</div>
          {(["all", "property"] as const).map((option) => (
            <div
              key={option}
              className={`pe-filter-option${statusFilter === option ? " is-selected" : ""}`}
              onClick={() => { setStatusFilter(option); setTypeDropdownOpen(false); }}
            >
              {option === "all" ? "All" : "Property files"}
            </div>
          ))}
        </div>,
        document.body
      )}

      {listingDropdownOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={listingDropdownRef}
          className="pe-filter-dropdown"
          style={{ top: listingDropdownPos.top, left: listingDropdownPos.left }}
        >
          <div className="pe-filter-dropdown-header">Filter by listing</div>
          {(["all", "listed", "reduced"] as const).map((option) => (
            <div
              key={option}
              className={`pe-filter-option${listingFilter === option ? " is-selected" : ""}`}
              onClick={() => { setListingFilter(option); setListingDropdownOpen(false); }}
            >
              {option === "all" ? "All" : option.charAt(0).toUpperCase() + option.slice(1)}
            </div>
          ))}
        </div>,
        document.body
      )}

      {agentDropdownOpen && typeof document !== "undefined" && createPortal(
        <div
          ref={dropdownRef}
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

        .pe-dash-hero {
          background:
            linear-gradient(90deg, rgba(12, 6, 90, 0.97), rgba(12, 6, 90, 0.88)),
            radial-gradient(circle at 75% 35%, rgba(0, 115, 180, 0.45), transparent 40%),
            var(--lomond-main);
          color: var(--lomond-white); padding: 64px 0 72px;
          position: relative; overflow: hidden;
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
          width: 280px; height: 460px; background: rgba(0, 115, 180, 0.18); transform: rotate(42deg);
        }
        .pe-dash-title {
          margin: 8px 0 0; color: var(--lomond-white); font-family: var(--font-secondary);
          font-size: clamp(40px, 5vw, 64px); line-height: 1;
          font-weight: var(--semi-bold); letter-spacing: -1.2px;
        }
        .pe-dash-stats { display: flex; gap: 0; flex-shrink: 0; }
        .pe-dash-stat { padding: 0 36px; border-left: 1px solid rgba(255,255,255,0.18); text-align: right; }
        .pe-dash-stat strong {
          display: block; color: var(--lomond-white); font-family: var(--font-secondary);
          font-size: 40px; line-height: 1; font-weight: var(--semi-bold); letter-spacing: -0.5px;
        }
        .pe-dash-stat span {
          display: block; margin-top: 6px; color: rgba(255,255,255,0.6);
          font-family: var(--font-primary); font-size: 13px; font-weight: var(--medium);
          letter-spacing: 0.08em; text-transform: uppercase;
        }

        .pe-dash-filters-bar {
          background: var(--lomond-white); border-bottom: 1px solid var(--lomond-border);
          padding: 20px 0; position: sticky; top: 0; z-index: 40;
        }

        .pe-ghost-header {
          position: fixed; z-index: 39;
          background: var(--lomond-white);
          border-bottom: 2px solid var(--lomond-main);
          box-shadow: 0 2px 8px rgba(12,6,90,0.06);
        }
        .pe-ghost-table { border-collapse: collapse; font-family: var(--font-primary); font-size: 13px; }
        .pe-ghost-table th {
          text-align: left; padding: 10px 16px; color: var(--lomond-main);
          font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap;
          overflow: hidden; text-overflow: ellipsis;
        }
        .pe-ghost-table th:first-child { padding-left: 0; }
        .pe-dash-filters-inner { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
        .pe-dash-search {
          flex: 1; min-width: 200px; max-width: 320px;
          border: 1px solid #d7dcea; background: #f7f8fb; color: var(--lomond-main);
          padding: 10px 14px; font-family: var(--font-primary); font-size: 15px;
          outline: none; transition: border-color 240ms ease, box-shadow 240ms ease;
        }
        .pe-dash-search:focus {
          border-color: var(--lomond-secondary);
          box-shadow: 0 0 0 3px rgba(0, 115, 180, 0.1); background: var(--lomond-white);
        }
        .pe-dash-status-filters { display: flex; gap: 6px; flex-wrap: wrap; }
        .pe-dash-date-section { display: flex; flex-direction: column; gap: 8px; margin-left: auto; }
        .pe-dash-date-presets { display: flex; gap: 6px; }
        .pe-dash-date-preset {
          background: transparent; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 4px 10px; font-family: var(--font-primary); font-size: 12px;
          font-weight: var(--medium); cursor: pointer; transition: all 200ms ease; white-space: nowrap;
        }
        .pe-dash-date-preset:hover, .pe-dash-date-preset.is-active {
          background: var(--lomond-main); border-color: var(--lomond-main); color: var(--lomond-white);
        }
        .pe-dash-date-filters { display: flex; align-items: center; gap: 12px; }
        .pe-dash-date-label {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--font-primary); font-size: 13px; font-weight: var(--medium);
          color: var(--lomond-text);
        }
        .pe-dash-date-input {
          border: 1px solid #d7dcea; background: #f7f8fb; color: var(--lomond-main);
          padding: 7px 10px; font-family: var(--font-primary); font-size: 13px;
          outline: none; transition: border-color 240ms ease, box-shadow 240ms ease;
          cursor: pointer;
        }
        .pe-dash-date-input:focus {
          border-color: var(--lomond-secondary);
          box-shadow: 0 0 0 3px rgba(0, 115, 180, 0.1); background: var(--lomond-white);
        }
        .pe-dash-filter-btn {
          background: transparent; border: 1px solid #d7dcea; color: var(--lomond-text);
          padding: 7px 14px; font-family: var(--font-primary); font-size: 13px;
          font-weight: var(--medium); cursor: pointer; transition: all 200ms ease;
        }
        .pe-dash-filter-btn:hover, .pe-dash-filter-btn.is-active {
          background: var(--lomond-main); border-color: var(--lomond-main); color: var(--lomond-white);
        }
        .pe-dash-filter-important { display: inline-flex; align-items: center; gap: 6px; }
        .pe-dash-filter-important.is-active { background: #f0a500; border-color: #f0a500; color: #fff; }

        .pe-cell-tooltip {
          position: fixed; z-index: 9999; pointer-events: none;
          background: #1e1b4b; color: #fff;
          padding: 6px 12px; white-space: nowrap;
          font-family: var(--font-primary); font-size: 12px; line-height: 1.4;
          box-shadow: 0 4px 12px rgba(12,6,90,0.25);
        }

        .pe-dash-table-section { padding-top: 40px; }
        .pe-dash-table-wrap { overflow-x: auto; }
        .pe-dash-table {
          width: 100%; border-collapse: collapse;
          font-family: var(--font-primary); font-size: 13px;
        }
        .pe-dash-table thead tr { border-bottom: 2px solid var(--lomond-main); }
        .pe-dash-table th {
          text-align: left; padding: 0 8px 12px; color: var(--lomond-main);
          font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap;
        }
        .pe-dash-table th:first-child, .pe-dash-table td:first-child { padding-left: 0; }
        .pe-dash-table th:nth-child(n+6) { text-align: center; }
        .pe-ghost-table th:nth-child(n+6) { text-align: center; }
        .pe-dash-table tbody tr { border-bottom: 1px solid var(--lomond-border); transition: background 160ms ease; }
        .pe-dash-row-clickable { cursor: pointer; }
        .pe-dash-row-clickable:hover { background: #f0f4ff; }
        .pe-dash-table td { padding: 10px 8px; vertical-align: middle; }
        .pe-dash-address { color: var(--lomond-main); font-weight: var(--medium); min-width: 150px; max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pe-dash-name { color: var(--lomond-main); font-weight: var(--medium); white-space: nowrap; max-width: 120px; overflow: hidden; text-overflow: ellipsis; }
        .pe-dash-code { color: var(--lomond-text); font-family: monospace; font-size: 12px; white-space: nowrap; }
        .pe-dash-meta { color: var(--lomond-text); white-space: nowrap; max-width: 110px; overflow: hidden; text-overflow: ellipsis; }
        .pe-dash-agent { color: var(--lomond-text); white-space: nowrap; max-width: 100px; overflow: hidden; text-overflow: ellipsis; }
        .pe-dash-status { color: var(--lomond-text); white-space: nowrap; max-width: 80px; overflow: hidden; text-overflow: ellipsis; }
        .pe-dash-listing-status { white-space: nowrap; text-align: center; }
        .pe-dash-event-date { color: var(--lomond-text); white-space: nowrap; text-align: center; }
        .pe-listing-badge {
          display: inline-block; padding: 2px 10px;
          font-size: 11px; font-weight: var(--semi-bold); letter-spacing: 0.05em; text-transform: uppercase;
          background: rgba(0,115,180,0.1); color: var(--lomond-secondary);
        }
        .pe-listing-badge.is-reduced { background: rgba(180,60,0,0.1); color: #b43c00; }
        .pe-dash-price { color: var(--lomond-main); font-weight: var(--medium); white-space: nowrap; text-align: center; }
        .pe-dash-matches {
          font-weight: var(--semi-bold); color: var(--lomond-secondary);
          text-align: center; white-space: nowrap;
        }
        .pe-dash-actions { white-space: nowrap; text-align: center; padding-right: 0 !important; }
        .pe-action-star {
          background: none; border: none; cursor: pointer; padding: 4px;
          color: #c8d0e0; border-radius: 3px; transition: color 160ms ease;
          vertical-align: middle;
        }
        .pe-action-star:hover, .pe-action-star.is-active { color: #f0a500; }
        .pe-action-remove {
          background: none; border: none; cursor: pointer; padding: 4px;
          color: #c0392b; border-radius: 3px; transition: color 160ms ease;
          vertical-align: middle; margin-left: 2px;
        }
        .pe-action-remove:hover { color: #922b21; }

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

        .pe-th-filterable { position: relative; }
        .pe-th-filterable > span { vertical-align: middle; }
        .pe-th-filter-btn {
          display: inline-flex; align-items: center; justify-content: center;
          margin-left: 6px; padding: 2px 3px; background: none; border: none;
          cursor: pointer; color: #b0b8d0; border-radius: 3px;
          vertical-align: middle; opacity: 0;
          transition: color 160ms ease, background 160ms ease, opacity 160ms ease;
        }
        .pe-th-filterable:hover .pe-th-filter-btn,
        .pe-th-filter-btn.is-visible {
          opacity: 1;
        }
        .pe-th-filter-btn:hover, .pe-th-filter-btn.is-visible {
          color: var(--lomond-secondary); background: rgba(0,115,180,0.1);
        }
        .pe-th-filterable.is-filtered > span { color: var(--lomond-secondary); }

        .pe-filter-dropdown {
          position: fixed; z-index: 999;
          background: var(--lomond-white); border: 1px solid #d7dcea;
          box-shadow: 0 8px 24px rgba(12,6,90,0.12);
          min-width: 160px;
        }
        .pe-filter-dropdown-header {
          padding: 8px 14px; border-bottom: 1px solid #eef0f7;
          font-family: var(--font-primary); font-size: 11px; font-weight: var(--semi-bold);
          letter-spacing: 0.07em; text-transform: uppercase; color: var(--lomond-text);
        }
        .pe-filter-option {
          padding: 9px 14px; cursor: pointer;
          font-family: var(--font-primary); font-size: 13px; color: var(--lomond-main);
          transition: background 120ms ease;
        }
        .pe-filter-option:hover { background: #f0f4ff; }
        .pe-filter-option.is-selected { color: var(--lomond-secondary); font-weight: var(--semi-bold); }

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
          color: var(--lomond-main); outline: none;
          transition: border-color 200ms ease;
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

        @media (max-width: 900px) {
          .pe-dash-hero-inner { flex-direction: column; align-items: flex-start; }
          .pe-dash-stat { padding: 0 24px; }
          .pe-dash-stat:first-child { padding-left: 0; border-left: 0; }
        }
      `}</style>
    </div>
  );

  function handleRowClick(g: PropertyGroup) {
    if (g.propalt_property_id) {
      logEvent("view", g.propalt_property_id, g.brand_id ?? 1);
      const ids = filtered
        .map((x) => x.propalt_property_id)
        .filter(Boolean) as string[];
      sessionStorage.setItem("pe_property_list", JSON.stringify(ids));
      router.push(`/properties/${g.propalt_property_id}`);
    }
  }
}
