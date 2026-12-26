# Ringback

![Ringback dashboard: missed calls, text thread and booking in demo mode](docs/screenshot.avif)

**Missed-call text-back demo.** A missed call gets a text back in seconds. The customer replies, picks a time, and a booking appears on one dashboard.

This repo shows the full flow for a small service business (for example a plumber or an AC repair shop). It runs in **demo mode**: no API keys, no phone numbers to buy, no cost. Fake calls and fake texts are played by the server on a timer.

## What the dashboard shows

- **Missed calls** — every missed call with its status: `Missed call`, `Text sent`, `Replied`, `Offer sent` or `Booked`.
- **Text thread** — the auto text-back, the customer reply, the offered time and the confirmation. The first business message is marked **Auto-text**.
- **Booking** — a booking card with a confirmation code, the service, the time slot and the address.
- **Counters** — missed calls, auto-texts sent, customer replies and bookings.

The screenshot above is from the running demo. Press **New missed call** to run the full flow live. Press **Reset** to go back to the sample calls.

## Quick start

```bash
git clone https://github.com/elinas0/ringback.git
cd ringback
npm install
npm run build
npm start
```

Open http://localhost:3000.

To change the port: `PORT=8080 npm start`.

For front-end development, run the server and the Vite dev server in two terminals:

```bash
npm run dev:server   # API on http://localhost:3000
npm run dev:web      # React app on http://localhost:5173 (proxies /api to the server)
```

## How the flow works

When you press **New missed call**, the server runs these steps in the background:

| Time | Step | Status after | What is added |
|------|------|--------------|---------------|
| 0.0 s | A call is missed | `Missed call` | Call appears in the list |
| 1.2 s | Auto text-back is sent | `Text sent` | Business message (Auto-text) |
| 3.2 s | Customer replies with the problem | `Replied` | Customer message |
| 5.0 s | Business offers a time slot | `Offer sent` | Business message |
| 6.9 s | Customer confirms the time | `Offer sent` | Customer message |
| 8.1 s | Booking is made | `Booked` | Booking card with code `RB-xxxx` |

The dashboard asks the server for the latest state once a second, so the thread and the booking fill in by themselves.

## Demo mode

- Every customer name, phone number, address and message is fake.
- No real SMS is sent. No calendar is changed.
- No keys or `.env` file are needed.
- All data is kept in memory. A server restart goes back to the three sample calls.

## API

| Method | Path | What it does |
|--------|------|--------------|
| `GET` | `/api/state` | Returns the business details, all calls with their messages, bookings and the `running` flag |
| `POST` | `/api/calls/simulate` | Starts one new missed call and runs the full flow. Returns `{ "id": "c-1050" }`. Returns `409` if a call is already in progress |
| `POST` | `/api/reset` | Cancels any running flow and goes back to the sample calls |

Each call looks like this:

```json
{
  "id": "c-1050",
  "customer": "Alicia Moreno",
  "phone": "+1 732 555 0134",
  "status": "Booked",
  "missedAt": "2026-12-26T16:10:00.000Z",
  "messages": [
    { "from": "business", "at": "2026-12-26T16:10:01.200Z", "text": "Hi, this is Harbor Plumbing & AC...", "auto": true },
    { "from": "customer", "at": "2026-12-26T16:10:03.200Z", "text": "Hi, my AC is not cooling..." }
  ],
  "booking": {
    "code": "RB-1050",
    "service": "AC repair",
    "slot": "Today, 2:00–4:00 PM",
    "address": "88 Livingston Ave, New Brunswick, NJ"
  }
}
```

## Project structure

```
ringback/
  server.js          Express server: API, demo flow on timers, serves the built app
  index.html         Vite page entry
  vite.config.js     React plugin and /api proxy for development
  docs/
    screenshot.avif  Dashboard screenshot used in this README
  src/
    main.jsx         React entry
    App.jsx          Dashboard: call list, text thread, booking card
    App.css          Styles
  dist/              Built React app (made by npm run build, not in git)
```

**Stack:** Node.js, Express, React, Vite. Plain CSS. No database.

## How to make it live (next steps)

This demo stops at the edge of the business. To make it real, replace the fake steps with real services:

1. Connect a phone number and a missed-call webhook (for example Twilio or a voice provider).
2. Send the text-back with an SMS provider.
3. Receive the customer reply on the same number and add an AI agent to answer common questions and offer real open slots.
4. Write the booking to a calendar or CRM.
5. Move the in-memory store to a database and add a login for staff.

See also [leadloop](https://github.com/elinas0/leadloop), an open-source lead-to-call pipeline that can take a lead from this flow and run the follow-up.

## Licence

MIT. See [LICENSE](LICENSE).

---

Built by [Elisha Enaruvbe](https://github.com/elinas0).
