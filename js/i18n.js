// UI strings: EN / LV. The Latvian texts should be checked by a native speaker.
export const LANGS = ["EN", "LV"];

export function pickLang() {
  const saved = localStorage.getItem("rm-lang");
  if (saved && LANGS.includes(saved)) return saved;
  const n = (navigator.language || "en").slice(0, 2).toUpperCase();
  return LANGS.includes(n) ? n : "EN";
}
export const saveLang = (l) => { try { localStorage.setItem("rm-lang", l); } catch {} };

export const STRINGS = {
  EN: {
    title: "Rīga: a place, a moment",
    tag: "A shared gallery of places in Rīga that matter to the people who live here. Add yours with one photo and a few words.",
    nav_gallery: "Gallery", nav_add: "Add a memory", nav_eval: "Rate this gallery",
    view_map: "Map", view_grid: "Grid", loading: "Loading…",
    empty: "No memories yet. Be the first to add one.",
    add_h: "Add your place",
    add_intro: "Photograph a place, not people. Tell us why it matters to you.",
    f_photo: "Photo of the place", f_photo_help: "Please avoid faces. EXIF data and GPS are removed on your phone.",
    f_place: "Name of the place", f_loc: "Where is it?", f_loc_help: "Tap the map to place a pin.",
    f_year: "Year of the memory (approximate, optional)",
    f_story: "Why does this place matter to you?", f_story_help: "Up to 300 characters.",
    f_alt: "Describe the photo for people who cannot see it", f_alt_help: "One short sentence, for example: “A tram stopping in front of a yellow wooden house.”",
    f_nick: "Your first name or nickname (optional)",
    f_consent: "I took this photo myself, I agree that it is shown publicly in this gallery, and I understand it is used anonymously in a master's thesis study.",
    send: "Send for review", sending: "Sending…",
    thanks: "Thank you! Your memory will appear after a quick review.",
    err_photo: "Please choose a photo.", err_place: "Please add the name of the place.", err_loc: "Please tap the map to mark the place.",
    err_story: "Please write a short story (max 300 characters).", err_alt: "Please describe the photo in one sentence.",
    err_consent: "Please confirm the consent box.", err_blocked: "Please remove inappropriate words.", err_contacts: "Please remove phone numbers or links.",
    err_unsafe: "This photo cannot be used. Please choose another one.", err_big: "The photo is too large. Try another one.",
    err_wait: "Please wait a little before sending another memory.", err_generic: "Something went wrong. Please try again.",
    report: "Report", reported: "Thank you, we will check it.", close: "Close",
    by: "by", anon: "anonymous", year_label: "Year",
    eval_h: "How was this gallery for you?",
    eval_intro: "Four quick questions. Your answers are anonymous and used for a master's thesis on digital exhibitions and local memory.",
    q_nav: "It was easy to find my way around the gallery.",
    q_clarity: "The structure and the texts were clear and easy to understand.",
    q_visual: "The gallery looked appealing.",
    q_connect: "Reading people’s own stories made me feel closer to the places.",
    q_comment: "Anything else you want to tell us? (optional)",
    scale_1: "Disagree", scale_5: "Agree",
    eval_send: "Send feedback", eval_thanks: "Thank you for your feedback!", eval_done: "You have already sent feedback. Thank you!",
    eval_err: "Please answer all four questions.",
    privacy: "Anonymous. No sign-up. Photos are shown only after review. Thesis study, Riga Technical University.",
    font_inc: "Larger text", font_dec: "Smaller text", contrast: "High contrast", lang: "Language"
  },
  LV: {
    title: "Rīga: vieta, brīdis",
    tag: "Kopīga galerija ar vietām Rīgā, kas ir svarīgas tās iedzīvotājiem. Pievieno savu ar vienu foto un dažiem vārdiem.",
    nav_gallery: "Galerija", nav_add: "Pievienot atmiņu", nav_eval: "Novērtē galeriju",
    view_map: "Karte", view_grid: "Režģis", loading: "Ielādē…",
    empty: "Atmiņu vēl nav. Esi pirmais, kas pievieno.",
    add_h: "Pievieno savu vietu",
    add_intro: "Fotografē vietu, nevis cilvēkus. Pastāsti, kāpēc tā tev ir svarīga.",
    f_photo: "Vietas foto", f_photo_help: "Lūdzu, izvairies no sejām. EXIF dati un GPS tiek noņemti tavā telefonā.",
    f_place: "Vietas nosaukums", f_loc: "Kur tā atrodas?", f_loc_help: "Pieskaries kartei, lai novietotu atzīmi.",
    f_year: "Atmiņas gads (aptuveni, neobligāti)",
    f_story: "Kāpēc šī vieta tev ir svarīga?", f_story_help: "Līdz 300 rakstzīmēm.",
    f_alt: "Apraksti foto cilvēkiem, kas to neredz", f_alt_help: "Viens īss teikums, piemēram: “Tramvajs apstājas pie dzeltenas koka mājas.”",
    f_nick: "Tavs vārds vai segvārds (neobligāti)",
    f_consent: "Es pats uzņēmu šo foto, piekrītu tā publiskai rādīšanai šajā galerijā un saprotu, ka tas tiek izmantots anonīmi maģistra darba pētījumā.",
    send: "Nosūtīt pārbaudei", sending: "Sūta…",
    thanks: "Paldies! Tava atmiņa parādīsies pēc ātras pārbaudes.",
    err_photo: "Lūdzu, izvēlies foto.", err_place: "Lūdzu, pievieno vietas nosaukumu.", err_loc: "Lūdzu, pieskaries kartei, lai atzīmētu vietu.",
    err_story: "Lūdzu, uzraksti īsu stāstu (līdz 300 rakstzīmēm).", err_alt: "Lūdzu, apraksti foto vienā teikumā.",
    err_consent: "Lūdzu, apstiprini piekrišanu.", err_blocked: "Lūdzu, noņem nepiemērotus vārdus.", err_contacts: "Lūdzu, noņem tālruņa numurus vai saites.",
    err_unsafe: "Šo foto nevar izmantot. Lūdzu, izvēlies citu.", err_big: "Foto ir pārāk liels. Mēģini citu.",
    err_wait: "Lūdzu, uzgaidi mazliet pirms nākamās atmiņas.", err_generic: "Kaut kas nogāja greizi. Mēģini vēlreiz.",
    report: "Ziņot", reported: "Paldies, mēs pārbaudīsim.", close: "Aizvērt",
    by: "autors:", anon: "anonīmi", year_label: "Gads",
    eval_h: "Kāda tev šķita šī galerija?",
    eval_intro: "Četri ātri jautājumi. Atbildes ir anonīmas un tiek izmantotas maģistra darbā par digitālajām izstādēm un vietējo atmiņu.",
    q_nav: "Galerijā bija viegli orientēties.",
    q_clarity: "Struktūra un teksti bija skaidri un viegli saprotami.",
    q_visual: "Galerija izskatījās pievilcīga.",
    q_connect: "Cilvēku pašu stāsti lika justies tuvāk šīm vietām.",
    q_comment: "Vēl kaut ko vēlies pateikt? (neobligāti)",
    scale_1: "Nepiekrītu", scale_5: "Piekrītu",
    eval_send: "Nosūtīt atsauksmi", eval_thanks: "Paldies par atsauksmi!", eval_done: "Tu jau esi nosūtījis atsauksmi. Paldies!",
    eval_err: "Lūdzu, atbildi uz visiem četriem jautājumiem.",
    privacy: "Anonīmi. Bez reģistrācijas. Foto tiek rādīti tikai pēc pārbaudes. Pētījums maģistra darbam, Rīgas Tehniskā universitāte.",
    font_inc: "Lielāks teksts", font_dec: "Mazāks teksts", contrast: "Augsts kontrasts", lang: "Valoda"
  }
};
