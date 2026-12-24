// Two guided solo-form styles, each about 5 minutes, same packet fields.
export const QUICK_QUESTIONS = [
  { id: "workedDirectly", q: "Did you work directly with them?", type: "yesno" },
  { id: "reliable", q: "Were they reliable and consistent?", type: "yesno" },
  { id: "delivery", q: "Did they deliver quality work on time?", type: "yesno" },
  { id: "collaboration", q: "Were they easy to collaborate with?", type: "yesno" },
  { id: "communication", q: "Did they communicate clearly?", type: "yesno" },
  { id: "ownership", q: "Did they take ownership of problems?", type: "yesno" },
  { id: "problemSolving", q: "Strong problem-solving?", type: "yesno" },
  { id: "clientWork", q: "Good with clients / stakeholders?", type: "yesno" },
  { id: "strengths", q: "Top strengths (pick up to 3)", type: "chips", options: ["Technical skills","Delivery","Collaboration","Communication","Ownership","Problem-solving","Reliability","Client work"] },
  { id: "wouldWorkAgain", q: "Would you work with them again?", type: "choice", options: ["Yes","Yes, with reservations","Prefer to discuss by phone","No"] },
  { id: "example", q: "One specific example (optional, 1–2 sentences)", type: "short" },
  { id: "growthArea", q: "A growth area to mention honestly (optional)", type: "short" },
  { id: "bestEnvironment", q: "Where do they do their best work?", type: "choice", options: ["Fast-moving team","Structured environment","Client-facing","Deep-focus / independent","Mixed"] },
  { id: "callComfort", q: "Comfortable with a 10–15 minute employer call?", type: "yesno" },
  { id: "anythingElse", q: "Anything else the employer should know? (optional)", type: "short" },
] as const;

export const WRITTEN_QUESTIONS = [
  { id: "relationship", q: "How did you work together, and for how long?", hint: "Your role, their role, dates, team." },
  { id: "strengthsWritten", q: "What are their strongest qualities in this kind of role?", hint: "Dictation works well here — speak it like you'd say it on the call." },
  { id: "exampleWritten", q: "Tell one specific story that shows their work at its best.", hint: "Situation, what they did, result." },
  { id: "growthWritten", q: "Where are they still growing? Be honest and fair.", hint: "Employers trust balanced references more." },
  { id: "recommendation", q: "Your overall recommendation, in your own words.", hint: "This can become your written statement in the packet, with your permission." },
] as const;

export const CALL_GUIDE = [
  "Confirm how you worked together and for how long.",
  "What were their main responsibilities and strongest contributions?",
  "Can you share a specific example of their work under pressure?",
  "How did they collaborate and communicate with the team?",
  "Where were they still growing, and how did they respond to feedback?",
  "Would you work with them again? Why?",
];
