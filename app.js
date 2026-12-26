const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const VERDICT = { clear: "Clear to send", check: "Check first", stop: "Do not send" };
// sent[client][profile] = { status: "waiting" | "yes" | "no", why, said, learned, other }
const state = { tab: "send", mm: "Farah", client: "ananya", sent: {}, open: null, picks: [], view: "clear", detail: null, order: [] };
const fresh = () => Object.assign(state, { open: null, view: "clear", detail: null });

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

// What the client is looking for, with what their past answers have taught us.
function prefsList(c) {
  const hist = HISTORY[c.id];
  return Object.keys(c.prefs).map((f) => {
    const x = flexibility(c, f, hist), hard = c.dealbreakers.includes(f);
    return `<li><b>${LABEL[f]}</b><span>${prefText(f, c.prefs[f])}${hard ? ' <span class="hard">Dealbreaker</span>' : ""}${c.unclear?.[f] ? `<span class="todo">Not asked yet: ${c.unclear[f].join(", ")}</span>` : ""}${hard ? [...new Set(hist.map((h) => h[f]))].map((v) => [v, relaxation(c, f, v, hist)]).filter(([, r]) => r.flexible).map(([v, r]) => `<span class="flex">But accepted "${v}" ${r.accepted} of ${r.shown} times</span>`).join("") : ""}${!hard && x.flexible ? `<span class="flex">Flexible: accepted ${x.accepted} of ${x.shown} outside this</span>` : ""}</span></li>`;
  }).join("") + (c.custom || []).map((r) => `<li><b>${esc(r.topic)}</b><span>${r.want ? "Yes" : "No"} <span class="hard">${r.want ? "Must-have" : "Dealbreaker"}</span></span></li>`).join("")
    + `<li><b>Interests</b><span>${c.interests.join(", ")}</span></li>`;
}

// Full profile, compared line by line with what the client asked for.
function profileDialog() {
  const c = clientOf(state.client), p = profileOf(state.detail), r = check(c, p, HISTORY[c.id]), plus = shared(c, p);
  const first = c.name.split(" ")[0], s = sentTo(c)[p.id], at = state.order.indexOf(p.id), status = { waiting: "Sent, waiting", yes: "said interested", no: "said not interested" };
  const mark = (tone, text) => tone ? `<span class="tag ${tone}">${text}</span>` : `<span class="muted small">${text}</span>`;
  const rows = Object.keys(LABEL).map((f) => {
    const pref = c.prefs[f], ok = pref ? fits(f, pref, p[f]) : undefined, hard = c.dealbreakers.includes(f);
    const m = !pref ? mark("", "No preference") : ok === null ? mark("check", "Ask") : ok ? mark("clear", "Fits") : mark(hard ? "stop" : "check", "Differs");
    return `<tr><th scope="row">${LABEL[f]}</th><td>${unit(f, p[f])}</td><td class="muted small">${pref ? prefText(f, pref) + (hard ? " (dealbreaker)" : "") : ""}</td><td>${m}</td></tr>`;
  }).join("") + (c.custom || []).map((rule) => {
    const m = mentions(rule, p), said = m.value === null ? "Not mentioned" : m.value ? `Yes${m.word ? ` (mentions "${esc(m.word)}")` : ""}` : "No";
    return `<tr><th scope="row">${esc(rule.topic)}</th><td>${said}</td><td class="muted small">${rule.want ? "Must-have" : "Hard no"}</td><td>${m.value === null ? mark("check", "Ask") : m.value === rule.want ? mark("clear", "Fits") : mark("stop", "Differs")}</td></tr>`;
  }).join("");
  const action = s ? `<span class="small"><b>${first}: ${status[s.status]}</b></span>`
    : r.verdict === "stop" ? '<span class="small muted">To send this one anyway, use Override in the list.</span>'
    : `<button class="primary" data-add="${p.id}">Send to client</button>`;
  return `<div class="top"><h2 id="dtitle" tabindex="-1">${p.name}, ${p.age}</h2><span class="tag ${r.verdict}">${VERDICT[r.verdict]}</span></div>
    <p>${p.about}</p>
    <p><b>Interests:</b> ${p.interests.join(", ")}${plus.length ? ` <span class="plus" style="display:inline">· In common with ${first}: ${plus.join(", ")}</span>` : ""}</p>
    <div class="scroll"><table><thead><tr><th>Detail</th><th>${p.name.split(" ")[0]}</th><th>${first} asked for</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${r.issues.length ? `<ul class="issues">${r.issues.map((i) => `<li>${issueText(c, p, i)}</li>`).join("")}</ul>` : ""}
    <div class="row" style="justify-content:space-between;margin-top:14px"><div class="row">${action}</div>
    <div class="row">${at >= 0 ? `<button id="prev" data-go="${state.order[at - 1] || ""}" ${at === 0 ? "disabled" : ""}>Previous</button><span class="muted small">${at + 1} of ${state.order.length}</span><button id="next" data-go="${state.order[at + 1] || ""}" ${at === state.order.length - 1 ? "disabled" : ""}>Next</button>` : ""}<button data-close>Close</button></div></div>`;
}

// The client's own full profile, with their past answers for context.
function clientDialog() {
  const c = clientOf(state.client), hist = HISTORY[c.id], yes = hist.filter((h) => h.accepted).length;
  const rows = [...hist].reverse().slice(0, 12).map((h) => `<tr><td>${h.name ? h.name + ", " : ""}${h.age}, ${h.city}, ${h.education}</td><td><span class="tag ${h.accepted ? "clear" : "stop"}">${h.accepted ? "Interested" : "Not interested"}</span></td><td class="small">${esc([(h.reasons || []).map(label).join(", "), h.feedback].filter(Boolean).join(". "))}</td></tr>`).join("");
  return `<h2 id="dtitle" tabindex="-1">${c.name}</h2><p>${c.about}. Matchmaker: ${c.matchmaker}.</p>
    <p><b>Interests:</b> ${c.interests.join(", ")}</p>
    <h3>Looking for</h3><ul class="prefs">${prefsList(c)}</ul>
    <h3>Past answers</h3>${hist.length ? `<p class="muted small">Interested in ${yes} of ${hist.length} profiles so far. Latest first.</p><div class="scroll"><table><thead><tr><th>Profile</th><th>Answer</th><th>Reason given</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">No past answers yet.</p>'}
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button data-close>Close</button></div>`;
}

// One profile card on the matchmaker screen.
function card(c, { p, r, plus }, sent, first) {
  const s = sent[p.id];
  const action = s?.status === "waiting" ? `<span class="small">Sent, waiting for ${first}${s.why ? ": " + esc(s.why) : ""}</span> <button data-drop="${p.id}">Undo</button>`
    : s ? `<span class="small"><b>${first} said ${s.status === "yes" ? "interested" : "not interested"}</b>${s.status === "no" ? ": " + esc(s.said.join(", ")) : ""}</span>`
    : r.verdict === "stop" ? `<input data-reason="${p.id}" aria-label="Reason for sending ${p.name} anyway" placeholder="Reason for sending anyway (the client will see this)"><button data-add="${p.id}" disabled>Override</button>`
    : `<button ${r.verdict === "clear" ? 'class="primary"' : ""} data-add="${p.id}">${r.verdict === "clear" ? "Send to client" : "Send anyway"}</button>`;
  return `<div class="box"><div class="top"><div><button class="link" data-detail="${p.id}" aria-label="Open ${p.name}'s full profile">${p.name}</button>, ${p.age} <span class="muted small">· ${p.city} · ${p.education} · ${unit("income", p.income)}</span><div class="small">${p.about}</div></div><span class="tag ${r.verdict}">${VERDICT[r.verdict]}</span></div>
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
  // Three tabs. Each shows every profile with that result, best first.
  const TABS = { clear: "clear to send", check: "worth a look", stop: "do not send" };
  const NOTE = {
    clear: "Nothing on file is against these.",
    check: "These miss a preference or have a blank. Read the note on each one, then decide.",
    stop: "These break a dealbreaker or miss a must-have. Sending one needs a reason the client will see.",
  };
  const inTab = all.filter((x) => x.r.verdict === state.view);
  state.order = inTab.map((x) => x.p.id); // for Previous and Next in the full profile
  const list = inTab.map((x) => card(c, x, sent, first)).join("");
  const sentIds = Object.keys(sent), status = { waiting: "waiting", yes: "interested", no: "not interested" };
  const mine = CLIENTS.filter((x) => x.matchmaker === state.mm);
  return `<div class="cols"><div><div class="box">
      <div class="field"><label for="mm">Signed in as</label><select id="mm">${MATCHMAKERS.map((m) => `<option ${m === state.mm ? "selected" : ""}>${m}</option>`).join("")}</select></div>
      <label for="client">Your clients</label><select id="client">${mine.map((x) => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${x.name}</option>`).join("")}</select>
      <p class="muted small" style="margin:8px 0">${c.about}</p><button data-detail="client">Open ${first}'s full profile</button><ul class="prefs">${prefsList(c)}</ul>
      <div style="margin-top:14px"><label for="topic">Add a dealbreaker or must-have</label>
      <div class="row"><input id="topic" style="min-width:90px" placeholder="e.g. pets"><select id="want" aria-label="Type"><option value="no">Hard no</option><option value="yes">Must-have</option></select><button id="addrule">Add</button></div>
      <p class="small muted" style="margin:6px 0 0">Looks for this word in each profile's text.</p></div></div></div>
    <div><h2>Matches for ${first}</h2>
      <p class="muted">${all.length} profiles checked against ${first}'s file, best first. You know ${first}, so you decide what to send.</p>
      <div class="counts" role="tablist" aria-label="Results">${Object.keys(TABS).map((v) => `<button role="tab" class="tag ${v}" data-view="${v}" aria-selected="${v === state.view}">${count(v)} ${TABS[v]}</button>`).join("")}</div>
      ${sentIds.length ? `<div class="box row" style="margin-bottom:12px"><span><b>Sent to ${first}:</b> ${sentIds.map((id) => `${profileOf(id).name} (${status[sent[id].status]})`).join(", ")}</span><button data-tab="client">Open client view</button></div>` : ""}
      <p class="muted small" style="margin:0 0 12px">${NOTE[state.view]}</p>
      ${list || '<div class="box">No profiles here.</div>'}</div></div>`;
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

// The three numbers from the plan, by matchmaker, and one before-and-after.
function viewDashboard() {
  const r = replay(CLIENTS, HISTORY), t = r.today, total = t.accepted + t.rejected;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "none yet");
  const tile = (name, value, note) => `<div class="tile"><div class="small muted">${name}</div><div class="num">${value}</div><div class="small">${note}</div></div>`;
  const teams = MATCHMAKERS.map((m) => ({ m, x: replay(CLIENTS.filter((c) => c.matchmaker === m), HISTORY).today })).filter(({ x }) => x.accepted + x.rejected);
  const after = (name, note, x) => `<tr><th scope="row">${name}<div class="small muted" style="font-weight:400">${note}</div></th><td class="n">${pct(x.repeat, x.rejected)} <span class="muted">(${x.repeat} of ${x.rejected})</span></td><td class="n">${x.accepted} of ${t.accepted}</td></tr>`;
  return `<h2>Dashboard</h2><p class="muted">How shared profiles are doing. The numbers change when a client answers in this demo.</p>
    <div class="tiles">${tile("Profiles shared", total, "by all matchmakers")}${tile("Accepted by clients", t.accepted, `${pct(t.accepted, total)} of profiles shared`)}${tile("Rejected for a reason we already knew", pct(t.repeat, t.rejected), `${t.repeat} of ${t.rejected} rejections`)}</div>
    <h3>By matchmaker</h3>
    <div class="scroll"><table><thead><tr><th>Matchmaker</th><th>Shared</th><th>Accepted</th><th>Acceptance rate</th><th>Rejected for a known reason</th></tr></thead><tbody>
    ${teams.map(({ m, x }) => `<tr><th scope="row">${m}</th><td>${x.accepted + x.rejected}</td><td>${x.accepted}</td><td class="n">${pct(x.accepted, x.accepted + x.rejected)}</td><td>${pct(x.repeat, x.rejected)}</td></tr>`).join("")}
    </tbody></table></div>
    <p class="small muted">The other ${MATCHMAKERS.length - teams.length} matchmakers have no shares yet.</p>
    <h3>Would the tool have helped?</h3>
    <div class="scroll"><table><thead><tr><th></th><th>Rejected for a known reason</th><th>Accepted profiles still sent</th></tr></thead><tbody>
    ${after("Before", "No check", t)}${after("With the tool", "Dealbreakers held back, warnings left to the matchmaker", r.stops)}
    </tbody></table></div>
    <p class="small">Blocking every mismatch would remove all of these rejections, but it would also lose ${t.accepted - r.strict.accepted} of the ${t.accepted} profiles clients accepted. That is why warnings do not block.</p>
    <p class="small muted">The data is made up, so these numbers show how the dashboard works, not that the tool works. The first real step is running it on the last 30 days of actual shares.</p>`;
}

function render() {
  document.querySelectorAll("nav [data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === state.tab));
  $("#view").innerHTML = { send: viewSend, client: viewClient, dash: viewDashboard }[state.tab]();
  const dlg = $("#detail");
  if (state.detail) { dlg.innerHTML = state.detail === "client" ? clientDialog() : profileDialog(); if (!dlg.open) { dlg.showModal(); $("#dtitle").focus(); dlg.scrollTop = 0; } } // start at the top, not at the Close button
  else if (dlg.open) dlg.close();
}
$("#detail").addEventListener("close", () => { state.detail = null; }); // Esc closes it too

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
  if (d.tab) { state.tab = d.tab; state.open = null; state.detail = null; }
  else if (d.view) state.view = d.view;
  else if (d.detail) { state.detail = d.detail; state.opener = d.detail; }
  else if (d.go) state.detail = d.go;
  else if ("close" in d) state.detail = null;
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
  // Keep keyboard focus where the person was.
  if (d.view) $(`[data-view="${d.view}"]`).focus();
  else if (d.go) ($("#" + b.id + ":not(:disabled)") || $("#detail [data-close]")).focus();
  else if ("close" in d) $(`[data-detail="${state.opener}"]`)?.focus();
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
