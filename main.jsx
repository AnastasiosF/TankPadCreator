import { defaultBolts } from "./bolts";
import { BoltEditor } from "./BoltEditor";
import {
  DesignLibrary,
  readLibrary,
  storeLibrary,
  thumbnail as makeThumbnail,
  nameTaken,
} from "./DesignLibrary";
import { t, language } from "./locale";
import { patterns, patternSettings } from "./finishes";

import { adventure, firstAdventure, motorcycles } from "./adventure";
import ArtworkEditor from "./ArtworkEditor";
import { traceLogo } from "./artwork";
import { supported, fontNames } from "./lettering";
import { registerScan } from "./scans";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
const palette = {
  "Racing red": "#eb3225",
  Orange: "#ff8217",
  Yellow: "#ffca12",
  Green: "#43be5b",
  Blue: "#2372ef",
  Turquoise: "#12bcb6",
  White: "#fafafa",
  Black: "#26272a",
};
import React, { useEffect, useRef, useState, useReducer } from "react";

import {
  FolderOpen,
  Printer,
  Save,
  Download,
  Box,
  Undo2,
  Redo2,
  RotateCcw,
  Minus,
  Plus,
  Scan,
  Mouse,
  Maximize2,
  X,
  Pencil,
  Check,
  Focus,
} from "lucide-react";
import {
  sectionLayout,
  adjustSections,
  panels,
  sideOutline,
  exportPad,
} from "./model";
import { createPreview } from "./preview";
const curveDefaults = { dropX: 0, dropY: 0 };
const origin = { x: 0, y: 0, rotation: 0 };
const initial = {
  bolts: null,
  name: "Untitled design",
  text: "",
  font: language === "el" ? "DejaVu Sans" : "Inter",
  textMode: "Raised",
  logoMode: "Raised",
  textAmount: 0.6,
  logoAmount: 0.6,
  logo: null,
  logoPose: null,
  textPose: null,
  scanId: null,
  ...curveDefaults,
  placement: "Center",

  width: 120,
  length: 180,
  thickness: 4,
  shape: 0,
  connected: false,
  bridgeWidth: 18,
  bridgeThickness: 1.6,
  sections: null,
  sectionBase: null,
  color: palette["Racing red"],
  finish: "Stripped steel",
  textureHeight: 0.5,
  patterns: {},
  ...origin,
};
function restore() {
  const saved = readLibrary()[0]?.design;
  if (saved) {
    const scans = JSON.parse(localStorage.getItem("padforge-scans") || "[]");
    saved.scanId ??= scans.find((scan) => scan.name === saved.bike)?.id ?? null;
    if (saved.finish === "Carbon fiber") saved.finish = "Stripped steel";
    for (const settings of [saved.patterns, saved.customPatterns]) {
      if (settings?.["Carbon fiber"]) {
        settings["Stripped steel"] ??= settings["Carbon fiber"];
        delete settings["Carbon fiber"];
      }
    }
    delete saved.bike;
    delete saved.year;
  }
  return { past: [], now: { ...initial, ...saved }, future: [] };
}
function historyReducer(h, { type, patch }) {
  const { past, now, future } = h;
  if (type === "identity") return { ...h, now: { ...now, ...patch } };
  if (type === "load")
    return { past: [...past.slice(-79), now], now: patch, future: [] };
  if (type === "undo")
    return {
      past: past.slice(0, -1),
      now: past.at(-1),
      future: [now, ...future],
    };
  if (type === "redo")
    return { past: [...past, now], now: future[0], future: future.slice(1) };
  if (
    (patch.shape !== undefined && patch.shape !== now.shape) ||
    (patch.placement && patch.placement !== now.placement)
  ) {
    patch = { sections: null, sectionBase: null, ...patch };
    if (now.sectionBase && patch.width === undefined) {
      patch.width = now.sectionBase.width;
      patch.length = now.sectionBase.length;
    }
  }
  if (patch.sections && !patch.sectionBase && !now.sections)
    patch = { ...patch, sectionBase: { width: now.width, length: now.length } };
  if (patch.thickness !== undefined)
    patch = {
      ...patch,
      bridgeThickness: Math.min(
        now.bridgeThickness,
        Math.floor(patch.thickness * 6) / 10,
      ),
    };
  const updated = { ...now, ...patch };
  if (type === "preview")
    return { ...h, now: updated, before: h.before || now };
  const prev = h.before || now;
  if (JSON.stringify(prev) === JSON.stringify(updated))
    return { past, now: updated, future };
  return { past: [...past.slice(-79), prev], now: updated, future: [] };
}
function Field({ prefix = "", label, value, min, max, step = 1, change }) {
  const [draft, setDraft] = useState(null);
  const props = { min, max, step };
  return (
    <div className="row">
      <span>{t(label)}</span>
      <input
        {...props}
        type="range"
        aria-label={prefix + label + " range"}
        value={value}
        style={{ "--progress": (100 * (value - min)) / (max - min) + "%" }}
        onChange={(e) => change(+e.target.value, false)}
        onPointerUp={() => change(value, true)}
        onKeyUp={() => change(value, true)}
        onBlur={() => change(value, true)}
      />
      <input
        {...props}
        type="number"
        aria-label={prefix + label + " number"}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.target.blur();
        }}
        onBlur={() => {
          if (draft)
            change(
              Math.max(
                min,
                Math.min(
                  max,
                  Number((Math.round(+draft / step) * step).toFixed(3)),
                ),
              ),
              true,
            );
          setDraft(null);
        }}
      />
    </div>
  );
}
function Modal({ title, action, children, close, apply }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply(Object.fromEntries(new FormData(e.target)));
          close();
        }}
      >
        <div className="line">
          <h2>{title}</h2>
          <button type="button" onClick={close} aria-label={t("Close")}>
            <X />
          </button>
        </div>
        <div id="fields">{children}</div>
        <button id="confirm" className="primary">
          {t(action)}
        </button>
      </form>
    </dialog>
  );
}
function Relief({ kind, s, change }) {
  const mode = kind + "Mode",
    amount = kind + "Amount",
    engraved = s[mode] === "Engraved";
  return (
    <div className="relief">
      <div className="locations">
        {["Raised", "Engraved"].map((v) => (
          <button
            key={v}
            aria-label={kind + " " + v}
            aria-pressed={s[mode] === v}
            className={s[mode] === v ? "active" : ""}
            onClick={() => change({ [mode]: v })}
          >
            {t(v)}
          </button>
        ))}
      </div>
      <Field
        label={engraved ? "Depth" : "Height"}
        prefix={kind + " "}
        value={s[amount]}
        min={0.1}
        max={1.5}
        step={0.1}
        change={(v, done) => change({ [amount]: v }, done)}
      />
      <small>{t("Millimeters from the pad face")}</small>
    </div>
  );
}
function SectionControls({ s, change }) {
  const [active, setActive] = useState(0);
  const { rows } = sectionLayout(s);
  const current = rows[active];
  const update = (key, v, done) => {
    const sections = rows.map(({ width, length, gap }) => ({
      width,
      length,
      gap,
    }));
    sections[active][key] = v;
    change(adjustSections(s, sections), done);
  };
  const controls = [
    ["width", "Width", 25, 180],
    [
      "length",
      "Length",
      Math.min(16, Math.floor(current.length)),
      Math.max(100, Math.ceil(current.length)),
    ],
  ];
  if (active) controls.push(["gap", "Gap above", 1, 30]);
  return (
    <details className="sections">
      <summary>{t("Individual sections")}</summary>
      <div className="locations">
        {rows.map((row, i) => (
          <button
            key={i}
            className={i === active ? "active" : ""}
            aria-pressed={i === active}
            onClick={() => setActive(i)}
          >
            {t("Part")} {i + 1}
          </button>
        ))}
      </div>
      {controls.map(([key, label, min, max]) => (
        <Field
          key={active + key}
          prefix={"Part " + (active + 1) + " "}
          label={label}
          min={min}
          max={max}
          step={0.5}
          value={+current[key].toFixed(2)}
          change={(v, done) => update(key, v, done)}
        />
      ))}
      <p className="credit">
        {t(
          "Parts run from top to bottom. Gap above is the smallest vertical clearance in mm. Overall size updates automatically.",
        )}
      </p>
      <div className="line">
        <b>
          {+s.width.toFixed(1)} × {+s.length.toFixed(1)} mm
        </b>
        <button
          type="button"
          disabled={!s.sections}
          onClick={() =>
            change({
              sections: null,
              width: s.sectionBase.width,
              length: s.sectionBase.length,
            })
          }
        >
          {t("Reset parts")}
        </button>
      </div>
    </details>
  );
}

export default function App({ lang, toggleLanguage, navigate, requestedBike }) {
  const [history, dispatch] = useReducer(historyReducer, null, restore),
    s = history.now;

  const side = s.placement !== "Center";
  const preset = adventure[s.shape - firstAdventure];
  const estimates = preset?.estimates;
  const padType = side ? "side" : "center";
  const segmented = !side && panels(s.shape).length > 1;
  const [scans, setScans] = useState(() =>
    JSON.parse(localStorage.getItem("padforge-scans") || "[]"),
  );
  const spec = scans.find((scan) => scan.id === s.scanId);
  const curved = !!spec || !!(s.dropX || s.dropY);
  const [view, setView] = useState(spec ? "Tank" : "Pad"),
    [zoom, setZoom] = useState(1),
    [status, message] = useState(""),
    [modal, open] = useState(""),
    [wide, expand] = useState(false),
    [toast, tell] = useState(""),
    [busy, setBusy] = useState(false);
  const [thumb, thumbnail] = useState(null);
  const host = useRef(),
    preview = useRef(),
    timer = useRef();
  const change = (patch, done = true) =>
    dispatch({ type: done ? "commit" : "preview", patch });
  const notice = (text) => {
    tell(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 3000);
  };
  function switchView(v) {
    setView(v);
    preview.current.view(v);
  }
  useEffect(() => {
    preview.current = createPreview(
      host.current,
      message,
      change,
      setZoom,
      thumbnail,
    );
    const key = (e) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", key);
    return () => {
      preview.current.destroy();
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    preview.current.update(s, spec);
  }, [s]);
  // Capture the previous single-save format once, after its first render.
  useEffect(() => {
    if (s.libraryId === "legacy" && !readLibrary()[0]?.image) {
      try {
        storeLibrary([{ design: s, image: snapshot() }]);
      } catch {
        notice(t("Browser storage full. Delete a saved design to free space."));
      }
    }
  }, []);
  useEffect(() => {
    switchView(spec ? "Tank" : "Pad");
  }, [spec]);
  async function addScan({ file, title }) {
    if (!title.trim()) return notice(t("Enter a scan name."));
    if (scans.some((m) => m.name === title.trim() + " · tank scan"))
      return notice(t("Choose a different name for this scan."));
    try {
      const scan = await registerScan(file, title);
      const next = [scan, ...scans];
      localStorage.setItem("padforge-scans", JSON.stringify(next));
      setScans(next);
      change({ ...origin, scanId: scan.id });
    } catch (error) {
      notice(error.message);
    }
  }
  const snapshot = () => makeThumbnail(s, preview.current.footprint());
  const identity = (patch) => dispatch({ type: "identity", patch });
  function loadSaved(design) {
    dispatch({ type: "load", patch: { ...initial, ...design } });
    close();
    notice(t("Design loaded. Undo to return to your edits."));
  }
  function save() {
    const entries = readLibrary();
    const libraryId = s.libraryId ?? crypto.randomUUID();
    if (nameTaken(entries, s.name, libraryId)) return open("saveAs");
    const entry = { design: { ...s, libraryId }, image: snapshot() };
    try {
      storeLibrary([
        entry,
        ...entries.filter((item) => item.design.libraryId !== libraryId),
      ]);
    } catch {
      return notice(
        t("Browser storage full. Delete a saved design to free space."),
      );
    }
    identity({ libraryId });
    notice(t("Design saved in this browser"));
  }
  async function download(pdf = false) {
    setBusy(true);
    try {
      const footprint = pdf && preview.current.footprint();
      const blob = pdf
          ? await (await import("./fitPdf")).fitPdf(s, footprint)
          : await exportPad(preview.current.current()),
        a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        s.name +
        "-" +
        s.placement +
        (segmented ? (s.connected ? "-connected" : "-separate") : "") +
        (pdf ? "-A4-1to1.pdf" : curved ? "-curved.stl" : "-flat.stl");
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch (e) {
      console.error(e);
      notice((pdf ? "PDF" : "STL") + " export failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  const settings = patternSettings(s);
  function setPattern(patch, done = true) {
    change(
      {
        patterns: { ...s.patterns, [s.finish]: { ...settings, ...patch } },
        customPatterns: {
          ...s.customPatterns,
          [s.finish]: { ...settings, ...patch },
        },
      },
      done,
    );
  }
  function densityPresets(finish) {
    const [size, spacing] = patterns[finish];
    return [
      ["Sparse", size * 1.5, 2],
      ["Standard", size, spacing],
      ["Dense", Math.max(3, Math.round(size * 7) / 10), 0.4],
      ["Extra dense", finish === "Rubber grain" ? 2 : 2.6, 0.3],
    ];
  }
  const densityOptions = patterns[s.finish] && densityPresets(s.finish);
  function applyDensity(name) {
    if (name === "Custom") return setPattern(s.customPatterns[s.finish]);
    const next = {};
    for (const finish of Object.keys(patterns)) {
      const [, size, spacing] = densityPresets(finish).find(
        ([label]) => label === name,
      );
      next[finish] = { size, spacing };
    }
    change({ patterns: next });
  }
  const field = ([key, label, min, max, step]) => (
    <Field
      key={key}
      prefix={key === "bridgeWidth" ? "Bridge " : ""}
      label={label}
      min={min}
      max={max}
      step={step}
      value={+s[key].toFixed(2)}
      change={(v, done) => {
        if (segmented && s.sections && ["width", "length"].includes(key)) {
          const ratio = v / s[key];
          const sections = s.sections.map((p) =>
            key === "width"
              ? { ...p, width: p.width * ratio }
              : { ...p, length: p.length * ratio, gap: p.gap * ratio },
          );
          change(adjustSections(s, sections), done);
        } else change({ [key]: v }, done);
      }}
    />
  );
  const bike = motorcycles.find((item) => item.reference === preset?.reference);
  useEffect(() => {
    if (!requestedBike) return;
    if (requestedBike === bike) return;
    const template = adventure[requestedBike.shape - firstAdventure];
    // Load a separate draft so Save cannot replace another bike's design.
    dispatch({
      type: "load",
      patch: {
        ...initial,
        name: requestedBike.reference,
        shape: requestedBike.shape,
        color: template.color,
        finish: template.finish ?? "Rubber grain",
        ...template.estimates.center,
      },
    });
  }, [requestedBike]);

  function selectPart(shape) {
    if (shape === s.shape) return;
    const part = adventure[shape - firstAdventure];
    change({
      shape,
      otherPad: null,
      sections: null,
      sectionBase: null,
      ...(part
        ? {
            color: part.color,
            finish: part.finish ?? "Rubber grain",
            ...(part.rightOnly && { placement: "Right" }),
            ...part.estimates[padType],
          }
        : {
            width: side
              ? (spec?.side?.[0] ?? 160)
              : (spec?.width ?? initial.width),
            length: side
              ? (spec?.side?.[1] ?? 94)
              : (spec?.length ?? initial.length),
          }),
    });
  }
  const close = () => open("");
  return (
    <>
      <header>
        <a
          className="builder-home"
          href="/"
          onClick={navigate}
          aria-label={lang === "en" ? "Home" : "Αρχική"}
        >
          <strong>
            <img src="/logo.svg" width="37" height="32" alt="" />
            TankPadCreator
          </strong>
        </a>
        <button id="titleBtn" onClick={() => open("name")}>
          {s.name === initial.name ? t(s.name) : s.name}
          <Pencil />
        </button>
        <div className="space" />
        <button
          id="language"
          title={lang === "en" ? "Ελληνικά" : "English"}
          onClick={toggleLanguage}
        >
          {lang === "en" ? "EL" : "EN"}
        </button>
        <a
          className="github-link"
          href="https://github.com/AnastasiosF/TankPadCreator"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View source and star TankPadCreator on GitHub (opens in a new tab)"
          title="View source and star TankPadCreator on GitHub"
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
        </a>
        <button
          id="fitPdf"
          disabled={busy || !!status || !!(spec && !thumb)}
          onClick={() => open("pdf")}
          title={t("Print a 1:1 A4 fit template")}
          aria-label={t("Export A4 PDF")}
        >
          <Printer /> PDF
        </button>
        <button
          id="load"
          onClick={() => open("library")}
          title={t("Design library")}
          aria-label={t("Design library")}
        >
          <FolderOpen />
          {t("Library")}
        </button>
        <button
          id="save"
          onClick={save}
          aria-label={t("Save")}
          title={t("Save")}
        >
          <Save />
          {t("Save")}
        </button>
        <button
          className="primary"
          id="export"
          disabled={busy || !!status || !!(spec && !thumb)}
          onClick={() => open("export")}
        >
          <Download />
          {t("Export STL")}
        </button>
      </header>
      <main>
        <section id="stage" className={wide ? "wide" : ""}>
          <div id="viewer" ref={host} />
          <div className="float views">
            {[
              ...(spec ? [["Tank", Focus]] : []),
              ["Pad", Box],
              ["Top", Focus],
            ].map(([v, Icon]) => (
              <button
                key={v}

                className={view === v ? "selected" : ""}
                onClick={() => switchView(v)}
              >
                <Icon />
                {t(v)}
              </button>
            ))}
          </div>
          {preset?.rightOnly && side && (
            <button
              id="editBolts"
              className="float"
              onClick={() => open("bolts")}
            >
              <Focus />
              {t("Bolt cutouts")}
            </button>
          )}
          <div className="float history">
            <button
              title={t("Undo")}
              disabled={!history.past.length}
              onClick={() => dispatch({ type: "undo" })}
            >
              <Undo2 />
            </button>
            <button
              title={t("Redo")}
              disabled={!history.future.length}
              onClick={() => dispatch({ type: "redo" })}
            >
              <Redo2 />
            </button>
            <button
              title={t("Reset design")}
              onClick={() => {
                change({ ...initial, name: s.name, scanId: s.scanId });
                switchView(spec ? "Tank" : "Pad");
              }}
            >
              <RotateCcw />
            </button>
          </div>
          {(s.text || s.logo) && (
            <button className="float editArt" onClick={() => open("art")}>
              <Pencil />
              {t("Edit artwork")}
            </button>
          )}
          {status && <div className="loading">{t(status)}</div>}
          <div className="float zoom">
            <button
              title={t("Zoom out")}
              onClick={() => preview.current.zoomBy(-0.1)}
            >
              <Minus />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button
              title={t("Zoom in")}
              onClick={() => preview.current.zoomBy(0.1)}
            >
              <Plus />
            </button>
            <button title={t("Fit to view")} onClick={() => switchView(view)}>
              <Scan />
            </button>
          </div>
          <div id="hint">
            <Mouse />
            {view === "Tank"
              ? t("Drag pad to move · Drag tank to orbit")
              : t("Drag to orbit")}{" "}
            {t("· Scroll to zoom")}
          </div>
          <button
            className="float expand"
            title={t("Toggle full preview")}
            onClick={() => expand(!wide)}
          >
            <Maximize2 />
          </button>
        </section>
        <aside>
          <article>
            <label className="bike-picker">
              {t("Motorcycle")}
              <select
                id="motorcycle"
                value={bike?.reference ?? ""}
                onChange={(e) => {
                  const next = motorcycles.find(
                    (item) => item.reference === e.target.value,
                  );
                  selectPart(next?.shape ?? 0);
                }}
              >
                <option value="">{t("Universal shapes")}</option>
                {motorcycles.map(({ reference }) => (
                  <option key={reference} value={reference}>
                    {reference}
                  </option>
                ))}
              </select>
            </label>
            <h2>{t("Pad location")}</h2>
            <div className="locations">
              {["Center", "Left", "Right", "Pair"].map((location) => (
                <button
                  key={location}
                  className={s.placement === location ? "active" : ""}
                  aria-pressed={s.placement === location}
                  onClick={() => {
                    if (location === s.placement) return;
                    const dimensions =
                      location === "Center"
                        ? [spec?.width || 120, spec?.length || 180]
                        : spec?.side || [160, 94];
                    change({
                      placement: location,
                      ...(preset?.sideOnly &&
                        (location === "Center" || preset.rightOnly) && {
                          shape: bike.shape,
                          ...adventure[bike.shape - firstAdventure].estimates[
                            location === "Center" ? "center" : "side"
                          ],
                          otherPad: null,
                        }),
                      ...(location === "Center" || !side
                        ? {
                            ...origin,
                            ...curveDefaults,
                            width: dimensions[0],
                            length: dimensions[1],
                            ...(estimates && {
                              otherPad: {
                                width: s.width,
                                length: s.length,
                                thickness: s.thickness,
                                textureHeight: s.textureHeight,
                                sections: s.sections,
                                sectionBase: s.sectionBase,
                              },
                              ...((preset?.sideOnly ? null : s.otherPad) ??
                                estimates[side ? "center" : "side"]),
                            }),
                          }
                        : {}),
                    });
                  }}
                >
                  {t(location)}
                </button>
              ))}
            </div>
            {!bike && (
              <>
                <h2>{t(side ? "Side grip shape" : "Pad shape")}</h2>
                <div id="shapes">
                  {[
                    "Sport",
                    "Touring",
                    "Classic",
                    "Shield",
                    "Rally",
                    "Arrow",
                  ].map((name, i) => (
                    <button
                      key={name}
                      className={s.shape === i ? "active" : ""}
                      onClick={() => change({ shape: i })}
                    >
                      {side ? (
                        <svg viewBox="-85 -50 170 100" style={{ width: 68 }}>
                          <polygon
                            points={sideOutline(i)
                              .map((a) => a.join(","))
                              .join(" ")}
                          />
                        </svg>
                      ) : (
                        <svg viewBox="-62 -1 124 186">
                          {s.connected && i !== 3 && (
                            <rect
                              x={(-60 * s.bridgeWidth) / s.width}
                              y="34"
                              width={(120 * s.bridgeWidth) / s.width}
                              height="132"
                            />
                          )}
                          {panels(i).map((p, j) => (
                            <polygon
                              key={j}
                              points={p.map((a) => a.join(",")).join(" ")}
                            />
                          ))}
                        </svg>
                      )}
                      {t(name)}
                    </button>
                  ))}
                </div>
              </>
            )}
            {bike && (
              <div className="adv">
                {!side && bike.parts.length > 1 && (
                  <p>
                    {t(
                      "Choose Left, Right or Pair to see side panels, tank grips and trim.",
                    )}
                  </p>
                )}
                {(side
                  ? ["Tank grips", "Side panels", "Heel guard"]
                  : ["Center protector"]
                ).map((area) => {
                  const parts = bike.parts.filter((part) =>
                    side
                      ? (part.area ?? "Tank grips") === area
                      : !part.sideOnly,
                  );
                  if (!parts.length) return null;
                  return (
                    <div key={area} className="part-group">
                      <h2>{t(area)}</h2>
                      {parts.map((part) => {
                        const { name, center, sides, color, estimates } = part;
                        const shape = firstAdventure + adventure.indexOf(part);
                        return (
                          <button
                            key={name}
                            aria-pressed={s.shape === shape}
                            style={{ "--stripe": color }}
                            onClick={() => selectPart(shape)}
                          >
                            <svg
                              aria-hidden="true"
                              viewBox={
                                side ? "-85 -50 170 100" : "-62 -1 124 186"
                              }
                            >
                              {part.rightOnly && (
                                <mask id="heel-sample">
                                  <rect
                                    x="-85"
                                    y="-50"
                                    width="170"
                                    height="100"
                                    fill="white"
                                  />
                                  {defaultBolts.map(({ x, y, diameter }, i) => (
                                    <ellipse
                                      key={i}
                                      cx={x * 158}
                                      cy={y * 84}
                                      rx={(diameter * 79) / 155}
                                      ry={(diameter * 42) / 135}
                                      fill="black"
                                    />
                                  ))}
                                </mask>
                              )}
                              <g
                                mask={
                                  part.rightOnly
                                    ? "url(#heel-sample)"
                                    : undefined
                                }
                              >
                                {(side ? sides : center).map((points, i) => (
                                  <polygon key={i} points={points.join(" ")} />
                                ))}
                              </g>
                            </svg>
                            <span>
                              {t(name)}
                              <small>
                                {part.rightOnly && t("Right only") + " · "}
                                {estimates[padType].width} ×{" "}
                                {estimates[padType].length} mm {t("est.")}
                              </small>
                            </span>
                            {s.shape === shape && (
                              <span aria-hidden="true">✓</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
                {side && s.shape === firstAdventure && (
                  <p>
                    {t("Upper and lower grips ·")}{" "}
                    {s.placement === "Pair" ? 4 : 2} {t("pieces per STL")}
                  </p>
                )}
              </div>
            )}
            {estimates && (
              <div className="credit">
                {t("Size reference ·")}{" "}
                {t(adventure[s.shape - firstAdventure].sizing[side ? 1 : 0])}.{" "}
                {t("Estimated fit only. Check your tank before printing.")}
                <div className="locations">
                  <button
                    onClick={() =>
                      document
                        .getElementById("dimensions")
                        .scrollIntoView({ block: "start" })
                    }
                  >
                    {t("Edit dimensions")}
                  </button>
                  <button
                    onClick={() =>
                      change({
                        ...estimates[padType],
                        ...(preset.rightOnly && { bolts: null }),
                        sections: null,
                        sectionBase: null,
                      })
                    }
                  >
                    {t("Reset estimates")}
                  </button>
                </div>
              </div>
            )}
            {segmented ? (
              <div style={{ marginTop: 16 }}>
                <div className="locations" style={{ marginBottom: 8 }}>
                  {["Separate", "Connected"].map((label, i) => (
                    <button
                      key={label}
                      aria-pressed={s.connected === !!i}
                      className={s.connected === !!i ? "active" : ""}
                      onClick={() => change({ connected: !!i })}
                    >
                      {t(label)}
                    </button>
                  ))}
                </div>
                {s.connected && (
                  <>
                    {field(["bridgeWidth", "Width", 8, 32])}
                    <Field
                      prefix="Bridge "
                      label="Thickness"
                      min={0.5}
                      max={Math.floor(s.thickness * 6) / 10}
                      step={0.1}
                      value={s.bridgeThickness}
                      change={(v, done) => change({ bridgeThickness: v }, done)}
                    />
                  </>
                )}
                <p className="credit">
                  {s.connected
                    ? t(
                        "Bridge dimensions in mm. Thickness is limited to 60% of the pad thickness.",
                      )
                    : panels(s.shape).length +
                      t(" separate pieces in one STL.")}
                </p>
                <SectionControls key={s.shape} s={s} change={change} />
              </div>
            ) : (
              !side && (
                <p className="credit">
                  {t("This design is already one continuous piece.")}
                </p>
              )
            )}
          </article>
          <article>
            <h2>{t("Custom logo")}</h2>
            <label className="upload">
              {t(s.logo ? "Replace logo" : "Upload logo")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={async (e) => {
                  const file = e.target.files[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const logo = await traceLogo(file);
                    change({ logo, logoPose: null });
                    open("art");
                  } catch (error) {
                    notice(error.message);
                  }
                }}
              />
            </label>
            {s.logo && (
              <div className="line">
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                  {s.logo.name}
                </span>
                <button
                  aria-label={t("Remove logo")}
                  onClick={() => change({ logo: null, logoPose: null })}
                >
                  <X />
                </button>
              </div>
            )}
            <p className="credit">
              {t(
                "PNG, SVG, WebP or JPG · 5 MB max. Use a transparent background or dark artwork on white.",
              )}
            </p>
            {s.logo && <Relief kind="logo" s={s} change={change} />}
          </article>
          <article>
            <h2>{t("Text")}</h2>
            <label>
              {t("Font")}
              <select
                aria-label={t("Font")}
                value={s.font}
                style={{ fontFamily: "Pad " + s.font }}
                onChange={(e) => {
                  if (!supported(s.text, e.target.value))
                    return notice(
                      t(
                        "Choose a font that supports all letters in your text.",
                      ),
                    );
                  change({ font: e.target.value });
                }}
              >
                {fontNames.map((name) => (
                  <option key={name} style={{ fontFamily: "Pad " + name }}>
                    {t(name)}
                  </option>
                ))}
              </select>
            </label>
            <form
              key={s.text}
              className="lettering"
              onSubmit={(e) => {
                e.preventDefault();
                const text = e.currentTarget.elements.labelText.value.trim();
                if (
                  /\p{Script=Greek}/u.test(text) &&
                  supported(text, "DejaVu Sans")
                )
                  return change({ text, font: "DejaVu Sans", textPose: null });
                if (!supported(text, s.font))
                  return notice(
                    t("This font does not include one of these characters."),
                  );
                change({ text, textPose: null });
              }}
            >
              <input
                aria-label={t("Pad text")}
                style={{ fontFamily: "Pad " + s.font }}
                name="labelText"
                maxLength={14}
                placeholder={t("Your name or number")}
                defaultValue={s.text}
              />
              <button>{t("Apply")}</button>
              {s.text && (
                <button
                  type="button"
                  aria-label={t("Remove text")}
                  onClick={() => change({ text: "" })}
                >
                  <X />
                </button>
              )}
            </form>
            {s.text && <Relief kind="text" s={s} change={change} />}
            {(s.text || s.logo) && (
              <button
                className="import"
                style={{ marginTop: 10 }}
                onClick={() => open("art")}
              >
                {t("Move, resize & rotate")}
              </button>
            )}
            <p className="credit">
              {t(
                "Up to 14 characters. Engraving cuts through any overlapping raised artwork.",
              )}
            </p>
          </article>
          <article>
            <h2 id="dimensions">
              {t("Dimensions")} <small>mm</small>
            </h2>
            {[
              [
                "width",
                side ? "Length" : "Width",
                Math.min(70, Math.floor(s.width)),
                side ? 300 : 180,
              ],
              [
                "length",
                side ? "Height" : "Length",
                side
                  ? Math.min(preset?.minHeight ?? 40, Math.floor(s.length))
                  : Math.min(110, Math.floor(s.length)),
                side ? 135 : Math.max(250, Math.ceil(s.length)),
              ],
              ["thickness", "Thickness", 2, 8, 0.5],
            ].map(field)}
          </article>
          <article>
            <h2>{t("Tank surface")}</h2>
            {scans.length > 0 && (
              <label>
                {t("Surface source")}
                <select
                  aria-label={t("Surface source")}
                  value={s.scanId || ""}
                  onChange={(e) =>
                    change({ ...origin, scanId: e.target.value || null })
                  }
                >
                  <option value="">{t("Manual curvature")}</option>
                  {scans.map((scan) => (
                    <option key={scan.id} value={scan.id}>
                      {scan.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {thumb && <img width="100" alt="Imported tank" src={thumb} />}
            <button className="import" onClick={() => open("scan")}>
              {t("Import a tank STL")}
            </button>
          </article>
          {!spec && (
            <article>
              <h2>
                {t("Tank curvature")} <small>mm</small>
              </h2>
              <p className="credit">
                {t(
                  "Measure the drop from the center tangent to each edge at the chosen dimensions. Enter 0 for a flat axis.",
                )}
              </p>
              {[
                ["dropX", "Horizontal", -25, 35, 0.5],
                ["dropY", "Vertical", -25, 35, 0.5],
              ].map(field)}
              <p className="credit">
                {t(
                  "Symmetric approximation. Import a tank scan for a surface match.",
                )}
              </p>
            </article>
          )}
          {spec && (
            <article>
              <div className="line">
                <h2>{t("Tank placement")}</h2>
                <button
                  className="center"
                  onClick={() => {
                    change(origin);
                    switchView("Tank");
                  }}
                >
                  {t("Center pad")}
                </button>
              </div>
              {[
                ["x", side ? "Forward" : "Across", -35, 35],
                ["y", side ? "Up" : "Along", -20, 20],
                ["rotation", "Angle °", -30, 30],
              ].map(field)}
              <div className="credit">
                {t("Offsets in mm · Preview fit is approximate.")}
              </div>
            </article>
          )}
          <article>
            <h2>{t("Surface texture & appearance")}</h2>
            <label>
              {t("Surface finish")}
              <select
                value={s.finish}
                onChange={(e) => change({ finish: e.target.value })}
              >
                {Object.keys(patterns).map((name) => (
                  <option key={name} value={name}>
                    {t(name)}
                  </option>
                ))}
                <option value="Matte">{t("Matte")}</option>
              </select>
            </label>
            {densityOptions && (
              <>
                <label>
                  {t("Pattern density")}
                  <select
                    value={
                      densityOptions.find(
                        ([, size, spacing]) =>
                          settings.size === size &&
                          settings.spacing === spacing,
                      )?.[0] ?? "Custom"
                    }
                    onChange={(e) => applyDensity(e.target.value)}
                  >
                    {densityOptions.map(([name]) => (
                      <option key={name} value={name}>
                        {t(name)}
                      </option>
                    ))}
                    <option
                      value="Custom"
                      disabled={!s.customPatterns?.[s.finish]}
                    >
                      {t("Custom")}
                    </option>
                  </select>
                </label>
                {["size", "spacing"].map((key) => (
                  <Field
                    key={s.finish + key}
                    prefix="Pattern "
                    label={key === "size" ? "Size" : "Spacing"}
                    min={
                      key === "size"
                        ? s.finish === "Rubber grain"
                          ? 2
                          : 2.6
                        : 0.3
                    }
                    max={key === "size" ? 16 : 8}
                    step={0.1}
                    value={settings[key]}
                    change={(v, done) => setPattern({ [key]: v }, done)}
                  />
                ))}
                {field(["textureHeight", "Texture height", 0, 1.5, 0.1])}
                <p className="credit">
                  {t(
                    "All values in mm. Density presets apply to all finishes. Custom values are saved per finish. Large motifs may not fit narrow areas.",
                  )}
                </p>
              </>
            )}
            <p className="credit">
              {s.finish === "Matte" || !s.textureHeight
                ? t("Smooth face. No added texture.")
                : t(
                    "Raised texture in mm above the pad face. Included in the STL. Set to 0 for a smooth face.",
                  )}
            </p>
            <div className="line">
              {t("Accent color")}
              <span id="colorName">
                {Object.keys(palette).find((k) => palette[k] === s.color)}
              </span>
            </div>
            <div id="colors">
              {Object.entries(palette).map(([name, color]) => (
                <button
                  key={name}
                  title={name}
                  className={s.color === color ? "active" : ""}
                  style={{
                    background: color,
                    "--swatch": name === "White" ? "#aaa" : color,
                    color: name === "White" ? "#222" : "white",
                  }}
                  onClick={() => change({ color })}
                >
                  {s.color === color && <Check />}
                </button>
              ))}
            </div>
          </article>
        </aside>
      </main>
      {(modal === "library" || modal === "saveAs") && (
        <DesignLibrary
          conflict={modal === "saveAs"}
          current={s}
          snapshot={snapshot}
          load={loadSaved}
          rename={identity}
          close={close}
        />
      )}
      {modal === "bolts" && (
        <BoltEditor
          s={s}
          stock={preview.current.stock()}
          close={close}
          Field={Field}
          apply={(bolts) => {
            change({ bolts });
            close();
            switchView("Top");
          }}
        />
      )}
      {modal === "pdf" && (
        <Modal
          title={t("A4 fit template")}
          action="Download PDF"
          close={close}
          apply={() => download(true)}
        >
          <b>
            {t(s.placement)} · {+s.width.toFixed(2)} × {+s.length.toFixed(2)} mm
            {side ? t(" per grip") : ""}
          </b>
          <p>
            {t("Print on A4 at")} <b>{t("100% / Actual size")}</b>
            {t(
              ". Turn off Fit to page and check the 50 mm scale before cutting.",
            )}
          </p>
          <p>
            {(s.text || s.logo) &&
              t("Black marks are raised. Gray marks are engraved. ")}
            {s.placement === "Pair" &&
              t("Left and right grips print on separate sheets. ")}
            {t(
              "Oversized outlines span sheets. Align the red crosses with 10 mm overlap.",
            )}
          </p>
          <p>
            {t(
              "Blue-gray areas show the surface pattern at actual size. The flat template cannot show relief height or tank curvature.",
            )}
          </p>
        </Modal>
      )}
      {modal === "scan" && (
        <Modal
          key="scan"
          title={t("Import a tank scan")}
          action="Use this tank"
          close={close}
          apply={addScan}
        >
          <label>
            {t("Scan name")}
            <input
              name="title"
              placeholder={t("My tank scan")}
              required
              maxLength={70}
            />
          </label>
          <label>
            {t("Tank only · STL up to 50 MB")}
            <input name="file" type="file" accept=".stl" required />
          </label>
          {t(
            "Use a full tank in millimeters, Z up and +Y toward the handlebars. Your scan supplies the geometry and stays in this browser.",
          )}
        </Modal>
      )}
      {modal === "name" && (
        <Modal
          title={t("Rename design")}
          action="Rename"
          close={close}
          apply={(data) => change({ name: data.name.trim() || initial.name })}
        >
          <input
            name="name"
            required
            maxLength={45}
            defaultValue={s.name === initial.name ? t(s.name) : s.name}
          />
        </Modal>
      )}
      {modal === "export" && (
        <Modal
          title={t("Export STL")}
          action="Download STL"
          close={close}
          apply={() => download()}
        >
          <b>
            {s.name === initial.name ? t(s.name) : s.name} · {t(s.placement)}
          </b>
          <p>
            {+s.width.toFixed(2)} × {+s.length.toFixed(2)} × {s.thickness} mm{" "}
            {side
              ? t("(length × height × thickness)")
              : t("(width × length × thickness)")}
          </p>
          {segmented && (
            <p>
              {s.connected
                ? t("One connected pad · ") +
                  s.bridgeWidth +
                  " × " +
                  s.bridgeThickness +
                  t(" mm bridge")
                : panels(s.shape).length + t(" separate pieces")}
            </p>
          )}
          {curved ? (
            <>
              <b>{t("Curved STL")}</b>
              <p>
                {s.placement === "Pair"
                  ? t(
                      "Both side grips in one file. Separate them in the slicer or export Left and Right individually.",
                    )
                  : side
                    ? t(s.placement) + t(" grip.")
                    : t("Center pad.")}{" "}
                {spec
                  ? t(
                      "Each piece follows the imported tank at your chosen position and angle.",
                    )
                  : t("The STL uses your manual edge drops.")}{" "}
                {t(
                  "Dimensions above describe the pad before bending. Check slicer orientation and supports.",
                )}
              </p>
            </>
          ) : (
            <b>
              {t("Flat STL ·")} {t(s.placement)} {t("· No curvature entered.")}
            </b>
          )}
          {s.text && (
            <p>
              {t("Text ·")} {s.font} · {t(s.textMode)} {s.textAmount} mm
            </p>
          )}
          {s.logo && (
            <p>
              {t("Logo ·")} {t(s.logoMode)} {s.logoAmount} mm
            </p>
          )}
          <p>
            {s.finish !== "Matte" && s.textureHeight > 0 && (
              <>
                {t(s.finish)} · {settings.size} {t("mm size ·")}{" "}
                {settings.spacing} {t("mm spacing · Raised texture")}{" "}
                {s.textureHeight} {t("mm above the face.")}{" "}
              </>
            )}
            {t(
              "Raised details may increase overall thickness. Colors are preview only.",
            )}
          </p>
          <p>
            {t(
              "Check a test print on your actual tank before final fabrication.",
            )}
          </p>
        </Modal>
      )}
      {modal === "art" && (s.text || s.logo) && (
        <ArtworkEditor
          design={s}
          outlines={preview.current.outlines()}
          close={close}
          apply={change}
        />
      )}
      {toast && <div id="toast">{t(toast)}</div>}
    </>
  );
}
