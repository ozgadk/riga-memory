// Photo pipeline: resize -> JPEG (re-encoding strips EXIF/GPS) plus an on-device
// nudity check (nsfw.js). The check is only a first line of defence: every
// photo still waits for admin approval before it is shown.

const MAX_EDGE = 1080;
const MAX_DATAURL = 850_000; // keeps the Firestore doc under its 1 MiB limit

async function loadBitmap(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    URL.revokeObjectURL(url);
    return img;
  }
}

// Returns { dataUrl, canvas }. No colour grading: the photo stays as the contributor took it.
export async function processPhoto(file) {
  const src = await loadBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(src.width, src.height));
  const w = Math.round(src.width * scale), h = Math.round(src.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(src, 0, 0, w, h);

  let q = 0.82, dataUrl = canvas.toDataURL("image/jpeg", q);
  while (dataUrl.length > MAX_DATAURL && q > 0.4) {
    q -= 0.1;
    dataUrl = canvas.toDataURL("image/jpeg", q);
  }
  if (dataUrl.length > MAX_DATAURL) throw new Error("too-big");
  return { dataUrl, canvas };
}

const TF = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
const NSFW = "https://cdn.jsdelivr.net/npm/nsfwjs@4.4.0/dist/browser/nsfwjs.min.js";
let modelPromise = null;

const addScript = (src) => new Promise((ok, no) => {
  const s = document.createElement("script");
  s.src = src; s.crossOrigin = "anonymous"; s.onload = ok; s.onerror = no;
  document.head.appendChild(s);
});

export function warmSafetyModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      if (!window.tf) await addScript(TF);
      if (!window.nsfwjs) await addScript(NSFW);
      return window.nsfwjs.load("MobileNetV2");
    })().catch((e) => { console.warn("Safety model unavailable", e); modelPromise = null; return null; });
  }
  return modelPromise;
}

// true = looks OK (or the check could not run), false = likely explicit
export async function looksSafe(canvas) {
  const model = await warmSafetyModel();
  if (!model) return true; // fail open: admin approval still applies
  try {
    const preds = await model.classify(canvas);
    const p = Object.fromEntries(preds.map((x) => [x.className, x.probability]));
    return (p.Porn || 0) + (p.Hentai || 0) < 0.6 && (p.Sexy || 0) < 0.85;
  } catch (e) {
    console.warn(e);
    return true;
  }
}
