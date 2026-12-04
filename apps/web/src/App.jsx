import { useEffect, useMemo, useState } from "react";
import { Building2, ChevronDown, MapPin, Search } from "lucide-react";

const apiBase = import.meta.env.VITE_API_URL || "";
const allLocations = "All locations";

export default function App() {
  const [businesses, setBusinesses] = useState([]);
  const [status, setStatus] = useState("Checking");
  const [crawlState, setCrawlState] = useState("running");
  const [run, setRun] = useState(0);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState(allLocations);

  useEffect(() => {
    const controller = new AbortController();
    const options = { cache: "no-store", signal: controller.signal };
    const timer = setTimeout(() => {
      async function checkHealth() {
        try {
          const response = await fetch(`${apiBase}/health`, options);
          if (!controller.signal.aborted) setStatus(response.ok ? "Connected" : "Unavailable");
        } catch {
          if (!controller.signal.aborted) setStatus("Unavailable");
        }
      }

      async function crawl() {
        try {
          const response = await fetch(`${apiBase}/api/crawl`, options);
          if (!response.ok) throw new Error("Crawl failed");
          const data = await response.json();
          if (controller.signal.aborted) return;
          const rows = Array.isArray(data) ? data : data?.businesses;
          setBusinesses(Array.isArray(rows) ? rows : []);
          setCity(allLocations);
          setCrawlState("complete");
        } catch {
          if (!controller.signal.aborted) setCrawlState("failed");
        }
      }

      checkHealth();
      crawl();
    }, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [run]);

  const cities = useMemo(() => [...new Set(businesses.map(({ city }) => city).filter(Boolean))].sort(), [businesses]);
  const activityCount = new Set(businesses.map(({ department }) => department).filter(Boolean)).size;
  const visibleBusinesses = useMemo(() => {
    const term = query.trim().toLowerCase();
    return businesses.filter((business) => {
      const searchable = [business.name, business.address, business.city, business.department].filter(Boolean).join(" ").toLowerCase();
      return searchable.includes(term) && (city === allLocations || business.city === city);
    }).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [businesses, city, query]);

  const running = crawlState === "running";
  const hasResults = businesses.length > 0 || crawlState === "complete";

  function refresh() {
    setStatus("Checking");
    setCrawlState("running");
    setRun((value) => value + 1);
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
              {hasResults && <span>{visibleBusinesses.length} of {businesses.length}</span>}
            </div>
            <div className="controls">
              <label className="search-box">
                <Search size={18} aria-hidden="true" />
                <input aria-label="Search businesses" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search businesses…" />
              </label>
              <label className="location-select">
                <span>Location</span>
                <select value={city} onChange={(event) => setCity(event.target.value)}>
                  <option>{allLocations}</option>
                  {cities.map((item) => <option key={item}>{item}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </label>
            </div>
          </div>

          {crawlState === "failed" && <p className="notice" role="status">The crawl failed. Use Run crawl to try again.</p>}
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Business listings table">
            <table>
              <thead><tr><th scope="col">Business</th><th scope="col">Activity</th><th scope="col">Location</th><th scope="col">Source</th></tr></thead>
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
        </section>
      </main>
    </>
  );
}
