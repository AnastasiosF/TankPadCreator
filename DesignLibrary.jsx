import { adventure, firstAdventure } from "./adventure";
import React, { useEffect, useRef, useState } from "react";
import { Copy, Pencil, Trash2, FolderOpen, X, Plus } from "lucide-react";
import { t } from "./locale";

// One atomic write keeps the drawings and their thumbnails in sync.
export function readLibrary() {
  const saved = JSON.parse(localStorage.getItem("padforge") || "null");
  if (!saved) return [];
  return saved.designs ?? [{ design: { ...saved, libraryId: "legacy" } }];
}

export function storeLibrary(designs) {
  localStorage.setItem("padforge", JSON.stringify({ designs }));
}

export function thumbnail(s, { outline, relief, marks }) {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#eef0f3";
  ctx.fillRect(0, 0, 480, 270);
  const pair = s.placement === "Pair";
  const scale = Math.min(436 / s.width, 234 / (s.length * (pair ? 2.12 : 1)));
  function fill(rings, color) {
    ctx.beginPath();
    for (const ring of rings) {
      ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }
    ctx.fillStyle = color;
    ctx.fill("evenodd");
  }
  marks.forEach((items, i) => {
    const left = s.placement === "Left" || (pair && !i);
    ctx.save();
    ctx.translate(
      240,
      135 + (pair ? (i ? 1 : -1) * s.length * scale * 0.56 : 0),
    );
    ctx.scale(left ? -scale : scale, -scale);
    fill(outline, "#24272d");
    fill(relief[i], "#666c76");
    for (const engraved of [false, true])
      for (const item of items)
        if (item.engraved === engraved)
          fill(item.rings, engraved ? "#c5cad1" : s.color);
    ctx.restore();
  });
  return canvas.toDataURL("image/webp", 0.79);
}

const key = (name) => name.trim().normalize().toLowerCase();
export function nameTaken(entries, name, except) {
  return entries.some(
    ({ design }) =>
      design.libraryId !== except && key(design.name) === key(name),
  );
}

export function DesignLibrary({
  conflict,
  current,
  snapshot,
  close,
  load,
  rename,
}) {
  const ref = useRef();
  const [entries, setEntries] = useState(readLibrary);
  const [edit, setEdit] = useState(conflict ? { action: "Save as" } : null);
  const [error, setError] = useState(
    conflict ? t("Enter a unique design name.") : "",
  );
  useEffect(() => {
    ref.current.showModal();
  }, []);
  function start(action, entry) {
    setError("");
    setEdit(action ? { action, entry } : null);
  }
  function commit(next, after) {
    try {
      storeLibrary(next);
    } catch {
      setError(t("Browser storage full. Delete a saved design to free space."));
      return;
    }
    setEntries(next);
    start(null);
    after?.();
  }
  function submit(e) {
    e.preventDefault();
    const { action, entry } = edit;
    const source = entry?.design ?? current;
    if (action === "Delete") {
      commit(entries.filter((item) => item !== entry));
      return;
    }
    const name = e.currentTarget.elements.designName.value.trim();
    const renaming = action === "Rename";
    const libraryId = renaming ? source.libraryId : crypto.randomUUID();
    if (!name || nameTaken(entries, name, libraryId))
      return setError(t("Enter a unique design name."));
    const design = { ...source, name, libraryId };
    const updated = { design, image: entry?.image ?? snapshot() };
    if (renaming) {
      commit(
        entries.map((item) => (item === entry ? updated : item)),
        () => {
          if (current.libraryId === libraryId) rename({ name, libraryId });
        },
      );
    } else {
      commit(
        action === "Duplicate" ? [...entries, updated] : [updated, ...entries],
        () => {
          if (action === "Save as") {
            rename({ name, libraryId });
            close();
          }
        },
      );
    }
  }
  return (
    <dialog
      className="library"
      ref={ref}
      onCancel={close}
      aria-labelledby="library-title"
    >
      <div className="line">
        <h2 id="library-title">{t("Design library")}</h2>
        <button onClick={close} aria-label={t("Close")}>
          <X />
        </button>
      </div>
      {edit ? (
        <form onSubmit={submit}>
          <h3>{t(edit.action)}</h3>
          {edit.action === "Delete" ? (
            <p>
              {t("Permanently delete this saved design?")}{" "}
              <b>{edit.entry.design.name}</b>
            </p>
          ) : (
            <label>
              {t("Design name")}
              <input
                name="designName"
                required
                autoFocus
                maxLength={45}
                defaultValue={
                  edit.action === "Rename"
                    ? edit.entry.design.name
                    : edit.action === "Duplicate"
                      ? edit.entry.design.name.slice(0, 36) + " " + t("Copy")
                      : current.name
                }
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
          <div className="library-actions">
            <button type="button" onClick={() => start(null)}>
              {t("Cancel")}
            </button>
            <button className="primary">{t(edit.action)}</button>
          </div>
        </form>
      ) : (
        <>
          <p>
            {t(
              "Saved in this browser only. Save as creates a new design from the editor.",
            )}
          </p>
          <button className="primary" onClick={() => start("Save as")}>
            <Plus />
            {t("Save as")}
          </button>
          {!entries.length && <p>{t("No saved design in this browser.")}</p>}
          <div className="design-grid">
            {entries.map((entry) => {
              const { design: d, image } = entry;
              const part = adventure[d.shape - firstAdventure];
              return (
                <section key={d.libraryId}>
                  <img src={image} alt={d.name} />
                  <h3>{d.name === "Untitled design" ? t(d.name) : d.name}</h3>
                  <small>
                    {part && (
                      <>
                        {part.reference} · {t(part.name)}
                        <br />
                      </>
                    )}
                    {t(d.placement)} · {d.width} × {d.length} mm
                  </small>
                  <div className="library-actions">
                    <button
                      onClick={() =>
                        commit(
                          [entry, ...entries.filter((item) => item !== entry)],
                          () => load(d),
                        )
                      }
                    >
                      <FolderOpen />
                      {t("Load")}
                    </button>
                    {[
                      [Pencil, "Rename"],
                      [Copy, "Duplicate"],
                      [Trash2, "Delete"],
                    ].map(([Icon, action]) => (
                      <button
                        key={action}
                        title={t(action)}
                        aria-label={t(action)}
                        onClick={() => start(action, entry)}
                      >
                        <Icon />
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
