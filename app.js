const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const VERDICT = { clear: "Clear to send", check: "Check first", stop: "Do not send" };
const state = { tab: "send", client: "ananya", picked: {}, fb: { client: "ananya", profile: "p0", text: "", note: "" } };

const clientOf = (id) => CLIENTS.find((c) => c.id === id);
const unit = (f, v) => v === null ? "not recorded" : f === "height" ? v + " cm" : f === "income" ? "₹" + v + " LPA" : v;
function prefText(f, p) {
  if (p.any) return p.any.join(" or ");
  if (p.min !== undefined && p.max !== undefined) return `${p.min} to ${p.max}`;
  return unit(f, p.min) + (f === "education" ? " or higher" : " or more");
}
const clientOptions = (sel) => CLIENTS.map((c) => `<option value="${c.id}" ${c.id === sel ? "selected" : ""}>${c.name}</option>`).join("");

function issueText(c, p, i) {
  const want = prefText(i.field, c.prefs[i.field]), got = unit(i.field, p[i.field]), L = LABEL[i.field];
  if (i.kind === "dealbreaker") return `<b>${L}: ${got}.</b> Dealbreaker. Client asked for: ${want}.`;
  if (i.kind === "relaxed") return `<b>${L}: ${got}.</b> Listed as a dealbreaker (${want}), but the client accepted ${i.flex.accepted} of ${i.flex.shown} profiles with this same answer. The email will mention it.`;
  if (i.kind === "clarify") return `<b>${L}: ${got}.</b> The client said "${want}" as a dealbreaker, but nobody has asked if ${got.toLowerCase()} is okay. Ask before sending.`;
  if (i.kind === "ask") return `<b>${L}: not recorded.</b> This is a dealbreaker for the client, so ask before sending.`;
  if (i.kind === "blank") return `<b>${L}: not recorded.</b> Client prefers: ${want}.`;
  if (i.kind === "flexible") return `<b>${L}: ${got}.</b> Outside the stated ${want}, but the client accepted ${i.flex.accepted} of ${i.flex.shown} profiles outside it.`;
  return `<b>${L}: ${got}.</b> Client prefers: ${want}.`;
}

function emailText(c) {
  const picks = POOL.filter((p) => state.picked[c.id]?.[p.id]);
  const lines = picks.map((p, n) => {
    const issues = check(c, p, HISTORY[c.id]).issues, blank = (i) => i.kind === "ask" || i.kind === "blank";
    const names = (list) => list.map((i) => LABEL[i.field].toLowerCase()).join(", ");
    const off = issues.filter((i) => !blank(i)), unknown = issues.filter(blank);
    const why = state.picked[c.id][p.id].reason;
    return `${n + 1}. ${p.name}, ${p.age}, ${p.city}` + (off.length ? `\n   Different from what you asked for on: ${off.map((i) => `${LABEL[i.field].toLowerCase()} (${unit(i.field, p[i.field])})`).join(", ")}.` : "") + (unknown.length ? `\n   Not confirmed yet: ${names(unknown)}.` : "") + (why ? `\n   Why we are still suggesting: ${why}` : "");
  });
  return `Hi ${c.name.split(" ")[0]},\n\nHere ${picks.length === 1 ? "is a profile" : "are " + picks.length + " profiles"} for you this week.\n\n${lines.join("\n\n")}\n\nFor each one, please reply yes or no. If it is a no, tell us the main reason: something you had already told us, something new, or just not a spark.`;
}

function viewSend() {
  const c = clientOf(state.client), hist = HISTORY[c.id], picked = (state.picked[c.id] ||= {});
  const rank = { clear: 0, check: 1, stop: 2 };
  const list = POOL.filter((p) => p.gender === c.seeks).map((p) => ({ p, r: check(c, p, hist) }))
    .sort((a, b) => rank[a.r.verdict] - rank[b.r.verdict] || a.r.issues.length - b.r.issues.length);
  const prefs = Object.keys(c.prefs).map((f) => {
    const x = flexibility(c, f, hist), hard = c.dealbreakers.includes(f);
    return `<li><b>${LABEL[f]}</b> ${prefText(f, c.prefs[f])}${hard ? ' <span class="hard">Dealbreaker</span>' : ""}${c.unclear?.[f] ? `<span class="todo">Not asked yet: ${c.unclear[f].join(", ")}</span>` : ""}${hard ? [...new Set(hist.map((h) => h[f]))].map((v) => [v, relaxation(c, f, v, hist)]).filter(([, r]) => r.flexible).map(([v, r]) => `<span class="flex">But accepted "${v}" ${r.accepted} of ${r.shown} times</span>`).join("") : ""}${!hard && x.flexible ? `<span class="flex">Flexible: accepted ${x.accepted} of ${x.shown} outside this</span>` : ""}</li>`;
  }).join("");
  const cards = list.map(({ p, r }) => {
    const on = picked[p.id];
    const action = on ? `<span class="small">Added to email${on.reason ? ": " + esc(on.reason) : ""}</span> <button data-drop="${p.id}">Remove</button>`
      : r.verdict === "stop" ? `<input data-reason="${p.id}" aria-label="Reason for sending ${p.name} anyway" placeholder="Reason for sending anyway (the client will see this)"><button data-add="${p.id}" disabled>Override</button>`
      : `<button data-add="${p.id}">${r.verdict === "clear" ? "Add to email" : "Add anyway"}</button>`;
    return `<div class="box"><div class="top"><div><b>${p.name}</b>, ${p.age}<div class="muted small">${p.city}, ${p.education}, ${unit("income", p.income)}</div></div><span class="tag ${r.verdict}">${VERDICT[r.verdict]}</span></div>
      ${r.issues.length ? `<ul class="issues">${r.issues.map((i) => `<li>${issueText(c, p, i)}</li>`).join("")}</ul>` : '<p class="small muted" style="margin-top:8px">Meets everything on file.</p>'}<div class="row">${action}</div></div>`;
  }).join("");
  return `<div class="cols"><div><div class="box"><label for="client">Client</label><select id="client">${clientOptions(c.id)}</select>
      <p class="muted small" style="margin-top:8px">${c.about}</p><ul class="prefs">${prefs}</ul></div></div>
    <div>${Object.keys(picked).length ? `<div class="box" style="margin-bottom:12px"><h2>Email draft</h2><pre>${esc(emailText(c))}</pre></div>` : ""}${cards}</div></div>`;
}

const STATUS = {
  repeat: ["stop", "Already on file", "The profile missed this and we sent it anyway. Avoidable."],
  blank: ["check", "Missing data", "The client told us, but this profile has no value recorded."],
  shifted: ["check", "Preference may have moved", "The profile meets what is on file, so ask the client what changed."],
  new: ["clear", "New information", "Not on file yet. Ask the client whether to add it."],
};
function viewFeedback() {
  const s = state.fb, c = clientOf(s.client), pool = POOL.filter((p) => p.gender === c.seeks);
  const p = pool.find((x) => x.id === s.profile) || pool[0]; s.profile = p.id;
  let result = '<p class="muted">Type or pick a reply to see how it is read.</p>';
  if (s.text.trim()) {
    const x = explainRejection(c, p, s.text);
    result = x.reasons.map((r) => `<div class="box"><div class="top"><b>${LABEL[r.field]}</b><span class="tag ${STATUS[r.status][0]}">${STATUS[r.status][1]}</span></div><p class="small" style="margin:6px 0 0">${STATUS[r.status][2]}</p></div>`).join("")
      + x.other.map((o) => `<div class="box"><b>${o}</b><p class="small" style="margin:6px 0 0">Not something a preference check can catch.</p></div>`).join("");
    if (!result) result = '<div class="box"><b>No reason recognised</b><p class="small" style="margin:6px 0 0">The matchmaker picks one by hand.</p></div>';
    result += '<div class="row" style="margin-top:12px"><button class="primary" id="save">Confirm and save to history</button></div>';
  }
  const samples = ["He smokes, I said no to that", "Too far from where I live", "Salary is lower than I expected", "Nice, but no spark"];
  return `<div class="cols" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><div class="box">
    <div class="field"><label for="fbc">Client</label><select id="fbc">${clientOptions(c.id)}</select></div>
    <div class="field"><label for="fbp">Rejected profile</label><select id="fbp">${pool.map((x) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${x.name}, ${x.age}, ${x.city}</option>`).join("")}</select></div>
    <div class="field"><label for="fbt">Client's reply</label><textarea id="fbt" rows="3">${esc(s.text)}</textarea></div>
    <div class="row">${samples.map((t) => `<button class="small" data-sample="${t}">${t}</button>`).join("")}</div>
    <p class="small muted" style="margin:14px 0 0">This demo matches keywords. The real version would use an LLM here, with the matchmaker confirming.</p></div>
    <div><h2>How it is read</h2><div id="result" aria-live="polite">${result}</div><p class="small" role="status" style="margin-top:12px">${s.note}</p></div></div>`;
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
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === state.tab));
  $("#view").innerHTML = { send: viewSend, feedback: viewFeedback, replay: viewReplay }[state.tab]();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset, mine = (state.picked[state.client] ||= {});
  if (d.tab) { state.tab = d.tab; state.fb.note = ""; }
  else if (d.add) mine[d.add] = { reason: $(`[data-reason="${d.add}"]`)?.value.trim() || "" };
  else if (d.drop) delete mine[d.drop];
  else if (d.sample) { state.fb.text = d.sample; state.fb.note = ""; }
  else if (b.id === "save") {
    const s = state.fb, p = POOL.find((x) => x.id === s.profile);
    HISTORY[s.client].push({ ...p, accepted: false, feedback: s.text });
    s.text = ""; s.note = "Saved for this session. It now counts in the client's history and in the replay.";
  } else return;
  render();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.reason) t.nextElementSibling.disabled = !t.value.trim();
  if (t.id === "fbt") { const pos = t.selectionStart; state.fb.text = t.value; state.fb.note = ""; render(); const n = $("#fbt"); n.focus(); n.setSelectionRange(pos, pos); }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "client") state.client = t.value;
  else if (t.id === "fbc") { state.fb.client = t.value; state.fb.note = ""; }
  else if (t.id === "fbp") { state.fb.profile = t.value; state.fb.note = ""; }
  else return;
  const id = t.id; render(); $("#" + id).focus();
});
render();
