import { firebaseConfig, SDK, HIDE_AFTER_REPORTS, CONFIGURED } from "./firebase-config.js";
import { STRINGS, LANGS, pickLang, saveLang } from "./i18n.js";
import { checkText } from "./filter.js";
import { processPhoto, looksSafe, warmSafetyModel } from "./photo.js";

const $ = (id) => document.getElementById(id);
const RIGA = [56.9496, 24.1052];

// ---------- Firebase (optional until configured) ----------
let db = null, auth = null, user = null, fs = null;
if (CONFIGURED) {
  const { initializeApp } = await import(`${SDK}/firebase-app.js`);
  const { getAuth, signInAnonymously, onAuthStateChanged } = await import(`${SDK}/firebase-auth.js`);
  fs = await import(`${SDK}/firebase-firestore.js`);
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = fs.getFirestore(app);
  onAuthStateChanged(auth, (u) => { user = u; });
  signInAnonymously(auth).catch((e) => console.warn("auth", e));
}
async function ensureUser() {
  if (user) return user;
  const { signInAnonymously } = await import(`${SDK}/firebase-auth.js`);
  const c = await signInAnonymously(auth);
  user = c.user;
  return user;
}

// ---------- i18n ----------
let lang = pickLang();
const t = (k) => (STRINGS[lang] && STRINGS[lang][k]) || STRINGS.EN[k] || k;

// ---------- state ----------
let view = "gallery", mode = "map";
let memories = [];
const viewed = new Set();
const photoCache = new Map();
let map = null, layer = null, pickMap = null, pickMarker = null, picked = null;
let photo = null; // { dataUrl, canvas }
let current = null; // memory open in the dialog
let nudged = false;

const reported = new Set(JSON.parse(localStorage.getItem("rm-reported") || "[]"));

// ---------- display settings ----------
let fsPx = parseInt(localStorage.getItem("rm-fs") || "18", 10);
const applyFs = () => document.documentElement.style.setProperty("--fs", fsPx + "px");
applyFs();
if (localStorage.getItem("rm-hc") === "1") { document.documentElement.classList.add("hc"); $("contrast").setAttribute("aria-pressed", "true"); }
$("fontInc").onclick = () => { fsPx = Math.min(26, fsPx + 2); localStorage.setItem("rm-fs", fsPx); applyFs(); };
$("fontDec").onclick = () => { fsPx = Math.max(14, fsPx - 2); localStorage.setItem("rm-fs", fsPx); applyFs(); };
$("contrast").onclick = () => {
  const on = document.documentElement.classList.toggle("hc");
  $("contrast").setAttribute("aria-pressed", String(on));
  localStorage.setItem("rm-hc", on ? "1" : "0");
};

// ---------- helpers ----------
let toastTimer;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function getPhoto(id) {
  if (photoCache.has(id)) return photoCache.get(id);
  const p = (async () => {
    try {
      const s = await fs.getDoc(fs.doc(db, "photos", id));
      return s.exists() ? s.data().data : null;
    } catch (e) { console.warn(e); return null; }
  })();
  photoCache.set(id, p);
  return p;
}

// ---------- static text ----------
function applyText() {
  document.documentElement.lang = lang.toLowerCase();
  document.title = t("title");
  const ids = {
    title: "title", tag: "tag", addH: "add_h", addIntro: "add_intro", lPhoto: "f_photo", hPhoto: "f_photo_help",
    lPlace: "f_place", lLoc: "f_loc", hLoc: "f_loc_help", lYear: "f_year", lStory: "f_story", hStory: "f_story_help",
    lAlt: "f_alt", hAlt: "f_alt_help", lNick: "f_nick", lConsent: "f_consent", send: "send",
    evalH: "eval_h", evalIntro: "eval_intro", privacy: "privacy", btnMap: "view_map", btnGrid: "view_grid", dClose: "close"
  };
  for (const [id, key] of Object.entries(ids)) $(id).textContent = t(key);
  $("skip").textContent = { EN: "Skip to content", LV: "Pāriet uz saturu", RU: "К содержимому", TR: "İçeriğe geç" }[lang];
  $("thanks").textContent = t("thanks");
  $("fontInc").setAttribute("aria-label", t("font_inc"));
  $("fontDec").setAttribute("aria-label", t("font_dec"));
  $("contrast").setAttribute("aria-label", t("contrast"));
  $("langs").setAttribute("aria-label", t("lang"));
  $("dReport").textContent = t("report");
  $("empty").textContent = t("empty");
  // langs
  const L = $("langs");
  L.innerHTML = "";
  L.hidden = LANGS.length < 2;
  for (const l of (LANGS.length < 2 ? [] : LANGS)) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = l;
    if (l === lang) { b.className = "on"; b.setAttribute("aria-current", "true"); }
    b.onclick = () => { lang = l; saveLang(l); renderAll(); };
    L.appendChild(b);
  }
  // tabs
  const tabs = $("tabs");
  tabs.innerHTML = "";
  for (const [key, label] of [["gallery", "nav_gallery"], ["add", "nav_add"], ["eval", "nav_eval"]]) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = t(label);
    if (view === key) b.setAttribute("aria-current", "page");
    b.onclick = () => show(key);
    tabs.appendChild(b);
  }
}

// ---------- views ----------
function show(v) {
  view = v;
  for (const k of ["gallery", "add", "eval"]) $("v-" + k).hidden = k !== v;
  applyText();
  if (v === "gallery") setTimeout(() => { initMap(); map && map.invalidateSize(); }, 50);
  if (v === "add") { $("form").hidden = false; $("thanks").hidden = true; initPickMap(); warmSafetyModel(); setTimeout(() => pickMap && pickMap.invalidateSize(), 50); }
  if (v === "eval") buildEval();
}

function setMode(m) {
  mode = m;
  $("btnMap").setAttribute("aria-pressed", String(m === "map"));
  $("btnGrid").setAttribute("aria-pressed", String(m === "grid"));
  $("map").hidden = m !== "map";
  $("grid").hidden = m !== "grid";
  if (m === "map" && map) setTimeout(() => map.invalidateSize(), 50);
}
$("btnMap").onclick = () => setMode("map");
$("btnGrid").onclick = () => setMode("grid");

// ---------- gallery ----------
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR = "© OpenStreetMap contributors";

function initMap() {
  if (map || typeof L === "undefined") return;
  map = L.map("map", { keyboard: true }).setView(RIGA, 12);
  L.tileLayer(TILES, { maxZoom: 19, attribution: ATTR }).addTo(map);
  layer = L.layerGroup().addTo(map);
  drawMarkers();
}

function drawMarkers() {
  if (!layer) return;
  layer.clearLayers();
  for (const m of memories) {
    const mk = L.marker([m.lat, m.lng], { title: m.place, alt: m.place, keyboard: true });
    mk.on("click", () => openMemory(m));
    mk.addTo(layer);
  }
}

const io = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const img = e.target;
        getPhoto(img.dataset.id).then((src) => { if (src) img.src = src; });
      }
    }, { rootMargin: "200px" })
  : null;

function drawGrid() {
  const g = $("grid");
  g.innerHTML = "";
  for (const m of memories) {
    const li = document.createElement("li");
    li.className = "card";
    li.innerHTML = `<button type="button"><img class="ph" alt="${esc(m.alt)}" data-id="${m.id}"><div class="txt"><strong>${esc(m.place)}</strong><span>${m.year ? esc(m.year) : ""}</span></div></button>`;
    li.querySelector("button").onclick = () => openMemory(m);
    const img = li.querySelector("img");
    if (io) io.observe(img); else getPhoto(m.id).then((src) => { if (src) img.src = src; });
    g.appendChild(li);
  }
}

function redrawGallery() {
  $("empty").hidden = memories.length > 0;
  drawMarkers();
  drawGrid();
}

async function openMemory(m) {
  current = m;
  viewed.add(m.id);
  $("dTitle").textContent = m.place;
  const meta = [];
  if (m.year) meta.push(`${t("year_label")}: ${m.year}`);
  meta.push(`${t("by")} ${m.nick || t("anon")}`);
  $("dMeta").textContent = meta.join(" · ");
  $("dStory").textContent = m.story;
  $("dImg").alt = m.alt;
  $("dImg").removeAttribute("src");
  $("dReport").hidden = reported.has(m.id);
  $("dlg").showModal();
  const src = await getPhoto(m.id);
  if (src && current === m) $("dImg").src = src;
  if (!nudged && viewed.size >= 3) { nudged = true; setTimeout(() => toast(t("nav_eval") + " →"), 600); }
}
$("dClose").onclick = () => $("dlg").close();
$("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) $("dlg").close(); });

$("dReport").onclick = async () => {
  if (!current || !db) return;
  try {
    const u = await ensureUser();
    const b = fs.writeBatch(db);
    b.set(fs.doc(db, "memories", current.id, "reports", u.uid), { createdAt: fs.serverTimestamp() });
    b.update(fs.doc(db, "memories", current.id), { reportCount: fs.increment(1) });
    await b.commit();
    reported.add(current.id);
    localStorage.setItem("rm-reported", JSON.stringify([...reported]));
    $("dReport").hidden = true;
    toast(t("reported"));
  } catch (e) { console.warn(e); toast(t("err_generic")); }
};

function listen() {
  if (!db) { redrawGallery(); return; }
  const q = fs.query(fs.collection(db, "memories"), fs.where("status", "==", "visible"));
  fs.onSnapshot(q, (snap) => {
    memories = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((m) => (m.reportCount || 0) < HIDE_AFTER_REPORTS)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    redrawGallery();
  }, (e) => console.warn("memories", e));
}

// ---------- add form ----------
function initPickMap() {
  if (pickMap || typeof L === "undefined") return;
  pickMap = L.map("pickMap", { keyboard: true }).setView(RIGA, 12);
  L.tileLayer(TILES, { maxZoom: 19, attribution: ATTR }).addTo(pickMap);
  pickMap.on("click", (e) => {
    picked = { lat: +e.latlng.lat.toFixed(5), lng: +e.latlng.lng.toFixed(5) };
    if (pickMarker) pickMarker.setLatLng(e.latlng); else pickMarker = L.marker(e.latlng).addTo(pickMap);
  });
}

$("photo").addEventListener("change", async () => {
  const f = $("photo").files[0];
  photo = null;
  $("preview").hidden = true;
  if (!f) return;
  try {
    photo = await processPhoto(f);
    $("preview").src = photo.dataUrl;
    $("preview").hidden = false;
    $("formErr").textContent = "";
  } catch (e) {
    $("formErr").textContent = t("err_big");
  }
});

$("form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const err = (k) => { $("formErr").textContent = t(k); };
  const place = $("place").value.trim(), story = $("story").value.trim(), alt = $("alt").value.trim();
  const nick = $("nick").value.trim(), yearRaw = $("year").value.trim();
  if (!photo) return err("err_photo");
  if (!place) return err("err_place");
  if (!picked) return err("err_loc");
  if (!story) return err("err_story");
  if (!alt) return err("err_alt");
  if (!$("consent").checked) return err("err_consent");
  for (const txt of [place, story, alt, nick]) {
    const bad = checkText(txt);
    if (bad === "blocked") return err("err_blocked");
    if (bad === "noContacts") return err("err_contacts");
  }
  if (!db) return err("err_generic");

  const btn = $("send");
  btn.disabled = true; btn.textContent = t("sending"); $("formErr").textContent = "";
  try {
    if (!(await looksSafe(photo.canvas))) { err("err_unsafe"); return; }
    const u = await ensureUser();
    const ref = fs.doc(fs.collection(db, "memories"));
    const data = {
      place, lat: picked.lat, lng: picked.lng, story, alt, lang,
      status: "pending", reportCount: 0, hasPhoto: true, createdAt: fs.serverTimestamp(), uid: u.uid
    };
    const year = parseInt(yearRaw, 10);
    if (yearRaw && year >= 1850 && year <= 2030) data.year = year;
    if (nick) data.nick = nick;
    const b = fs.writeBatch(db);
    b.set(fs.doc(db, "rateLimits", u.uid), { last: fs.serverTimestamp() });
    b.set(ref, data);
    b.set(fs.doc(db, "photos", ref.id), { data: photo.dataUrl, createdAt: fs.serverTimestamp(), uid: u.uid });
    await b.commit();
    $("form").hidden = true;
    $("thanks").hidden = false;
    $("form").reset();
    photo = null; picked = null;
    if (pickMarker) { pickMarker.remove(); pickMarker = null; }
    $("preview").hidden = true;
  } catch (e) {
    console.warn(e);
    err(e && e.code === "permission-denied" ? "err_wait" : "err_generic");
  } finally {
    btn.disabled = false; btn.textContent = t("send");
  }
});

// ---------- feedback ----------
const QUESTIONS = [["nav", "q_nav"], ["clarity", "q_clarity"], ["visual", "q_visual"], ["connect", "q_connect"]];

async function buildEval() {
  const f = $("evalForm");
  $("evalMsg").hidden = true;
  f.hidden = false;
  if (db) {
    try {
      const u = await ensureUser();
      const s = await fs.getDoc(fs.doc(db, "evals", u.uid));
      if (s.exists()) { f.hidden = true; $("evalMsg").textContent = t("eval_done"); $("evalMsg").hidden = false; return; }
    } catch (e) { console.warn(e); }
  }
  f.innerHTML = "";
  for (const [key, q] of QUESTIONS) {
    const fsEl = document.createElement("fieldset");
    fsEl.className = "likert";
    let h = `<legend>${esc(t(q))}</legend><div class="row">`;
    for (let i = 1; i <= 5; i++) {
      h += `<label><input type="radio" name="${key}" value="${i}"><span>${i}</span></label>`;
    }
    h += `</div><div class="ends"><span>1 = ${esc(t("scale_1"))}</span><span>5 = ${esc(t("scale_5"))}</span></div>`;
    fsEl.innerHTML = h;
    f.appendChild(fsEl);
  }
  f.insertAdjacentHTML("beforeend",
    `<label for="comment">${esc(t("q_comment"))}</label><textarea id="comment" maxlength="500" rows="3"></textarea>
     <p id="evalErr" class="err" role="alert"></p>
     <button type="submit" class="primary">${esc(t("eval_send"))}</button>`);
}

$("evalForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = $("evalForm");
  const vals = {};
  for (const [key] of QUESTIONS) {
    const c = f.querySelector(`input[name="${key}"]:checked`);
    if (!c) { $("evalErr").textContent = t("eval_err"); return; }
    vals[key] = parseInt(c.value, 10);
  }
  const comment = ($("comment").value || "").trim();
  if (comment) {
    const bad = checkText(comment);
    if (bad) { $("evalErr").textContent = t(bad === "blocked" ? "err_blocked" : "err_contacts"); return; }
  }
  if (!db) { $("evalErr").textContent = t("err_generic"); return; }
  try {
    const u = await ensureUser();
    const d = { ...vals, viewed: Math.min(viewed.size, 500), lang, createdAt: fs.serverTimestamp() };
    if (comment) d.comment = comment;
    await fs.setDoc(fs.doc(db, "evals", u.uid), d);
    f.hidden = true;
    $("evalMsg").textContent = t("eval_thanks");
    $("evalMsg").hidden = false;
  } catch (e) {
    console.warn(e);
    $("evalErr").textContent = t("err_generic");
  }
});

// ---------- start ----------
function renderAll() { applyText(); redrawGallery(); if (view === "eval") buildEval(); }
setMode("map");
show("gallery");
listen();
