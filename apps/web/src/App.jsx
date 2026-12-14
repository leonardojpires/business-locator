import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, ChevronDown, ChevronLeft, ChevronRight, MapPin, Search } from "lucide-react";

const apiBase = import.meta.env.VITE_API_URL || "";
const allLocations = "All locations";
const pageSize = 20;

export default function App() {
  const [businesses, setBusinesses] = useState([]);
  const [status, setStatus] = useState("Checking");
  const [crawlState, setCrawlState] = useState("running");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState(allLocations);
  const [sort, setSort] = useState({ key: "name", direction: "asc" });
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [pagination, setPagination] = useState({
    pageSize,
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [locationOpen, setLocationOpen] = useState(false);
  const locationRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { cache: "no-store", signal: controller.signal };
    async function checkHealth() {
      try {
        const response = await fetch(`${apiBase}/health`, options);
        if (!controller.signal.aborted) setStatus(response.ok ? "Connected" : "Unavailable");
      } catch {
        if (!controller.signal.aborted) setStatus("Unavailable");
      }
    }

    async function loadBusinesses() {
      try {
        setCrawlState("running");
        const response = await fetch(`${apiBase}/api/crawl?page=${page}&pageSize=${pageSize}`, options);
        if (!response.ok) throw new Error("Failed to load businesses");
        const data = await response.json();
        if (controller.signal.aborted) return;
        const rows = data?.businesses;
        setBusinesses(Array.isArray(rows) ? rows : []);
        setPagination({
          pageSize: data?.pagination?.pageSize ?? pageSize,
          totalItems: data?.pagination?.totalItems ?? 0,
          totalPages: data?.pagination?.totalPages ?? 0,
          hasNextPage: Boolean(data?.pagination?.hasNextPage),
          hasPreviousPage: Boolean(data?.pagination?.hasPreviousPage),
        });
        setCrawlState("complete");
      } catch {
        if (!controller.signal.aborted) setCrawlState("failed");
      }
    }

    checkHealth();
    loadBusinesses();

    return () => {
      controller.abort();
    };
  }, [page, reload]);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!locationRef.current?.contains(event.target)) setLocationOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") setLocationOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);
  const cities = useMemo(() => [...new Set(businesses.map(({ city }) => city).filter(Boolean))].sort(), [businesses]);
  const activityCount = new Set(businesses.map(({ department }) => department).filter(Boolean)).size;
  const visibleBusinesses = useMemo(() => {
    const term = query.trim().toLowerCase();
    return businesses.filter((business) => {
      const searchable = [business.name, business.address, business.city, business.department].filter(Boolean).join(" ").toLowerCase();
      return searchable.includes(term) && (city === allLocations || business.city === city);
    }).sort((a, b) => {
      const left = sort.key === "location" ? (a.city || a.address) : a[sort.key];
      const right = sort.key === "location" ? (b.city || b.address) : b[sort.key];
      return String(left || "").localeCompare(String(right || ""), undefined, { numeric: true, sensitivity: "base" }) * (sort.direction === "asc" ? 1 : -1);
    });
  }, [businesses, city, query, sort]);

  const running = crawlState === "running";
  const hasResults = businesses.length > 0 || crawlState === "complete";
  const pageCount = pagination.totalPages;
  const currentPage = page;
  const firstResult = pagination.totalItems ? (currentPage - 1) * pagination.pageSize + 1 : 0;
  const lastResult = Math.min(currentPage * pagination.pageSize, pagination.totalItems);

  async function refresh() {
    setCrawlState("running");
    try {
      const response = await fetch(`${apiBase}/api/crawl/crawl`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Crawl failed");
      setCity(allLocations);
      setPage(1);
      setReload((value) => value + 1);
    } catch {
      setCrawlState("failed");
    }
  }

  function changeSort(key) {
    setPage(1);
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  }

  function sortHeading(label, key) {
    const active = sort.key === key;
    return (
      <th scope="col" aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" className="sort-button" onClick={() => changeSort(key)}>
          {label}<span className={`sort-indicator${active ? " active" : ""}`} aria-hidden="true">{active ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}</span>
        </button>
      </th>
    );
  }

  return (
    <>
      <header className="header">
        <div className="shell header-inner">
          <div className="brand"><span className="brand-icon"><MapPin size={19} aria-hidden="true" /></span>Business Locator</div>
          <span className="status" data-status={status} role="status"><span />API {status.toLowerCase()}</span>
        </div>
      </header>

      <main className="shell page">
        <div className="intro">
          <h1>Business directory</h1>
          <button type="button" className="crawl-button" disabled={running} onClick={refresh}>
            {running ? "Crawling…" : "Run crawl"}
          </button>
        </div>

        <dl className="overview" aria-label="Directory totals">
          <div><dt>Businesses</dt><dd>{hasResults ? businesses.length : "—"}</dd></div>
          <div><dt>Locations</dt><dd>{hasResults ? cities.length : "—"}</dd></div>
          <div><dt>Activities</dt><dd>{hasResults ? activityCount : "—"}</dd></div>
        </dl>

        <section className="directory" aria-labelledby="listings-title">
          <div className="directory-header">
            <div className="section-heading">
              <h2 id="listings-title">Listings</h2>
              {hasResults && <span>{visibleBusinesses.length} shown on this page · {pagination.totalItems} total</span>}
            </div>
            <div className="controls">
              <label className="search-box">
                <Search size={18} aria-hidden="true" />
                <input aria-label="Search businesses" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search businesses…" />
              </label>
              <div className="location-select" ref={locationRef}>
                <span>Location</span>
                <button type="button" className="location-trigger" aria-haspopup="listbox" aria-expanded={locationOpen} onClick={() => setLocationOpen((open) => !open)}>
                  <span>{city}</span><ChevronDown size={16} aria-hidden="true" />
                </button>
                {locationOpen && <div className="location-options" role="listbox" aria-label="Choose a location">
                  {[allLocations, ...cities].map((item) => (
                    <button type="button" role="option" aria-selected={city === item} className={`location-option${city === item ? " selected" : ""}`} key={item} onClick={() => { setCity(item); setPage(1); setLocationOpen(false); }}>
                      {item}
                    </button>
                  ))}
                </div>}
              </div>
            </div>
          </div>

          {crawlState === "failed" && <p className="notice" role="status">The crawl failed. Use Run crawl to try again.</p>}
          {pageCount > 1 && (
            <nav className="pagination pagination-top" aria-label="Listings pages, top">
              <span className="pagination-summary">Showing {firstResult}–{lastResult} of {pagination.totalItems}</span>
              <div className="pagination-controls">
                <button type="button" className="page-button page-arrow" aria-label="Previous page" disabled={running || !pagination.hasPreviousPage} onClick={() => setPage(currentPage - 1)}>
                  <ChevronLeft size={17} aria-hidden="true" /><span>Previous</span>
                </button>
                <span className="page-indicator" aria-live="polite">Page {currentPage} of {pageCount}</span>
                <button type="button" className="page-button page-arrow" aria-label="Next page" disabled={running || !pagination.hasNextPage} onClick={() => setPage(currentPage + 1)}>
                  <span>Next</span><ChevronRight size={17} aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Business listings table">
            <table>
              <thead><tr>{sortHeading("Business", "name")}{sortHeading("Activity", "department")}{sortHeading("Location", "location")}{sortHeading("Source", "url")}</tr></thead>
              <tbody>
                {visibleBusinesses.map((business) => (
                  <tr key={business.id ?? business.url ?? business.name}>
                    <th scope="row"><span className="business-name"><span className="business-icon"><Building2 size={17} aria-hidden="true" /></span>{business.name || "Unnamed business"}</span></th>
                    <td>{business.department || "—"}</td>
                    <td>{business.city || business.address || "—"}</td>
                    <td>{business.url ? <a href={business.url} target="_blank" rel="noreferrer" aria-label={`View source for ${business.name || "unnamed business"}`}>View source</a> : "—"}</td>
                  </tr>
                ))}
                {running && !hasResults && (
                  <tr><td className="loading-cell" colSpan={4}>
                    <div className="loading-state" role="status" aria-live="polite" aria-label="Loading business listings">
                      <div className="loading-orbit" aria-hidden="true"><span /><span /><span /><MapPin size={21} /></div>
                      <div className="loading-copy">
                        <strong>Finding local businesses</strong>
                        <span>Gathering listings and getting your directory ready…</span>
                      </div>
                      <div className="skeleton-list" aria-hidden="true">
                        {[0, 1, 2].map((item) => <div className="skeleton-row" key={item}><i /><span /><span /><span /></div>)}
                      </div>
                    </div>
                  </td></tr>
                )}
                {!visibleBusinesses.length && !running && (
                  <tr><td className="message" colSpan={4} aria-live="polite">
                    {businesses.length ? "No listings match your filters." : crawlState === "complete" ? "The crawl returned no business listings." : "No listings available."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          {pageCount > 1 && (
            <nav className="pagination" aria-label="Listings pages">
              <span className="pagination-summary">Showing {firstResult}–{lastResult} of {pagination.totalItems}</span>
              <div className="pagination-controls">
                <button type="button" className="page-button page-arrow" aria-label="Previous page" disabled={running || !pagination.hasPreviousPage} onClick={() => setPage(currentPage - 1)}>
                  <ChevronLeft size={17} aria-hidden="true" /><span>Previous</span>
                </button>
                <span className="page-indicator" aria-live="polite">Page {currentPage} of {pageCount}</span>
                <button type="button" className="page-button page-arrow" aria-label="Next page" disabled={running || !pagination.hasNextPage} onClick={() => setPage(currentPage + 1)}>
                  <span>Next</span><ChevronRight size={17} aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </section>
      </main>
    </>
  );
}
