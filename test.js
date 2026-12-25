// Run: node test.js
const assert = require("assert");
const { CLIENTS, POOL, HISTORY } = require("./data.js");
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

const why = (id, n, t) => E.explainRejection(c(id), p(n), t).reasons.map((r) => r.field + ":" + r.status).join();
assert.equal(why("ananya", "Nikhil", "He smokes"), "smoking:repeat");
assert.equal(why("ananya", "Arjun", "Too far from me"), "city:shifted");
assert.equal(why("ananya", "Arjun", "His salary is low"), "income:new");
assert.equal(E.readFeedback("I will manage").fields.length, 0, "'manage' must not match 'age'");

const r = E.replay(CLIENTS, HISTORY);
const total = Object.values(HISTORY).flat().length;
assert.equal(r.today.accepted + r.today.rejected, total, "today = everything that was sent");
assert.ok(r.stops.repeat < r.today.repeat);
assert.ok(r.strict.accepted <= r.warnings.accepted, "a strict filter never keeps more accepted profiles");
console.log("All checks passed.\nReplay on mock history:", JSON.stringify(r));
