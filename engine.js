// The rules. No AI here: a dealbreaker check should give the same answer every time.
if (typeof require !== "undefined" && typeof EDU === "undefined") globalThis.EDU = require("./data.js").EDU;

const LABEL = { age: "Age", height: "Height", city: "City", education: "Education", income: "Income",
                diet: "Diet", marital: "Marital status", smoking: "Smoking", children: "Children" };

// true = fits, false = does not fit, null = we don't know
function fits(field, pref, value) {
  if (value === null || value === undefined) return null;
  if (pref.any) return pref.any.includes(value);
  if (field === "education") return EDU.indexOf(value) >= EDU.indexOf(pref.min);
  return (pref.min === undefined || value >= pref.min) && (pref.max === undefined || value <= pref.max);
}

// A stated preference counts as flexible once the client has accepted at least
// 2 profiles outside it, and at least half of all the ones they were shown outside it.
function flexibility(client, field, history) {
  const outside = history.filter((h) => fits(field, client.prefs[field], h[field]) === false);
  const accepted = outside.filter((h) => h.accepted).length;
  return { shown: outside.length, accepted, flexible: accepted >= 2 && accepted / outside.length >= 0.5 };
}

// A dealbreaker can relax too, but only for the exact answer the client has said yes to.
// Accepting people who smoke occasionally says nothing about people who smoke daily.
function relaxation(client, field, value, history) {
  return flexibility(client, field, history.filter((h) => h[field] === value));
}

// Things in common. A plus only orders the profiles that passed; it never rescues a stopped one.
function shared(client, profile) {
  return (client.interests || []).filter((i) => (profile.interests || []).includes(i));
}

// Custom dealbreakers and must-haves: anything outside the nine fields, such as "no pets".
// true or false = the profile says so, null = it says nothing.
// A confirmed answer wins. Otherwise look for the words in the About text (stand-in for an LLM).
function mentions(rule, profile) {
  if (profile.confirmed && rule.topic in profile.confirmed) return { value: profile.confirmed[rule.topic] };
  const safe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const word = rule.words.find((w) => new RegExp("\\b" + safe(w) + "\\b", "i").test(profile.about || ""));
  return { value: word ? true : null, word };
}

// Verdicts: "stop"  = breaks a dealbreaker the client has not relaxed
//           "check" = misses a preference, a dealbreaker field is blank,
//                     or nobody has asked the client if this answer is okay
//           "clear" = nothing on file argues against it
function check(client, profile, history) {
  const issues = [];
  for (const field in client.prefs) {
    const ok = fits(field, client.prefs[field], profile[field]);
    if (ok === true) continue;
    const hard = client.dealbreakers.includes(field);
    if (ok === null) { issues.push({ field, kind: hard ? "ask" : "blank" }); continue; }
    if (hard) {
      const flex = relaxation(client, field, profile[field], history);
      // "No smokers" is vague until someone asks whether occasionally is okay. Until then, ask; don't guess.
      const notAsked = (client.unclear?.[field] || []).includes(profile[field]);
      issues.push({ field, kind: flex.flexible ? "relaxed" : notAsked ? "clarify" : "dealbreaker", flex });
      continue;
    }
    const flex = flexibility(client, field, history);
    issues.push({ field, kind: flex.flexible ? "flexible" : "miss", flex });
  }
  for (const rule of client.custom || []) {
    const m = mentions(rule, profile);
    if (m.value === null) issues.push({ topic: rule.topic, kind: "ask", rule }); // silence is not a no
    else if (m.value !== rule.want) issues.push({ topic: rule.topic, kind: "dealbreaker", rule, word: m.word });
  }
  const has = (k) => issues.some((i) => i.kind === k);
  return { verdict: has("dealbreaker") ? "stop" : ["ask", "clarify", "miss"].some(has) ? "check" : "clear", issues };
}

// Stand-in for the LLM step: keywords -> reason. Good enough to show the flow, not for real emails.
const REASONS = {
  age: /\b(older|younger|age|too old|too young)\b/i,
  height: /\b(tall|taller|short|shorter|height)\b/i,
  city: /\b(far|distance|relocate|relocation|city|location)\b/i,
  education: /\b(degree|postgraduate|education|educated|qualification)\b/i,
  income: /\b(salary|income|earns?|earning|package)\b/i,
  diet: /\b(vegetarian|non-?veg|veg|meat|diet)\b/i,
  marital: /\b(divorced|divorce|separated|married before)\b/i,
  smoking: /\b(smokes?|smoker|smoking|cigarettes?)\b/i,
  children: /\b(kids?|children|child)\b/i,
};
const OTHER = {
  "Chemistry": /\b(spark|vibe|click|connect|traditional|interests?)\b/i,
  "Looks": /\b(looks?|photos?|pictures?|my type|attractive)\b/i,
  "Family": /\b(family|families|parents)\b/i,
  "Timing": /\b(busy|hectic|pause|travelling|traveling|break)\b/i,
  "Career": /\b(careers?|job|profession)\b/i,
};
function readFeedback(text) {
  return { fields: Object.keys(REASONS).filter((f) => REASONS[f].test(text)),
           other: Object.keys(OTHER).filter((k) => OTHER[k].test(text)) };
}

// Was this rejection avoidable? Only if the reason was on file AND the profile really missed it.
function classify(client, profile, keys) {
  return keys.map((field) => {
    const rule = (client.custom || []).find((r) => r.topic === field);
    if (rule) {
      const v = mentions(rule, profile).value;
      return { field, status: v === null ? "blank" : v !== rule.want ? "repeat" : "shifted" };
    }
    if (!client.prefs[field]) return { field, status: "new" };
    const ok = fits(field, client.prefs[field], profile[field]);
    return { field, status: ok === false ? "repeat" : ok === null ? "blank" : "shifted" };
  });
}

// Old replies are free text, so the reasons are read from the words.
function explainRejection(client, profile, text) {
  const { fields, other } = readFeedback(text);
  const reasons = classify(client, profile, fields);
  return { reasons, other, repeat: reasons.some((r) => r.status === "repeat") };
}

// Replay past shares in order. Each one is judged only on what was known before it.
// For each rule, count what would still have been sent.
function replay(clients, historyById) {
  const rules = {
    today: () => true,
    stops: (r) => r.verdict !== "stop",
    warnings: (r) => r.verdict === "clear",
    strict: (r) => !r.issues.some((i) => ["dealbreaker", "clarify", "relaxed", "miss", "flexible"].includes(i.kind)),
  };
  const out = {};
  for (const k in rules) out[k] = { accepted: 0, rejected: 0, repeat: 0 };
  for (const c of clients) {
    const past = [];
    for (const h of historyById[c.id]) {
      const result = check({ ...c, custom: [] }, h, past); // past shares have no About text to search
      const reasons = h.reasons ? classify(c, h, h.reasons) : explainRejection(c, h, h.feedback).reasons;
      const repeat = !h.accepted && reasons.some((r) => r.status === "repeat");
      for (const k in rules) {
        if (!rules[k](result)) continue;
        out[k][h.accepted ? "accepted" : "rejected"]++;
        if (repeat) out[k].repeat++;
      }
      past.push(h);
    }
  }
  return out;
}

if (typeof module !== "undefined") module.exports = { LABEL, fits, flexibility, relaxation, shared, mentions, check, classify, readFeedback, explainRejection, replay };
