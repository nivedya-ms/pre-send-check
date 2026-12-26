// Run: node test.js
const assert = require("assert");
const { CLIENTS, POOL, HISTORY, MATCHMAKERS } = require("./data.js");
const E = require("./engine.js");
const c = (id) => CLIENTS.find((x) => x.id === id), p = (n) => POOL.find((x) => x.name.startsWith(n));
const v = (id, n) => E.check(c(id), p(n), HISTORY[id]).verdict;

assert.equal(v("ananya", "Arjun"), "clear");
assert.equal(v("ananya", "Dev"), "clear", "city is flexible for Ananya");
assert.equal(E.check(c("ananya"), p("Dev"), []).verdict, "check", "with no history the same profile is only a warning");
assert.equal(v("ananya", "Nikhil"), "clear", "she accepted 2 of 3 occasional smokers");
assert.equal(v("ananya", "Aditya"), "stop", "yes to occasional smokers does not cover daily smokers");
assert.equal(v("meera", "Nikhil"), "stop", "another client's yes changes nothing for Meera");
assert.equal(v("ananya", "Karan"), "check", "blank dealbreaker field must not pass as clear");
assert.equal(v("kabir", "Zoya"), "stop");

// A dealbreaker relaxes only after 2 yeses to the same answer, and at least half of those shown.
const yes = { ...p("Nikhil"), accepted: true }, no = { ...yes, accepted: false };
const after = (...past) => E.check(c("ananya"), p("Nikhil"), past).verdict;
assert.equal(after(), "stop", "no history");
assert.equal(after(yes), "stop", "one yes could be a one-off");
assert.equal(after(yes, yes), "clear");
assert.equal(after(yes, yes, no, no, no), "stop", "2 of 5 is less than half");

// "No smokers" with nobody having asked about occasional smoking: ask, but still stop daily smokers.
assert.equal(v("kabir", "Maya"), "check");
assert.equal(E.check(c("kabir"), { ...p("Maya"), smoking: "Daily" }, []).verdict, "stop");
assert.equal(E.check({ ...c("kabir"), unclear: {} }, p("Maya"), []).verdict, "stop", "asked, and the answer was never");
const okay = { ...c("kabir"), unclear: {}, prefs: { ...c("kabir").prefs, smoking: { any: ["Never", "Occasionally"] } } };
assert.equal(E.check(okay, p("Maya"), []).verdict, "clear", "asked, and occasionally is okay");
assert.equal(E.check(okay, { ...p("Maya"), smoking: "Daily" }, []).verdict, "stop");

// A plus orders profiles; it never rescues a stopped one.
assert.ok(E.shared(c("ananya"), p("Arjun")).length > E.shared(c("ananya"), p("Dev")).length, "Arjun shares travel, Dev shares nothing");
assert.equal(E.shared(c("meera"), p("Vikram")).length, 2);
assert.equal(v("meera", "Vikram"), "stop", "two shared interests, but his profile mentions dogs");

// Custom dealbreakers and must-haves work for any topic.
assert.equal(v("meera", "Imran"), "clear", "confirmed: no pets");
const rahul = E.check(c("meera"), p("Rahul"), HISTORY.meera);
assert.ok(rahul.verdict === "check" && rahul.issues.some((i) => i.topic === "Pets" && i.kind === "ask"), "says nothing about pets: ask");
const guitar = { ...c("ananya"), custom: [{ topic: "Guitar", want: true, words: ["guitar"] }] };
const topics = (n, extra) => E.check(guitar, { ...p(n), ...extra }, []).issues.filter((i) => i.topic).map((i) => i.kind).join();
assert.equal(topics("Karan"), "", "must-have found in the About text");
assert.equal(topics("Arjun"), "ask", "must-have not mentioned");
assert.equal(topics("Arjun", { confirmed: { Guitar: false } }), "dealbreaker", "must-have confirmed missing");
assert.equal(E.mentions({ topic: "X", want: false, words: ["c++ (dev)"] }, { about: "likes c++ (dev) work" }).value, null, "odd words must not crash");

// Reasons the client clicks, no text to read.
const clicked = (id, n, keys) => E.classify(c(id), p(n), keys).map((r) => r.field + ":" + r.status).join();
assert.equal(clicked("meera", "Vikram", ["Pets", "income"]), "Pets:repeat,income:repeat");
assert.equal(clicked("meera", "Rahul", ["Pets"]), "Pets:blank");
assert.equal(clicked("ananya", "Arjun", ["city"]), "city:shifted");

const why = (id, n, t) => E.explainRejection(c(id), p(n), t).reasons.map((r) => r.field + ":" + r.status).join();
assert.equal(why("ananya", "Nikhil", "He smokes"), "smoking:repeat");
assert.equal(why("ananya", "Arjun", "Too far from me"), "city:shifted");
assert.equal(why("ananya", "Arjun", "His salary is low"), "income:new");
assert.equal(E.readFeedback("I will manage").fields.length, 0, "'manage' must not match 'age'");

// Scale: 1,000 profiles, 10 matchmakers, and every client gets a usable list.
assert.equal(POOL.length, 1000);
assert.equal(new Set(POOL.map((x) => x.id)).size, 1000, "ids are unique");
assert.equal(new Set(POOL.map((x) => x.name)).size, 1000, "names are unique");
assert.equal(MATCHMAKERS.length, 10);
for (const m of MATCHMAKERS) assert.ok(CLIENTS.some((x) => x.matchmaker === m), m + " has a client");
for (const cl of CLIENTS) {
  const verdicts = POOL.filter((x) => x.gender === cl.seeks).map((x) => E.check(cl, x, HISTORY[cl.id]).verdict);
  assert.ok(verdicts.includes("clear") && verdicts.includes("stop"), cl.name + " has matches and stopped profiles");
}

const r = E.replay(CLIENTS, HISTORY);
const total = Object.values(HISTORY).flat().length;
assert.equal(r.today.accepted + r.today.rejected, total, "today = everything that was sent");
assert.ok(r.stops.repeat < r.today.repeat);
assert.ok(r.strict.accepted <= r.warnings.accepted, "a strict filter never keeps more accepted profiles");
assert.deepEqual(r, E.replay(CLIENTS.map((x) => ({ ...x, custom: [] })), HISTORY), "custom rules do not change the replay");
const withClick = { ...HISTORY, meera: [...HISTORY.meera, { ...p("Vikram"), accepted: false, feedback: "", reasons: ["income"] }] };
assert.equal(E.replay(CLIENTS, withClick).today.repeat, r.today.repeat + 1, "a clicked reason counts in the replay");
// Dashboard: the per-matchmaker numbers add up to the totals.
const per = MATCHMAKERS.map((m) => E.replay(CLIENTS.filter((x) => x.matchmaker === m), HISTORY).today);
for (const k of ["accepted", "rejected", "repeat"]) assert.equal(per.reduce((n, x) => n + x[k], 0), r.today[k], k + " adds up across matchmakers");
console.log("All checks passed.\nReplay on mock history:", JSON.stringify(r));
