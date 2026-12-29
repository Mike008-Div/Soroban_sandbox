import { useEffect, useState, useCallback, useRef } from "react";
import StatusHeader from "./components/StatusHeader.jsx";
import AccountsPanel from "./components/AccountsPanel.jsx";
import ContractsPanel from "./components/ContractsPanel.jsx";
import ScenarioRunner from "./components/ScenarioRunner.jsx";

// How often the dashboard polls the API on its own.
const POLL_INTERVAL_MS = 4000;

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    let msg = `HTTP ${res.status} ${res.statusText}`;
    try {
      const data = await res.json();
      if (data && data.error) msg = data.error;
    } catch (_) {}
    throw new Error(msg);
  }
  return res.json();
}

export default function App() {
  const [status, setStatus] = useState(null);
  const [accounts, setAccounts] = useState({});
  const [contracts, setContracts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const inFlight = useRef(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("sandbox-theme") || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("sandbox-theme", theme);
  }, [theme]);

  const refresh = useCallback(async (isManualRetry = false) => {
    // Skip a poll that lands while a fetch is still running (for example right
    // after a manual Refresh), so responses can't arrive out of order.
    if (inFlight.current && !isManualRetry) return;
    inFlight.current = true;
    if (isManualRetry) setRetrying(true);
    try {
      const [s, a, c] = await Promise.all([
        getJson("/api/status"),
        getJson("/api/accounts"),
        getJson("/api/contracts"),
      ]);
      setStatus(s);
      setAccounts(a || {});
      setContracts(c || {});
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Failed to connect to Sandbox API");
    } finally {
      setLoading(false);
      inFlight.current = false;
      if (isManualRetry) setRetrying(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(() => refresh(false), POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refresh]);

  return (
    <div className="app">
  <a href="#main-content" className="skip-link">
    Skip to main content
  </a>
  <header className="app-header">
        <div>
          <h1>Soroban Sandbox</h1>
          <p className="subtitle">Local dev dashboard — accounts, contracts, and scenario runs.</p>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            className="retry-btn"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
        {!error && (
          <button
            type="button"
            className="retry-btn"
            onClick={() => refresh(true)}
            disabled={retrying}
            title={`Also refreshes on its own every ${POLL_INTERVAL_MS / 1000} seconds`}
            aria-label="Refresh status, accounts and contracts now"
          >
            {retrying ? "Refreshing..." : "Refresh"}
          </button>
        )}
        {error && (
          <button
            className="retry-btn"
            onClick={() => refresh(true)}
            disabled={retrying}
            aria-label="Retry connection to Sandbox API"
          >
            {retrying ? "Retrying..." : "Retry Connection"}
          </button>
        )}
        </div>
      </header>

      {error && (
        <div className="panel error-panel" role="alert">
          <div>
            <span className="fail font-bold">API Connection Error:</span> {error}
          </div>
          <p className="empty" style={{ margin: "8px 0 12px 0" }}>
            The dashboard could not reach the Sandbox API server. Ensure <code>sandbox ui</code> is running.
          </p>
          <button onClick={() => refresh(true)} disabled={retrying}>
            {retrying ? "Retrying..." : "Retry Now"}
          </button>
        </div>
      )}

      <main id="main-content">
        <StatusHeader status={status} loading={loading && !status} error={error} lastUpdated={lastUpdated} />
        <AccountsPanel accounts={accounts} loading={loading && Object.keys(accounts).length === 0} />
        <ContractsPanel contracts={contracts} loading={loading && Object.keys(contracts).length === 0} />
        <ScenarioRunner />
      </main>
    </div>
  );
}
