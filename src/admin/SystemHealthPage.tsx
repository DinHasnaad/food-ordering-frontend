// SystemHealthPage.tsx (NEW, backend #105 step 44)
// The admin's System health page at /admin/health (admins only: App.tsx wraps it in RequireRole).
// The same facts as /health and /metrics, but in plain English:
// 1. A banner with the overall traffic light (green / amber / red) and one sentence
// 2. "Needs a look": each warning with the numbers behind it and the next step
// 3. One card per service: what it does; when it is down, what customers notice + what to do
// 4. The numbers since the API started (orders, payments, errors, slowest page...)
// It loads GET /api/admin/system-health again every 15 seconds, so it stays up to date.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { HealthLevel, SystemHealth } from "./adminTypes";
import "../owner/OwnerPage.css"; // the same cards as the Owner dashboard and Admin page
import "./SystemHealthPage.css";

const REFRESH_MS = 15000; // 15 seconds, the same as Prometheus reads /metrics

// The emoji in front of each traffic light, so the colour is not the only clue
const LEVEL_ICON: Record<HealthLevel, string> = {
  green: "🟢",
  amber: "🟠",
  red: "🔴",
};

// ISO time from the backend (UTC) -> "14:05" in UK time
function ukTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// For sorting: red = 0 comes before amber = 1
function redFirst(level: HealthLevel): number {
  return level === "red" ? 0 : 1;
}

function SystemHealthPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });

  // Load once now, then every 15 seconds. The cleanup function stops the timer
  // when the admin leaves the page (otherwise it would keep calling the API).
  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/admin/system-health");
      setStatus(result.status);
      if (result.status.state === "success") {
        setHealth(result.data as SystemHealth);
      }
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="page owner-page">
      <p>
        <Link to="/admin">← Back to Admin</Link>
      </p>
      <h1>System health</h1>

      {status.state === "loading" && !health && (
        <p className="muted">Checking...</p>
      )}
      {/* The API itself not answering is the worst case: say so plainly */}
      {status.state === "failure" && (
        <p className="form-message error">
          {status.message} If the API is not running, nothing below can be
          checked: start it first.
        </p>
      )}

      {health && (
        <>
          {/* 1. The overall traffic light */}
          <section className={`health-banner ${health.overall}`}>
            <strong>
              {LEVEL_ICON[health.overall]} {health.headline}
            </strong>
            <span className="muted">
              Checked at {ukTime(health.checked_at)} · updates every 15 seconds
            </span>
          </section>

          {/* 2. Warnings, worst first (red before amber) */}
          {health.warnings.length > 0 && (
            <>
              <h2 className="admin-heading">Needs a look</h2>
              {[...health.warnings]
                .sort((a, b) => redFirst(a.level) - redFirst(b.level))
                .map((warning) => (
                  <article
                    key={warning.title}
                    className={`owner-card health-card ${warning.level}`}
                  >
                    <h3>
                      {LEVEL_ICON[warning.level]} {warning.title}
                    </h3>
                    <p>{warning.detail}</p>
                    <p className="health-action">
                      <strong>What to do:</strong> {warning.action}
                    </p>
                  </article>
                ))}
            </>
          )}

          {/* 3. One card per service */}
          <h2 className="admin-heading">Services</h2>
          <div className="health-grid">
            {health.services.map((service) => (
              <article
                key={service.key}
                className={`owner-card health-card ${service.level}`}
              >
                <h3>
                  {LEVEL_ICON[service.level]} {service.name}
                </h3>
                <p className="muted">{service.job}</p>
                {service.up ? (
                  <p className="health-ok">Working</p>
                ) : (
                  <>
                    <p>
                      <strong>Down.</strong> {service.impact}
                    </p>
                    <p className="health-action">
                      <strong>What to do:</strong> {service.action}
                    </p>
                  </>
                )}
              </article>
            ))}
          </div>

          {/* 4. The numbers. They start again from 0 when the API restarts. */}
          <h2 className="admin-heading">
            Since the API started at {ukTime(health.numbers.since)}
          </h2>
          <div className="health-numbers">
            <div>
              <span>{health.numbers.orders_paid}</span>orders paid
            </div>
            <div>
              <span>{health.numbers.payments_failed}</span>failed payments
            </div>
            <div>
              <span>{health.numbers.requests}</span>requests
            </div>
            <div>
              <span>{health.numbers.error_rate_percent}%</span>server errors (
              {health.numbers.server_errors})
            </div>
            <div>
              <span>{health.numbers.dead_letters ?? "?"}</span>dead-letter
              events
            </div>
            <div>
              <span>{health.numbers.assistant_questions}</span>assistant
              questions
            </div>
          </div>
          {health.numbers.slowest_path && (
            <p className="muted">
              Slowest page: {health.numbers.slowest_path} (
              {health.numbers.slowest_average_seconds} s on average)
            </p>
          )}
        </>
      )}
    </main>
  );
}

export default SystemHealthPage;
