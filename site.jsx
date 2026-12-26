import React, { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Globe,
  Layers3,
  Printer,
  Box,
  ChevronDown,
} from "lucide-react";
import { language, switchLanguage } from "./locale";
import { motorcycles } from "./adventure";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/greek-600.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./welcome.css";

const Builder = lazy(() => import("./main"));
const pads = [
  ["sport", "Sport", "Hex studs", "Εξαγωνικές προεξοχές"],
  ["ridge", "Ridgeline", "Snake skin", "Δέρμα φιδιού"],
  ["rally", "Rally", "Honeycomb", "Κηρήθρα"],
];
const contours = Array.from({ length: 43 }, (_, i) => {
  const r = 62 + 13 * i;
  return `M${500 - r},320 C${390 - r} ${160 - r},${580 - r * 0.5} ${315 - r},540 ${320 - r} S${590 + r} ${310 - r * 0.84},${530 + r} 300 S${610 + r * 0.55} ${290 + r},500 ${320 + r} S${610 - r} ${480 + r},${500 - r} 320Z`;
});
function Welcome({ lang, toggleLanguage, navigate }) {
  const el = lang === "el";
  const [idx, show] = useState(0);
  const [file, name, en, gr] = pads[idx];
  const start = el ? "Ξεκινήστε τη σχεδίαση" : "Start designing";
  const how = el ? "Πώς λειτουργεί" : "How it works";
  const bikes = el ? "Μοτοσυκλέτες" : "Motorcycles";
  return (
    <div className="welcome" id="home">
      <nav className="wrap">
        <a className="wordmark" href="#home">
          <img src="/logo.svg" alt="" width="34" />
          TankPadCreator
        </a>
        <a className="jump" href="#how">
          {how}
        </a>
        <a className="jump" href="#bikes">
          {bikes}
        </a>
        <button
          className="lang"
          onClick={toggleLanguage}
          title={el ? "English" : "Ελληνικά"}
        >
          <Globe />
          {el ? "EN" : "EL"}
        </button>
        <a className="launch" href="/builder" onClick={navigate}>
          {el ? "Εργαλείο 3D" : "Open builder"} <ArrowUpRight />
        </a>
      </nav>
      <div className="hero">
        <div className="wrap hero-grid">
          <div className="intro">
            <div className="eyebrow">
              <i />
              {el ? "Σχεδίαση προστατευτικών 3D" : "3D tank pad builder"}
            </div>
            <h1>
              {el ? "Σχεδίασε το" : "Design your"}
              <br />
              <em>{el ? "tank pad σου." : "tank pad."}</em>
            </h1>
            <p>
              {el
                ? "Διαμορφώστε το προστατευτικό σας σε 3D. Ελέγξτε την εφαρμογή με πατρόν A4 και εξαγάγετε το STL για εκτύπωση."
                : "Customize your motorcycle’s tank pad in 3D. Check the fit with a full-size paper template, then export an STL to print."}
            </p>
            <div className="actions">
              <a className="launch" href="/builder" onClick={navigate}>
                {start}
                <ArrowRight />
              </a>
              <a href="#how">
                {how}
                <ChevronDown />
              </a>
            </div>
          </div>
          <div className="showcase">
            <svg className="contours" aria-hidden="true" viewBox="0 0 1000 680">
              {contours.map((d) => (
                <path key={d} d={d} />
              ))}
            </svg>
            <img
              className="product"
              src={"/" + file + ".webp"}
              alt={name + " · " + (el ? gr : en)}
            />
            <div className="carousel">
              <button
                aria-label={el ? "Προηγούμενο σχέδιο" : "Previous design"}
                onClick={() => show((idx + 2) % 3)}
              >
                <ArrowLeft />
              </button>
              <div aria-live="polite">
                <b>{name}</b>
                <span>{el ? gr : en}</span>
              </div>
              <button
                aria-label={el ? "Επόμενο σχέδιο" : "Next design"}
                onClick={() => show((idx + 1) % 3)}
              >
                <ArrowRight />
              </button>
            </div>
          </div>
        </div>
      </div>
      <section id="how">
        <div className="wrap steps">
          {[
            [
              Layers3,
              el ? "Διαλέξτε σχέδιο" : "Choose a shape",
              el
                ? "Επιλέξτε μοτοσυκλέτα ή ξεκινήστε με ένα γενικό σχήμα για το κέντρο ή τα πλαϊνά."
                : "Pick your motorcycle or start with a universal shape for the center or sides.",
            ],
            [
              Box,
              el ? "Δώστε τον χαρακτήρα σας" : "Make it yours",
              el
                ? "Ρυθμίστε διαστάσεις, υφή, κείμενο και λογότυπο στην προεπισκόπηση 3D."
                : "Adjust dimensions, add texture and place your text or logo in the 3D preview.",
            ],
            [
              Printer,
              el ? "Ελέγξτε και εκτυπώστε" : "Check the fit & print",
              el
                ? "Εκτυπώστε το PDF στο 100% σε A4 και δοκιμάστε το πριν την εκτύπωση 3D."
                : "Print the A4 PDF at 100% and test it on your tank before 3D printing.",
            ],
          ].map(([Icon, title, body], i) => (
            <div key={i}>
              <Icon />
              <div>
                <h2>{title}</h2>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="wrap models" id="bikes">
        <div className="eyebrow">
          <i />
          {bikes}
        </div>
        <h2>{el ? "Πρότυπα Adventure" : "Adventure templates"}</h2>
        <p>
          {el
            ? "Οι διαστάσεις είναι ενδεικτικές. Μετρήστε το ρεζερβουάρ σας πριν την εκτύπωση."
            : "Each template is adjustable. Measure your tank to confirm the fit before printing."}
        </p>
        <ul>
          {motorcycles.map(({ reference }) => (
            <li key={reference}>
              <a
                href={"/builder?bike=" + encodeURIComponent(reference)}
                onClick={navigate}
              >
                {reference}
                <ArrowUpRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <a className="launch" href="/builder" onClick={navigate}>
          {start}
          <ArrowRight />
        </a>
      </section>
      <footer className="wrap">
        <span>TankPadCreator</span>
        <a href="https://github.com/AnastasiosF/TankPadCreator">
          GitHub <ArrowUpRight />
        </a>
      </footer>
    </div>
  );
}
const inBuilder = () => location.pathname.replace(/\/$/, "") === "/builder";
function requestedBike() {
  const name = new URLSearchParams(location.search).get("bike");
  return inBuilder()
    ? motorcycles.find((item) => item.reference === name)
    : undefined;
}
function Site() {
  const [lang, setLang] = useState(language);
  const [builder, setBuilder] = useState(inBuilder);
  const [bike, setBike] = useState(requestedBike);
  const [visited, visit] = useState(inBuilder);
  useEffect(() => {
    function sync() {
      const active = inBuilder();
      if (active) visit(true);
      setBike(requestedBike());
      setBuilder(active);
    }
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    document.title = builder
      ? "TankPadCreator — 3D Builder"
      : "TankPadCreator — Custom motorcycle tank pads";
  }, [builder]);
  function navigate(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    history.pushState(null, "", e.currentTarget.href);
    setBike(requestedBike());
    setBuilder(inBuilder());
    visit(true);
    window.scrollTo(0, 0);
  }
  const props = {
    lang,
    toggleLanguage: () => setLang(switchLanguage()),
    navigate,
  };
  return (
    <>
      {!builder && <Welcome {...props} />}
      {visited && (
        <div hidden={!builder}>
          <Suspense
            fallback={
              <div className="starting" role="status">
                {lang === "el" ? "Φόρτωση 3D…" : "Loading 3D builder…"}
              </div>
            }
          >
            <Builder {...props} requestedBike={bike} />
          </Suspense>
        </div>
      )}
      {import.meta.env.PROD &&
        location.hostname === "tankpadcreator.vercel.app" && <Analytics />}
    </>
  );
}
createRoot(document.getElementById("root")).render(<Site />);
