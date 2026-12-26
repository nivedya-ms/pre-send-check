const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const VERDICT = { clear: "Clear to send", check: "Check first", stop: "Do not send" };
// sent[client][profile] = { status: "waiting" | "yes" | "no", why, said, learned, other }
const state = { tab: "send", mm: "Farah", client: "ananya", sent: {}, open: null, picks: [], limit: 10, hidden: false, hiddenLimit: 10 };
const fresh = () => Object.assign(state, { open: null, limit: 10, hidden: false, hiddenLimit: 10 });

const clientOf = (id) => CLIENTS.find((c) => c.id === id);
const profileOf = (id) => POOL.find((p) => p.id === id);
const sentTo = (c) => (state.sent[c.id] ||= {});
const label = (key) => LABEL[key] || key;
const unit = (f, v) => v === null ? "not recorded" : f === "height" ? v + " cm" : f === "income" ? "₹" + v + " LPA" : v;
function prefText(f, p) {
  if (p.any) return p.any.join(" or ");
  if (p.min !== undefined && p.max !== undefined) return `${p.min} to ${p.max}`;
  return unit(f, p.min) + (f === "education" ? " or higher" : " or more");
}

function issueText(c, p, i) {
  if (i.topic) {
    const T = esc(i.topic), type = i.rule.want ? "must-have" : "dealbreaker";
    if (i.kind === "ask") return `<b>${T}: not mentioned.</b> This is a ${type} for the client, so ask before sending.`;
    return i.rule.want ? `<b>${T}: no.</b> Must-have for the client.` : `<b>${T}: ${i.word ? `mentions "${esc(i.word)}"` : "yes"}.</b> Dealbreaker for the client.`;
  }
  const want = prefText(i.field, c.prefs[i.field]), got = unit(i.field, p[i.field]), L = LABEL[i.field];
  if (i.kind === "dealbreaker") return `<b>${L}: ${got}.</b> Dealbreaker. Client asked for: ${want}.`;
  if (i.kind === "relaxed") return `<b>${L}: ${got}.</b> Listed as a dealbreaker (${want}), but the client accepted ${i.flex.accepted} of ${i.flex.shown} profiles with this same answer. The client will be told.`;
  if (i.kind === "clarify") return `<b>${L}: ${got}.</b> The client said "${want}" as a dealbreaker, but nobody has asked if ${got.toLowerCase()} is okay. Ask before sending.`;
  if (i.kind === "ask") return `<b>${L}: not recorded.</b> This is a dealbreaker for the client, so ask before sending.`;
  if (i.kind === "blank") return `<b>${L}: not recorded.</b> Client prefers: ${want}.`;
  if (i.kind === "flexible") return `<b>${L}: ${got}.</b> Outside the stated ${want}, but the client accepted ${i.flex.accepted} of ${i.flex.shown} profiles outside it.`;
  return `<b>${L}: ${got}.</b> Client prefers: ${want}.`;
}

// What the client is told when a profile differs from what they asked for.
function differences(c, p) {
  return check(c, p, HISTORY[c.id]).issues.filter((i) => i.kind !== "ask" && i.kind !== "blank")
    .map((i) => i.topic ? i.topic.toLowerCase() : `${LABEL[i.field].toLowerCase()} (${unit(i.field, p[i.field])})`);
}

// One profile card on the matchmaker screen.
function card(c, { p, r, plus }, sent, first) {
  const s = sent[p.id];
  const action = s?.status === "waiting" ? `<span class="small">Sent, waiting for ${first}${s.why ? ": " + esc(s.why) : ""}</span> <button data-drop="${p.id}">Undo</button>`
    : s ? `<span class="small"><b>${first} said ${s.status === "yes" ? "interested" : "not interested"}</b>${s.status === "no" ? ": " + esc(s.said.join(", ")) : ""}</span>`
    : r.verdict === "stop" ? `<input data-reason="${p.id}" aria-label="Reason for sending ${p.name} anyway" placeholder="Reason for sending anyway (the client will see this)"><button data-add="${p.id}" disabled>Override</button>`
    : `<button ${r.verdict === "clear" ? 'class="primary"' : ""} data-add="${p.id}">${r.verdict === "clear" ? "Send to client" : "Send anyway"}</button>`;
  return `<div class="box"><div class="top"><div><b>${p.name}</b>, ${p.age} <span class="muted small">· ${p.city} · ${p.education} · ${unit("income", p.income)}</span><div class="small">${p.about}</div></div><span class="tag ${r.verdict}">${VERDICT[r.verdict]}</span></div>
    ${plus.length ? `<div class="plus">In common: ${plus.join(", ")}</div>` : ""}
    ${r.issues.length ? `<ul class="issues">${r.issues.map((i) => `<li>${issueText(c, p, i)}</li>`).join("")}</ul>` : ""}<div class="row" style="margin-top:10px">${action}</div></div>`;
}

function viewSend() {
  const c = clientOf(state.client), hist = HISTORY[c.id], sent = sentTo(c), first = c.name.split(" ")[0];
  const rank = { clear: 0, check: 1, stop: 2 };
  // The tool does the first half: check everyone, best first. Fewest issues, then most in common.
  const all = POOL.filter((p) => p.gender === c.seeks).map((p) => ({ p, r: check(c, p, hist), plus: shared(c, p) }))
    .sort((a, b) => rank[a.r.verdict] - rank[b.r.verdict] || a.r.issues.length - b.r.issues.length || b.plus.length - a.plus.length);
  const count = (v) => all.filter((x) => x.r.verdict === v).length;
  const matches = all.filter((x) => x.r.verdict !== "stop"), stopped = all.filter((x) => x.r.verdict === "stop");
  const prefs = Object.keys(c.prefs).map((f) => {
    const x = flexibility(c, f, hist), hard = c.dealbreakers.includes(f);
    return `<li><b>${LABEL[f]}</b><span>${prefText(f, c.prefs[f])}${hard ? ' <span class="hard">Dealbreaker</span>' : ""}${c.unclear?.[f] ? `<span class="todo">Not asked yet: ${c.unclear[f].join(", ")}</span>` : ""}${hard ? [...new Set(hist.map((h) => h[f]))].map((v) => [v, relaxation(c, f, v, hist)]).filter(([, r]) => r.flexible).map(([v, r]) => `<span class="flex">But accepted "${v}" ${r.accepted} of ${r.shown} times</span>`).join("") : ""}${!hard && x.flexible ? `<span class="flex">Flexible: accepted ${x.accepted} of ${x.shown} outside this</span>` : ""}</span></li>`;
  }).join("") + (c.custom || []).map((r) => `<li><b>${esc(r.topic)}</b><span>${r.want ? "Yes" : "No"} <span class="hard">${r.want ? "Must-have" : "Dealbreaker"}</span></span></li>`).join("")
    + `<li><b>Interests</b><span>${c.interests.join(", ")}</span></li>`;
  const heading = (v, text) => `<h3>${text} (${count(v)})</h3>`;
  const shown = matches.slice(0, state.limit);
  const list = shown.map((x, n) => (n === 0 || shown[n - 1].r.verdict !== x.r.verdict ? heading(x.r.verdict, x.r.verdict === "clear" ? "Clear to send" : "Worth a look, check first") : "") + card(c, x, sent, first)).join("");
  const more = (key, left) => left > 0 ? `<div class="row" style="margin:12px 0"><button data-more="${key}">Show 10 more</button><span class="muted small">${left} more</span></div>` : "";
  const sentIds = Object.keys(sent), status = { waiting: "waiting", yes: "interested", no: "not interested" };
  const mine = CLIENTS.filter((x) => x.matchmaker === state.mm);
  return `<div class="cols"><div><div class="box">
      <div class="field"><label for="mm">Signed in as</label><select id="mm">${MATCHMAKERS.map((m) => `<option ${m === state.mm ? "selected" : ""}>${m}</option>`).join("")}</select></div>
      <label for="client">Your clients</label><select id="client">${mine.map((x) => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${x.name}</option>`).join("")}</select>
      <p class="muted small" style="margin-top:8px">${c.about}</p><ul class="prefs">${prefs}</ul>
      <div style="margin-top:14px"><label for="topic">Add a dealbreaker or must-have</label>
      <div class="row"><input id="topic" style="min-width:90px" placeholder="e.g. pets"><select id="want" aria-label="Type"><option value="no">Hard no</option><option value="yes">Must-have</option></select><button id="addrule">Add</button></div>
      <p class="small muted" style="margin:6px 0 0">Looks for this word in each profile's text.</p></div></div></div>
    <div><h2>Matches for ${first}</h2>
      <p class="muted">${all.length} profiles checked against ${first}'s file, best first. You know ${first}, so you decide what to send.</p>
      <p class="counts"><span class="tag clear">${count("clear")} clear to send</span> <span class="tag check">${count("check")} worth a look</span> <span class="tag stop">${stopped.length} not shown</span></p>
      ${sentIds.length ? `<div class="box row" style="margin-bottom:12px"><span><b>Sent to ${first}:</b> ${sentIds.map((id) => `${profileOf(id).name} (${status[sent[id].status]})`).join(", ")}</span><button data-tab="client">Open client view</button></div>` : ""}
      ${list}${more("limit", matches.length - shown.length)}
      <div class="box row" style="margin-top:16px"><span><b>${stopped.length} not shown.</b> They break a dealbreaker or miss a must-have.</span><button data-hidden aria-expanded="${state.hidden}">${state.hidden ? "Hide them" : "Show them"}</button></div>
      ${state.hidden ? `<div style="margin-top:12px">${stopped.slice(0, state.hiddenLimit).map((x) => card(c, x, sent, first)).join("")}${more("hiddenLimit", stopped.length - state.hiddenLimit)}</div>` : ""}</div></div>`;
}

const STATUS = {
  repeat: ["stop", "Already on file", "The profile missed this and we sent it anyway. Avoidable."],
  blank: ["check", "Missing data", "The client had told us, but the profile says nothing about it."],
  shifted: ["check", "Preference may have moved", "The profile meets what is on file, so ask the client what changed."],
  new: ["clear", "New information", "Not on file yet. Ask the client whether to add it."],
};
function viewClient() {
  const c = clientOf(state.client), sent = sentTo(c), first = c.name.split(" ")[0];
  // Their own preferences first. The easy answer goes last so it does not hide a real reason.
  const options = [...Object.keys(c.prefs), ...(c.custom || []).map((r) => r.topic), "Something else", "I just didn't like it"];
  const cards = Object.keys(sent).map((id) => {
    const p = profileOf(id), s = sent[id], plus = shared(c, p), diff = differences(c, p);
    let foot;
    if (s.status === "yes") foot = "<p style=\"margin:10px 0 0\"><b>You said you are interested.</b> Your matchmaker will be in touch.</p>";
    else if (s.status === "no") foot = `<p style="margin:10px 0 8px"><b>You said not interested:</b> ${esc(s.said.join(", "))}.</p><div class="learn"><b class="small">What the matchmaker's tool records</b>`
      + s.learned.map((r) => `<div class="top"><span>${esc(label(r.field))}</span><span class="tag ${STATUS[r.status][0]}">${STATUS[r.status][1]}</span></div><p class="small muted" style="margin:0">${STATUS[r.status][2]}</p>`).join("")
      + s.other.map((o) => `<div class="top"><span>${o}</span></div><p class="small muted" style="margin:0">Not something a preference check can catch.</p>`).join("") + "</div>";
    else if (state.open === id) foot = `<fieldset><legend>What put you off? Pick at least one.</legend>
      <p class="small muted" style="margin:0 0 10px">Your reason helps us send you better profiles.</p>
      <div class="row">${options.map((o) => `<button class="chip" data-pick="${esc(o)}" aria-pressed="false">${esc(label(o))}</button>`).join("")}</div>
      <div class="row" style="margin-top:12px"><input id="note" aria-label="Anything to add (optional)" placeholder="Anything to add (optional)"><button class="primary" id="answer" disabled>Send answer</button><button data-cancel>Back</button></div></fieldset>`;
    else foot = `<div class="row" style="margin-top:10px"><button class="primary" data-yes="${id}">Interested</button><button data-no="${id}">Not interested</button></div>`;
    return `<div class="box"><b>${p.name}</b>, ${p.age} <span class="muted small">· ${p.city} · ${p.education}</span><div class="small">${p.about}</div>
      ${plus.length ? `<div class="plus">In common with you: ${plus.join(", ")}</div>` : ""}
      ${diff.length ? `<p class="small" style="margin:8px 0 0">Different from what you asked for: ${esc(diff.join(", "))}.${s.why ? " Why we still suggest them: " + esc(s.why) : ""}</p>` : ""}${foot}</div>`;
  }).join("");
  return `<div class="cols"><div><div class="box"><label for="client">Viewing as</label><select id="client">${CLIENTS.map((x) => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${x.name}</option>`).join("")}</select>
      <p class="muted small" style="margin:8px 0 0">This is what the client sees after logging in.</p></div></div>
    <div><h2>Profiles for you, ${first}</h2><p class="muted">Chosen by your matchmaker. Tell us what you think of each one.</p>${cards || `<div class="box"><p style="margin:0">Nothing has been sent to ${first} yet.</p><div class="row" style="margin-top:10px"><button data-tab="send">Go to the matchmaker screen</button></div></div>`}</div></div>`;
}

function viewReplay() {
  const r = replay(CLIENTS, HISTORY), t = r.today, pct = (x) => Math.round(x.repeat / x.rejected * 100) + "%";
  const tr = (name, note, x) => `<tr><td><b>${name}</b><div class="small muted">${note}</div></td><td class="n">${pct(x)} <span class="muted">(${x.repeat} of ${x.rejected})</span></td><td class="n">${x.accepted} of ${t.accepted}</td></tr>`;
  return `<h2>What would the check have done to past shares?</h2>
    <p>${t.accepted + t.rejected} mock shares: ${t.accepted} accepted, ${t.rejected} rejected. Each share is judged only on what was known before it.</p>
    <div class="scroll"><table><thead><tr><th>Rule</th><th>Rejections for a reason already on file</th><th>Accepted profiles still sent</th></tr></thead><tbody>
    ${tr("Today", "No check", t)}
    ${tr("This tool, stops only", "Dealbreakers are held back, every warning is ignored", r.stops)}
    ${tr("This tool, every warning obeyed", "Dealbreakers and warnings are all held back", r.warnings)}
    ${tr("Strict filter", "Anything outside any stated preference is held back", r.strict)}
    </tbody></table></div>
    <p>Holding back more profiles lowers repeat rejections but also loses people the client said yes to. That is why only dealbreakers stop a send, and warnings are left to the matchmaker. Real results should fall between the two middle rows.</p>
    <p class="muted">This data was made up for the demo, so the table shows how the test works, not proof that the tool works. The first real step is running it on the last 30 days of actual shares.</p>`;
}

function render() {
  document.querySelectorAll("nav [data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === state.tab));
  $("#view").innerHTML = { send: viewSend, client: viewClient, replay: viewReplay }[state.tab]();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset, c = clientOf(state.client), sent = sentTo(c);
  if (d.pick) { // toggle a reason without redrawing, so keyboard focus stays put
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", on);
    state.picks = on ? [...state.picks, d.pick] : state.picks.filter((x) => x !== d.pick);
    $("#answer").disabled = !state.picks.length;
    return;
  }
  if (d.tab) { state.tab = d.tab; state.open = null; }
  else if (d.more) state[d.more] += 10;
  else if ("hidden" in d) state.hidden = !state.hidden;
  else if (d.add) sent[d.add] = { status: "waiting", why: $(`[data-reason="${d.add}"]`)?.value.trim() || "" };
  else if (d.drop) delete sent[d.drop];
  else if (d.yes) { sent[d.yes].status = "yes"; HISTORY[c.id].push({ ...profileOf(d.yes), accepted: true, feedback: "" }); }
  else if (d.no) { state.open = d.no; state.picks = []; }
  else if ("cancel" in d) state.open = null;
  else if (b.id === "answer") {
    const p = profileOf(state.open), known = (k) => k in c.prefs || (c.custom || []).some((r) => r.topic === k);
    const keys = state.picks.filter(known), note = $("#note").value.trim();
    Object.assign(sent[p.id], { status: "no", said: state.picks.map(label), learned: classify(c, p, keys), other: state.picks.filter((k) => !known(k)) });
    HISTORY[c.id].push({ ...p, accepted: false, feedback: note, reasons: keys });
    state.open = null;
  } else if (b.id === "addrule") {
    const word = $("#topic").value.trim().toLowerCase(); if (!word) return;
    (c.custom ||= []).push({ topic: word[0].toUpperCase() + word.slice(1), want: $("#want").value === "yes", words: [word] });
  } else return;
  render();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.reason) t.nextElementSibling.disabled = !t.value.trim();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "mm") { state.mm = t.value; state.client = CLIENTS.find((c) => c.matchmaker === t.value).id; }
  else if (t.id === "client") { state.client = t.value; state.mm = clientOf(t.value).matchmaker; }
  else return;
  fresh(); render(); $("#" + t.id).focus();
});
render();
