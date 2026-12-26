import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const business = {
  name: "Harbor Plumbing & AC",
  city: "New Brunswick, NJ",
  phone: "(732) 555-0142",
  hours: "Mon–Sat, 8:00 AM–6:00 PM",
};

const textBack =
  "Hi, this is Harbor Plumbing & AC. Sorry we missed your call. How can we help?";

// Fake customers for the "New missed call" button.
const scenarios = [
  {
    customer: "Alicia Moreno",
    phone: "+1 732 555 0134",
    service: "AC repair",
    reply: "Hi, my AC is not cooling. Can someone come today?",
    offer: "We can come today between 2:00 and 4:00 PM. Does that work?",
    confirm: "Yes, 2:00 PM is good. Thank you!",
    slot: "Today, 2:00–4:00 PM",
    address: "88 Livingston Ave, New Brunswick, NJ",
  },
  {
    customer: "James Carter",
    phone: "+1 732 555 0161",
    service: "Water heater repair",
    reply: "Hello, my water heater is leaking. Do you fix those?",
    offer:
      "Yes, we do. We can come tomorrow between 9:00 and 11:00 AM. Is that OK?",
    confirm: "Tomorrow morning works for me.",
    slot: "Tomorrow, 9:00–11:00 AM",
    address: "215 Hamilton St, New Brunswick, NJ",
  },
  {
    customer: "Sofia Bennett",
    phone: "+1 732 555 0179",
    service: "Drain cleaning",
    reply: "Hi, my kitchen drain is blocked. Can you help today?",
    offer: "Yes. We can come today between 4:00 and 6:00 PM. Does that work?",
    confirm: "Yes, please book it.",
    slot: "Today, 4:00–6:00 PM",
    address: "9 Easton Ave, New Brunswick, NJ",
  },
  {
    customer: "Dev Patel",
    phone: "+1 732 555 0193",
    service: "Furnace repair",
    reply: "My furnace is making a loud noise. What times do you have?",
    offer: "We can come tomorrow between 1:00 and 3:00 PM. Is that good?",
    confirm: "That works. Thanks!",
    slot: "Tomorrow, 1:00–3:00 PM",
    address: "301 Ryders Ln, Milltown, NJ",
  },
  {
    customer: "Grace Okafor",
    phone: "+1 732 555 0110",
    service: "Water heater repair",
    reply: "Hi, we have no hot water. Can someone come this evening?",
    offer: "We can come today between 5:00 and 7:00 PM. Does that work?",
    confirm: "Yes, 5 PM is fine.",
    slot: "Today, 5:00–7:00 PM",
    address: "77 French St, New Brunswick, NJ",
  },
];

let state;
let scenarioIndex = 0;
let nextNumber = 1050;
let timers = [];

function minutesAgo(n) {
  return new Date(Date.now() - n * 60 * 1000).toISOString();
}

function seed() {
  return {
    business,
    demoMode: true,
    running: false,
    calls: [
      {
        id: "c-1041",
        customer: "Dana Whitfield",
        phone: "+1 732 555 0187",
        status: "Booked",
        missedAt: minutesAgo(48),
        messages: [
          { from: "business", at: minutesAgo(47), text: textBack, auto: true },
          {
            from: "customer",
            at: minutesAgo(46),
            text: "Hi, my AC is not cooling. Can someone come today?",
          },
          {
            from: "business",
            at: minutesAgo(45),
            text: "We can come today between 2:00 and 4:00 PM. Does that work?",
          },
          {
            from: "customer",
            at: minutesAgo(44),
            text: "Yes, 2 PM works. Thank you!",
          },
        ],
        booking: {
          code: "RB-1041",
          service: "AC repair",
          slot: "Today, 2:00–4:00 PM",
          address: "412 George St, New Brunswick, NJ",
        },
      },
      {
        id: "c-1042",
        customer: "Marcus Lee",
        phone: "+1 732 555 0155",
        status: "Booked",
        missedAt: minutesAgo(26),
        messages: [
          { from: "business", at: minutesAgo(25), text: textBack, auto: true },
          {
            from: "customer",
            at: minutesAgo(24),
            text: "Do you repair water heaters? Mine is old and leaks.",
          },
          {
            from: "business",
            at: minutesAgo(23),
            text: "Yes. We can come tomorrow between 10:00 AM and 12:00 PM. Is that OK?",
          },
          {
            from: "customer",
            at: minutesAgo(22),
            text: "Yes, that is good. Thanks.",
          },
        ],
        booking: {
          code: "RB-1042",
          service: "Water heater repair",
          slot: "Tomorrow, 10:00 AM–12:00 PM",
          address: "54 Somerset St, New Brunswick, NJ",
        },
      },
      {
        id: "c-1043",
        customer: "Priya Shah",
        phone: "+1 732 555 0126",
        status: "Text sent",
        missedAt: minutesAgo(9),
        messages: [
          { from: "business", at: minutesAgo(8), text: textBack, auto: true },
        ],
        booking: null,
      },
    ],
  };
}

state = seed();

function schedule(fn, ms) {
  timers.push(setTimeout(fn, ms));
}

app.get("/api/state", (req, res) => {
  res.json(state);
});

app.post("/api/calls/simulate", (req, res) => {
  if (state.running) {
    return res.status(409).json({
      error: "A call is already in progress. Wait a few seconds.",
    });
  }

  const s = scenarios[scenarioIndex % scenarios.length];
  scenarioIndex += 1;
  const n = nextNumber++;
  const code = `RB-${n}`;

  const call = {
    id: `c-${n}`,
    customer: s.customer,
    phone: s.phone,
    status: "Missed call",
    missedAt: new Date().toISOString(),
    messages: [],
    booking: null,
  };

  state.calls.unshift(call);
  state.running = true;

  // Step 1: auto text-back.
  schedule(() => {
    call.status = "Text sent";
    call.messages.push({
      from: "business",
      at: new Date().toISOString(),
      text: textBack,
      auto: true,
    });
  }, 1200);

  // Step 2: customer replies.
  schedule(() => {
    call.status = "Replied";
    call.messages.push({
      from: "customer",
      at: new Date().toISOString(),
      text: s.reply,
    });
  }, 3200);

  // Step 3: business offers a time.
  schedule(() => {
    call.status = "Offer sent";
    call.messages.push({
      from: "business",
      at: new Date().toISOString(),
      text: s.offer,
    });
  }, 5000);

  // Step 4: customer confirms.
  schedule(() => {
    call.messages.push({
      from: "customer",
      at: new Date().toISOString(),
      text: s.confirm,
    });
  }, 6900);

  // Step 5: booking is made.
  schedule(() => {
    call.status = "Booked";
    call.booking = {
      code,
      service: s.service,
      slot: s.slot,
      address: s.address,
    };
    state.running = false;
  }, 8100);

  res.status(201).json({ id: call.id });
});

app.post("/api/reset", (req, res) => {
  timers.forEach(clearTimeout);
  timers = [];
  state = seed();
  res.json({ ok: true });
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found." });
});

const dist = path.join(__dirname, "dist");
app.use(express.static(dist));
app.use((req, res) => {
  res.sendFile(path.join(dist, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Ringback demo is running at http://localhost:${PORT}`);
});
