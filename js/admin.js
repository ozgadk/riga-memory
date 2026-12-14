import { firebaseConfig, SDK, CONFIGURED } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

if (!CONFIGURED) {
  $("msg").textContent = "Firebase is not configured yet. Edit js/firebase-config.js.";
  throw new Error("not configured");
}

const { initializeApp } = await import(`${SDK}/firebase-app.js`);
const A = await import(`${SDK}/firebase-auth.js`);
const F = await import(`${SDK}/firebase-firestore.js`);
const app = initializeApp(firebaseConfig);
const auth = A.getAuth(app);
const db = F.getFirestore(app);

$("login").onclick = async () => {
  try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); }
  catch (e) { await A.signInWithRedirect(auth, new A.GoogleAuthProvider()); }
};
$("logout").onclick = () => A.signOut(auth);

let unsubs = [];
A.onAuthStateChanged(auth, async (u) => {
  unsubs.forEach((f) => f()); unsubs = [];
  $("panel").hidden = true; $("msg").textContent = "";
  $("login").hidden = !!(u && !u.isAnonymous); $("logout").hidden = !(u && !u.isAnonymous);
  if (!u || u.isAnonymous) { $("who").textContent = ""; return; }
  $("who").textContent = `${u.email}  ·  UID: ${u.uid}`;
  const a = await F.getDoc(F.doc(db, "admins", u.uid)).catch(() => null);
  if (!a || !a.exists()) {
    $("msg").textContent = "This account is not an admin yet. Create the document admins/" + u.uid + " in the Firestore console.";
    return;
  }
  $("panel").hidden = false;
  start();
});

async function photoOf(id) {
  const s = await F.getDoc(F.doc(db, "photos", id)).catch(() => null);
  return s && s.exists() ? s.data().data : "";
}

function card(m, actions) {
  const d = document.createElement("div");
  d.className = "adm";
  d.innerHTML = `<strong>${esc(m.place)}</strong> <span class="note">${m.year ? esc(m.year) + " · " : ""}${esc(m.lang)} · reports: ${m.reportCount || 0} · ${esc(m.nick || "anonymous")}</span>
    <p>${esc(m.story)}</p><p class="note">Alt: ${esc(m.alt)}</p><p class="note">Location: ${Number(m.lat).toFixed(5)}, ${Number(m.lng).toFixed(5)} · <a href="https://www.openstreetmap.org/?mlat=${Number(m.lat)}&amp;mlon=${Number(m.lng)}#map=18/${Number(m.lat)}/${Number(m.lng)}" target="_blank" rel="noopener">open on map</a></p><img alt="${esc(m.alt)}"><div class="row2"></div>`;
  photoOf(m.id).then((src) => { if (src) d.querySelector("img").src = src; });
  const row = d.querySelector(".row2");
  for (const [label, cls, fn] of actions) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; if (cls) b.className = cls;
    b.onclick = fn; row.appendChild(b);
  }
  return d;
}

const setStatus = (id, status) => F.updateDoc(F.doc(db, "memories", id), { status });
async function remove(id) {
  if (!confirm("Delete permanently?")) return;
  await F.deleteDoc(F.doc(db, "photos", id)).catch(() => {});
  await F.deleteDoc(F.doc(db, "memories", id));
}

let evals = [];
function start() {
  unsubs.push(F.onSnapshot(F.collection(db, "memories"), (snap) => {
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    const pend = all.filter((m) => m.status === "pending");
    const vis = all.filter((m) => m.status === "visible");
    $("nPending").textContent = pend.length; $("nVisible").textContent = vis.length;
    $("pending").replaceChildren(...pend.map((m) => card(m, [
      ["Approve", "go", () => setStatus(m.id, "visible")], ["Hide", "", () => setStatus(m.id, "hidden")], ["Delete", "no", () => remove(m.id)]
    ])));
    $("visible").replaceChildren(...vis.map((m) => card(m, [
      ["Hide", "", () => setStatus(m.id, "hidden")], ["Delete", "no", () => remove(m.id)]
    ])));
  }, (e) => { $("msg").textContent = String(e); }));

  unsubs.push(F.onSnapshot(F.collection(db, "evals"), (snap) => {
    evals = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderEvals();
  }));
}

const KEYS = [["nav", "Navigation"], ["clarity", "Clarity"], ["visual", "Visual appeal"], ["connect", "Connection through personal stories"]];
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };

function renderEvals() {
  $("nEval").textContent = evals.length;
  let h = "<tr><th>Item</th><th>Mean (1–5)</th><th>SD</th><th>% 4–5</th></tr>";
  if (evals.length) {
    for (const [k, label] of KEYS) {
      const v = evals.map((e) => e[k]).filter((x) => typeof x === "number");
      if (!v.length) continue;
      h += `<tr><td>${label}</td><td>${mean(v).toFixed(2)}</td><td>${sd(v).toFixed(2)}</td><td>${Math.round(100 * v.filter((x) => x >= 4).length / v.length)}%</td></tr>`;
    }
    h += `<tr><td>Memories viewed per person (mean)</td><td>${mean(evals.map((e) => e.viewed || 0)).toFixed(1)}</td><td></td><td></td></tr>`;
  }
  $("stats").innerHTML = h;
  $("comments").replaceChildren(...evals.filter((e) => e.comment).map((e) => {
    const li = document.createElement("li"); li.textContent = `[${e.lang}] ${e.comment}`; return li;
  }));
}

$("csv").onclick = () => {
  const rows = [["nav", "clarity", "visual", "connect", "viewed", "lang", "comment"]];
  for (const e of evals) rows.push([e.nav, e.clarity, e.visual, e.connect, e.viewed, e.lang, (e.comment || "").replace(/"/g, '""')]);
  const csv = rows.map((r) => r.map((x) => `"${x ?? ""}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "feedback.csv"; a.click();
};
