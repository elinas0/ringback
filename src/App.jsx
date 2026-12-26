import { useEffect, useRef, useState } from "react";
import "./App.css";

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function pillClass(status) {
  if (status === "Booked") return "pill pill-booked";
  if (status === "Missed call") return "pill pill-missed";
  return "pill pill-progress";
}

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const threadRef = useRef(null);

  useEffect(() => {
    let stop = false;

    async function load() {
      try {
        const res = await fetch("/api/state");
        if (!res.ok) throw new Error("The demo server did not answer.");
        const json = await res.json();
        if (stop) return;
        setData(json);
        setError("");
        setSelectedId((cur) => cur ?? (json.calls[0]?.id ?? null));
      } catch {
        if (!stop) {
          setError("Could not reach the demo server. Run npm start, then reload.");
        }
      }
    }

    load();
    const timer = setInterval(load, 1000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, []);

  const calls = data?.calls ?? [];
  const selected = calls.find((c) => c.id === selectedId) ?? calls[0] ?? null;

  // Keep the selected call valid after a reset.
  useEffect(() => {
    if (calls.length && !calls.some((c) => c.id === selectedId)) {
      setSelectedId(calls[0].id);
    }
  }, [calls, selectedId]);

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [selected?.id, selected?.messages?.length]);

  async function simulate() {
    setBusy(true);
    try {
      const res = await fetch("/api/calls/simulate", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not start the call.");
      setSelectedId(json.id);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (!res.ok) throw new Error("Could not reset the demo.");
      setSelectedId(null);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="page">
        <div className="loading">{error || "Loading the demo…"}</div>
      </div>
    );
  }

  const texted = calls.filter((c) =>
    c.messages.some((m) => m.from === "business")
  ).length;
  const answered = calls.filter((c) =>
    c.messages.some((m) => m.from === "customer")
  ).length;
  const bookings = calls.filter((c) => c.booking).length;
  const running = data.running;

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <div>
            <h1>Ringback</h1>
            <p>Missed-call text-back demo</p>
          </div>
        </div>
        <div className="topbar-right">
          <span className="demo-badge">Demo mode · no keys · fake SMS</span>
          <button className="btn ghost" onClick={reset} disabled={busy}>
            Reset
          </button>
          <button
            className="btn primary"
            onClick={simulate}
            disabled={busy || running}
          >
            {running ? "Call in progress…" : "New missed call"}
          </button>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <section className="stats" aria-label="Demo numbers">
        <div className="stat">
          <span className="stat-label">Missed calls</span>
          <span className="stat-value">{calls.length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Auto-texts sent</span>
          <span className="stat-value">{texted}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Customer replies</span>
          <span className="stat-value">{answered}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Bookings</span>
          <span className="stat-value">{bookings}</span>
        </div>
      </section>

      <main className="board">
        <aside className="panel calls-panel">
          <div className="panel-head">
            <h2>Missed calls</h2>
            <span className="muted">Newest first</span>
          </div>
          <ul className="call-list">
            {calls.map((c) => {
              const last = c.messages[c.messages.length - 1];
              const active = selected && c.id === selected.id;
              return (
                <li key={c.id}>
                  <button
                    className={"call-item" + (active ? " active" : "")}
                    onClick={() => setSelectedId(c.id)}
                  >
                    <span className="call-top">
                      <span className="call-name">{c.customer}</span>
                      <span className="call-time">{fmtTime(c.missedAt)}</span>
                    </span>
                    <span className="call-phone">{c.phone}</span>
                    <span className="call-bottom">
                      <span className={pillClass(c.status)}>{c.status}</span>
                      <span className="call-snippet">
                        {last ? last.text : "No text yet"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="panel thread-panel">
          {selected ? (
            <>
              <div className="panel-head thread-head">
                <div>
                  <h2>{selected.customer}</h2>
                  <p className="muted">
                    {selected.phone}
                    {selected.booking ? ` · ${selected.booking.service}` : ""}
                  </p>
                </div>
                <span className={pillClass(selected.status)}>
                  {selected.status}
                </span>
              </div>
              <div className="thread" ref={threadRef}>
                <div className="event">
                  <span className="event-dot" aria-hidden="true" />
                  Missed call · {fmtTime(selected.missedAt)}
                </div>
                {selected.messages.map((m, i) => (
                  <div
                    key={i}
                    className={
                      "bubble-row " +
                      (m.from === "business" ? "business" : "customer")
                    }
                  >
                    <div className="bubble">
                      {m.from === "business" && m.auto && (
                        <span className="auto-tag">Auto-text</span>
                      )}
                      <p>{m.text}</p>
                      <span className="bubble-time">{fmtTime(m.at)}</span>
                    </div>
                  </div>
                ))}
                {running && selected.id === calls[0]?.id && (
                  <div className="typing">Next step is on its way…</div>
                )}
              </div>
            </>
          ) : (
            <div className="empty">No calls yet. Press “New missed call”.</div>
          )}
        </section>

        <aside className="panel booking-panel">
          <div className="panel-head">
            <h2>Booking</h2>
          </div>
          {selected?.booking ? (
            <div className="booking-card">
              <div className="booking-check" aria-hidden="true">
                ✓
              </div>
              <div className="booking-status">Appointment confirmed</div>
              <div className="booking-code">{selected.booking.code}</div>
              <dl>
                <dt>Service</dt>
                <dd>{selected.booking.service}</dd>
                <dt>Time</dt>
                <dd>{selected.booking.slot}</dd>
                <dt>Address</dt>
                <dd>{selected.booking.address}</dd>
              </dl>
              <p className="fine">
                Demo booking only. No calendar was changed.
              </p>
            </div>
          ) : (
            <div className="booking-empty">
              <p>No booking yet.</p>
              <p className="muted">
                A booking card appears here when the customer picks a time.
              </p>
            </div>
          )}
          <div className="how">
            <h3>How the demo works</h3>
            <ol>
              <li>A call is missed.</li>
              <li>The business sends a text back in seconds.</li>
              <li>The customer replies.</li>
              <li>The business offers a time.</li>
              <li>The customer confirms. A booking is made.</li>
            </ol>
          </div>
        </aside>
      </main>

      <footer className="foot">
        Demo mode: fake phone numbers and fake texts. No real SMS is sent. No
        API keys are needed.
      </footer>
    </div>
  );
}
