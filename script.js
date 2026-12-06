// ---------- Hilfsfunktionen ----------
const MONATE = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];

// Datum als Text "2026-12-06" (so speichern und vergleichen wir Datumswerte)
function datumText(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const t = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + t;
}
// "2026-12-06" -> "06.12.2026"
function schoen(text) {
  const [j, m, t] = text.split("-");
  return t + "." + m + "." + j;
}

// ---------- Daten laden und speichern (localStorage) ----------
let termine = JSON.parse(localStorage.getItem("termine") || "[]");
let aufgaben = JSON.parse(localStorage.getItem("aufgaben") || "[]");

function lokalSpeichern() {
  localStorage.setItem("termine", JSON.stringify(termine));
  localStorage.setItem("aufgaben", JSON.stringify(aufgaben));
}
function speichern() {
  lokalSpeichern();
  cloudSpeichern(); // nur aktiv, wenn angemeldet
}

// ---------- Zustand ----------
const heute = new Date();
const heuteText = datumText(heute);
let angezeigt = new Date(heute.getFullYear(), heute.getMonth(), 1); // Monat im Kalender
let gewaehlt = heuteText;                                          // angeklickter Tag

// ---------- Kalender zeichnen ----------
function kalenderZeichnen() {
  document.getElementById("monat-titel").textContent =
    MONATE[angezeigt.getMonth()] + " " + angezeigt.getFullYear();

  const feld = document.getElementById("tage");
  feld.innerHTML = "";

  // Wochentag des Monatsersten: Montag = 0 ... Sonntag = 6
  const versatz = (angezeigt.getDay() + 6) % 7;

  // 6 Wochen x 7 Tage = 42 Felder
  for (let i = 0; i < 42; i++) {
    const tag = new Date(angezeigt.getFullYear(), angezeigt.getMonth(), 1 - versatz + i);
    const text = datumText(tag);

    const zelle = document.createElement("div");
    zelle.className = "tag";
    if (tag.getMonth() !== angezeigt.getMonth()) zelle.classList.add("anderer-monat");
    if (text === heuteText) zelle.classList.add("heute");
    if (text === gewaehlt) zelle.classList.add("ausgewaehlt");
    zelle.textContent = tag.getDate();

    // Termine dieses Tages als kleine farbige Balken
    termine.filter(t => t.datum === text).slice(0, 2).forEach(t => {
      const marke = document.createElement("small");
      marke.className = t.art;
      marke.textContent = t.titel;
      zelle.appendChild(marke);
    });

    zelle.addEventListener("click", () => {
      gewaehlt = text;
      document.getElementById("termin-datum").value = text;
      alles();
    });
    feld.appendChild(zelle);
  }
}

// ---------- Termine des gewählten Tages ----------
function tagListeZeichnen() {
  document.getElementById("tag-titel").textContent = "Termine am " + schoen(gewaehlt);
  const liste = document.getElementById("tag-liste");
  liste.innerHTML = "";

  const heutige = termine.filter(t => t.datum === gewaehlt);
  if (heutige.length === 0) {
    liste.innerHTML = '<li class="leer">Keine Termine an diesem Tag.</li>';
    return;
  }
  heutige.forEach(t => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="punkt ' + t.art + '"></span><span class="text"></span>';
    li.querySelector(".text").textContent = t.titel; // textContent = sicher gegen HTML-Einschleusung
    const knopf = document.createElement("button");
    knopf.className = "loeschen";
    knopf.textContent = "×";
    knopf.addEventListener("click", () => {
      termine = termine.filter(x => x !== t);
      speichern();
      alles();
    });
    li.appendChild(knopf);
    liste.appendChild(li);
  });
}

// ---------- Aufgaben ----------
function aufgabenZeichnen() {
  const liste = document.getElementById("aufgaben-liste");
  liste.innerHTML = "";

  const erledigt = aufgaben.filter(a => a.erledigt).length;
  document.getElementById("fortschritt").textContent =
    aufgaben.length ? erledigt + " von " + aufgaben.length + " erledigt" : "Noch keine Aufgaben";
  document.getElementById("balken-fuellung").style.width =
    aufgaben.length ? Math.round(erledigt / aufgaben.length * 100) + "%" : "0%";
  if (aufgaben.length === 0) {
    liste.innerHTML = '<li class="leer">Noch keine Aufgaben. Lege unten die erste an.</li>';
  }

  // Aufgaben mit frühem Datum zuerst, ohne Datum ans Ende
  const sortiert = [...aufgaben].sort((a, b) => (a.datum || "9999").localeCompare(b.datum || "9999"));

  sortiert.forEach(a => {
    const li = document.createElement("li");
    if (a.erledigt) li.classList.add("erledigt");
    if (a.datum && a.datum < heuteText && !a.erledigt) li.classList.add("ueberfaellig");

    const haken = document.createElement("input");
    haken.type = "checkbox";
    haken.checked = a.erledigt;
    haken.addEventListener("change", () => {
      a.erledigt = haken.checked;
      speichern();
      alles();
    });

    const text = document.createElement("span");
    text.className = "text";
    text.textContent = a.titel;

    const datum = document.createElement("span");
    datum.className = "datum";
    datum.textContent = a.datum ? schoen(a.datum) : "";

    const knopf = document.createElement("button");
    knopf.className = "loeschen";
    knopf.textContent = "×";
    knopf.addEventListener("click", () => {
      aufgaben = aufgaben.filter(x => x !== a);
      speichern();
      alles();
    });

    li.append(haken, text, datum, knopf);
    liste.appendChild(li);
  });
}

// ---------- Übersichtskarten oben ----------
function tageBis(text) {
  const a = new Date(heuteText), b = new Date(text);
  return Math.round((b - a) / 86400000);
}
function uebersichtZeichnen() {
  // Nächster Termin ab heute
  const kommende = termine.filter(t => t.datum >= heuteText).sort((a, b) => a.datum.localeCompare(b.datum));
  const wert = document.getElementById("stat-termin");
  const sub = document.getElementById("stat-termin-sub");
  if (kommende.length) {
    const n = tageBis(kommende[0].datum);
    wert.textContent = n === 0 ? "Heute" : n === 1 ? "Morgen" : "In " + n + " Tagen";
    sub.textContent = kommende[0].titel + " · " + schoen(kommende[0].datum);
  } else {
    wert.textContent = "–";
    sub.textContent = "Keine anstehenden Termine";
  }
  const offen = aufgaben.filter(a => !a.erledigt);
  document.getElementById("stat-offen").textContent = offen.length;
  document.getElementById("stat-fortschritt").textContent =
    aufgaben.length ? (aufgaben.length - offen.length) + " von " + aufgaben.length + " erledigt" : "Noch keine Aufgaben";
  document.getElementById("stat-ueberfaellig").textContent =
    offen.filter(a => a.datum && a.datum < heuteText).length;
}

function alles() {
  kalenderZeichnen();
  tagListeZeichnen();
  aufgabenZeichnen();
  uebersichtZeichnen();
}

// ---------- Buttons und Formulare ----------
document.getElementById("zurueck").addEventListener("click", () => {
  angezeigt = new Date(angezeigt.getFullYear(), angezeigt.getMonth() - 1, 1);
  kalenderZeichnen();
});
document.getElementById("heute-btn").addEventListener("click", () => {
  angezeigt = new Date(heute.getFullYear(), heute.getMonth(), 1);
  gewaehlt = heuteText;
  document.getElementById("termin-datum").value = heuteText;
  alles();
});
document.getElementById("weiter").addEventListener("click", () => {
  angezeigt = new Date(angezeigt.getFullYear(), angezeigt.getMonth() + 1, 1);
  kalenderZeichnen();
});

document.getElementById("termin-form").addEventListener("submit", e => {
  e.preventDefault(); // Seite nicht neu laden
  const datum = document.getElementById("termin-datum").value;
  termine.push({
    titel: document.getElementById("termin-titel").value.trim(),
    datum: datum,
    art: document.getElementById("termin-art").value
  });
  document.getElementById("termin-titel").value = "";
  gewaehlt = datum;
  const d = new Date(datum);
  angezeigt = new Date(d.getFullYear(), d.getMonth(), 1);
  speichern();
  alles();
});

document.getElementById("aufgaben-form").addEventListener("submit", e => {
  e.preventDefault();
  aufgaben.push({
    titel: document.getElementById("aufgabe-titel").value.trim(),
    datum: document.getElementById("aufgabe-datum").value,
    erledigt: false
  });
  document.getElementById("aufgabe-titel").value = "";
  document.getElementById("aufgabe-datum").value = "";
  speichern();
  alles();
});

// ---------- Cloud-Sync mit Firebase (Anmeldung + Datenbank) ----------
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA1I7Z2-yC4sZxsyz_WtP-kekXVf2SCT78",
  authDomain: "uni-orgi.firebaseapp.com",
  projectId: "uni-orgi",
  storageBucket: "uni-orgi.firebasestorage.app",
  messagingSenderId: "1057956628297",
  appId: "1:1057956628297:web:44f30f6b3a8dcadc1bbc98"
};
const FB = "https://www.gstatic.com/firebasejs/10.14.1/";

let nutzer = null;      // angemeldeter Nutzer (oder null)
let cloud = null;       // Firebase-Funktionen, sobald geladen
let abmelden = null;    // Funktion zum Beenden des Live-Abgleichs
let ersterAbgleich = true;

function status(text) { document.getElementById("sync-status").textContent = text; }

function dokument() {
  return cloud.doc(cloud.db, "users", nutzer.uid, "data", "main");
}

function cloudSpeichern() {
  if (!nutzer || !cloud) return;
  status("Speichert …");
  cloud.setDoc(dokument(), { termine: termine, aufgaben: aufgaben, geaendert: Date.now() })
    .then(() => status("Synchronisiert"))
    .catch(() => status("Sync-Fehler"));
}

// Cloud-Daten und lokale Daten zusammenführen (nichts geht verloren)
function zusammenfuehren(cloudListe, lokalListe, schluessel) {
  const ergebnis = [...cloudListe];
  const vorhanden = new Set(cloudListe.map(schluessel));
  lokalListe.forEach(x => { if (!vorhanden.has(schluessel(x))) ergebnis.push(x); });
  return ergebnis;
}

function liveAbgleichStarten() {
  ersterAbgleich = true;
  abmelden = cloud.onSnapshot(dokument(), snap => {
    const daten = snap.exists() ? snap.data() : null;

    if (ersterAbgleich) {
      ersterAbgleich = false;
      if (!daten) {                 // neues Konto: lokale Daten hochladen
        cloudSpeichern();
        return;
      }
      const t = zusammenfuehren(daten.termine || [], termine, x => x.titel + "|" + x.datum + "|" + x.art);
      const a = zusammenfuehren(daten.aufgaben || [], aufgaben, x => x.titel + "|" + x.datum);
      const geaendert = t.length !== (daten.termine || []).length || a.length !== (daten.aufgaben || []).length;
      termine = t; aufgaben = a;
      lokalSpeichern(); alles();
      if (geaendert) cloudSpeichern(); else status("Synchronisiert");
      return;
    }

    if (snap.metadata.hasPendingWrites) return; // eigene Änderung, schon angezeigt
    termine = daten ? (daten.termine || []) : [];
    aufgaben = daten ? (daten.aufgaben || []) : [];
    lokalSpeichern(); alles();
    status("Synchronisiert");
  }, () => status("Sync-Fehler"));
}

async function cloudStart() {
  const loginKnopf = document.getElementById("login-btn");
  const logoutKnopf = document.getElementById("logout-btn");
  try {
    const [app, auth, store] = await Promise.all([
      import(FB + "firebase-app.js"),
      import(FB + "firebase-auth.js"),
      import(FB + "firebase-firestore.js")
    ]);
    const fbApp = app.initializeApp(FIREBASE_CONFIG);
    const fbAuth = auth.getAuth(fbApp);
    cloud = {
      db: store.getFirestore(fbApp),
      doc: store.doc, setDoc: store.setDoc, onSnapshot: store.onSnapshot
    };

    loginKnopf.addEventListener("click", () => {
      auth.signInWithPopup(fbAuth, new auth.GoogleAuthProvider())
        .catch(e => status("Fehler: " + (e.code || e.message)));
    });
    logoutKnopf.addEventListener("click", () => {
      auth.signOut(fbAuth);
    });

    auth.onAuthStateChanged(fbAuth, user => {
      if (abmelden) { abmelden(); abmelden = null; }
      const warAngemeldet = nutzer !== null;
      nutzer = user;
      loginKnopf.hidden = !!user;
      logoutKnopf.hidden = !user;
      if (user) {
        document.getElementById("fuss").textContent = "Angemeldet als " + (user.email || "Nutzer") + ". Deine Daten werden online gesichert.";
        liveAbgleichStarten();
      } else {
        status("");
        document.getElementById("fuss").textContent = "Nicht angemeldet: Daten nur in diesem Browser gespeichert.";
        if (warAngemeldet) {        // beim Abmelden lokale Kopie entfernen
          termine = []; aufgaben = [];
          lokalSpeichern(); alles();
        }
      }
    });
  } catch (e) {
    loginKnopf.disabled = true;
    status("Sync nicht verfügbar");
  }
}

// ---------- Start ----------
document.getElementById("termin-datum").value = heuteText;
document.getElementById("datum-heute").textContent =
  heute.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
alles();
cloudStart();
