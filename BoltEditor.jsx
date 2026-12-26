import React, { useRef, useState, useEffect } from "react";
import { boltCircles, defaultBolts } from "./bolts";
import { t } from "./locale";

const round = (v) => Math.round(v * 10) / 10;
const clamp = (v, min, max) => Math.max(min, Math.min(max, round(v)));

export function BoltEditor({ s, stock, apply, close, Field }) {
  const [values, setValues] = useState(s.bolts ?? defaultBolts);
  const [active, select] = useState(0);
  const dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  const drag = useRef(null);
  const svg = useRef(null);
  const circles = boltCircles({ ...s, bolts: values });
  const w = s.width,
    h = s.length;
  const outline = stock
    .map(
      (ring) =>
        ring.map(([x, y], i) => (i ? "L" : "M") + x + " " + -y).join(" ") + "Z",
    )
    .join(" ");
  const point = (e) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current.getScreenCTM().inverse(),
    );
  function start(e, index, resize) {
    e.preventDefault();
    select(index);
    svg.current.setPointerCapture(e.pointerId);
    drag.current = { index, resize, origin: point(e), circle: circles[index] };
  }
  function update(index, patch) {
    setValues((old) =>
      old.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    );
  }
  function move(e) {
    if (!drag.current) return;
    const { index, resize, origin, circle } = drag.current;
    const p = point(e);
    const dx = p.x - origin.x,
      dy = p.y - origin.y;
    if (resize) {
      update(index, { diameter: clamp(circle.diameter + 2 * dx, 8, 64) });
    } else {
      update(index, {
        x: clamp(circle.x + dx, -w / 2, w / 2) / w,
        y: clamp(circle.y + dy, -h / 2, h / 2) / h,
      });
    }
  }
  const current = circles[active];
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="bolt-editor"
      aria-label={t("Bolt cutouts")}
    >
      <div className="line">
        <h2>{t("Bolt cutouts")}</h2>
        <button onClick={close}>{t("Cancel")}</button>
        <button className="primary" onClick={() => apply(values)}>
          {t("Apply")}
        </button>
      </div>
      <svg
        ref={svg}
        viewBox={[-w / 2 - 39, -h / 2 - 39, w + 78, h + 78].join(" ")}
        onPointerMove={move}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <defs>
          <mask
            id="bolt-mask"
            maskUnits="userSpaceOnUse"
            x={-w}
            y={-h}
            width={2 * w}
            height={2 * h}
          >
            <path fill="white" d={outline} />
            {circles.map(({ x, y, diameter }, i) => (
              <circle key={i} cx={x} cy={y} r={diameter / 2} fill="black" />
            ))}
          </mask>
        </defs>
        <path d={outline} fill="#303541" mask="url(#bolt-mask)" />
        {circles.map(({ x, y, diameter }, i) => (
          <g
            key={i}
            transform={`translate(${x},${y})`}
            fill={active === i ? "#db3524" : "#2365ab"}
          >
            <circle
              r={diameter / 2}
              fillOpacity=".08"
              stroke={active === i ? "#db3524" : "#2365ab"}
              strokeDasharray="2 1"
              strokeWidth=".7"
            />
            <g
              className="bolt-center"
              onPointerDown={(e) => start(e, i, false)}
            >
              <circle fill="transparent" r={Math.min(12, diameter / 3)} />
              <circle r={Math.min(6, diameter / 4)} />
              <text textAnchor="middle" y="1.7" fill="white" fontSize="5">
                {i + 1}
              </text>
            </g>
            <g
              className="bolt-size"
              transform={`translate(${diameter / 2},0)`}
              onPointerDown={(e) => start(e, i, true)}
            >
              <rect fill="transparent" x="-7" y="-11" width="16" height="22" />
              <rect x="-3" y="-5" width="6" height="10" rx="2" />
              <path stroke="white" strokeWidth=".7" d="M-1 -2V2 M1 -2V2" />
            </g>
          </g>
        ))}
      </svg>
      <div className="bolt-tools">
        <div className="locations">
          {[0, 1].map((i) => (
            <button
              key={i}
              className={active === i ? "active" : ""}
              onClick={() => select(i)}
            >
              {t("Bolt")} {i + 1}
            </button>
          ))}
          <button onClick={() => update(active, defaultBolts[active])}>
            {t("Reset")}
          </button>
        </div>
        <p>
          {t(
            "Drag a number to move. Drag its right handle to resize. X right, Y down from center (mm).",
          )}
        </p>
        {[
          ["x", "X", w],
          ["y", "Y", h],
          ["diameter", "Diameter", null],
        ].map(([key, label, span]) => (
          <Field
            key={active + key}
            prefix="Bolt "
            label={label}
            step={0.1}
            value={round(current[key])}
            min={span ? -span / 2 : 8}
            max={span ? span / 2 : 64}
            change={(v) => update(active, { [key]: span ? v / span : v })}
          />
        ))}
      </div>
    </dialog>
  );
}
