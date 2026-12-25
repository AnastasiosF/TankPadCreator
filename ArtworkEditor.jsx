import { t } from "./locale";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { layout } from "./artwork";
const path = (r) => "M" + r.map((p) => p.join(",")).join("L") + "Z";
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export default function ArtworkEditor({ design: s, outlines, close, apply }) {
  const ref = useRef(),
    svg = useRef(),
    drag = useRef();
  const items = useMemo(() => layout(s), [s]);
  const [key, select] = useState(items[0].key);
  const [poses, set] = useState(() =>
    Object.fromEntries(items.map((a) => [a.key, a.pose])),
  );
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const pose = poses[key],
    item = items.find((a) => a.key === key);
  const move = (patch) =>
    set((old) => ({ ...old, [key]: { ...old[key], ...patch } }));
  const W = s.width,
    H = s.length;
  const unit = Math.max(W / 400, H / 450);
  const xy = (e) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current.getScreenCTM().inverse(),
    );
  function start(e, k, action) {
    e.preventDefault();
    select(k);
    const p = xy(e),
      base = poses[k];
    drag.current = { action, base, p };
    svg.current.setPointerCapture(e.pointerId);
  }
  function update(e) {
    if (!drag.current) return;
    const { base, p, action } = drag.current,
      q = xy(e);
    const angle = (v) => Math.atan2(v.y - base.y * H, v.x - base.x * W);
    const distance = (v) => Math.hypot(v.x - base.x * W, v.y - base.y * H);
    if (action === "move")
      move({
        x: clamp(base.x + (q.x - p.x) / W, -0.48, 0.48),
        y: clamp(base.y + (q.y - p.y) / H, -0.48, 0.48),
      });
    if (action === "rotate")
      move({
        angle: Math.round(
          ((base.angle + ((angle(q) - angle(p)) * 180) / Math.PI + 540) % 360) -
            180,
        ),
      });
    if (action === "resize")
      move({
        scale: clamp(
          (base.scale * distance(q)) / Math.max(0.01, distance(p)),
          0.15,
          3,
        ),
      });
  }
  const shape = outlines.map(path).join("");
  const width = item.w * pose.scale,
    height = item.h * pose.scale;
  const transform = (v) =>
    "translate(" + v.x * W + " " + v.y * H + ") rotate(" + v.angle + ")";
  return (
    <dialog className="artEditor" ref={ref} onCancel={close}>
      <div className="line">
        <h2>{t("Position artwork")}</h2>
        <button onClick={close}>{t("Cancel")}</button>
      </div>
      <div className="locations">
        {items.map((a) => (
          <button
            key={a.key}
            className={a.key === key ? "active" : ""}
            onClick={() => select(a.key)}
          >
            {t(a.key === "text" ? "Text" : "Logo")}
          </button>
        ))}
        <button onClick={() => move(item.initial)}>{t("Reset")}</button>
      </div>
      <svg
        ref={svg}
        className="artboard"
        viewBox={[
          -W / 2 - 26 * unit,
          -H / 2 - 44 * unit,
          W + 52 * unit,
          H + 80 * unit,
        ].join(" ")}
        onPointerMove={update}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <defs>
          <clipPath id="padFace">
            <path d={shape} />
          </clipPath>
        </defs>
        <path
          d={shape}
          fill="#30333a"
          stroke="#15171b"
          strokeWidth={2 * unit}
        />
        {items.map((a) => (
          <g key={a.key}>
            {[false, true].map((clip) => (
              <g
                key={String(clip)}
                opacity={clip ? 1 : 0.22}
                clipPath={clip ? "url(#padFace)" : undefined}
              >
                <g
                  transform={
                    transform(poses[a.key]) +
                    " scale(" +
                    poses[a.key].scale +
                    ")"
                  }
                >
                  <path
                    fill={s.color}
                    fillRule="evenodd"
                    d={a.paths.map(path).join("")}
                  />
                </g>
              </g>
            ))}
            <g transform={transform(poses[a.key])}>
              <rect
                data-art={a.key}
                x={(-a.w * poses[a.key].scale) / 2}
                y={(-a.h * poses[a.key].scale) / 2}
                width={a.w * poses[a.key].scale}
                height={a.h * poses[a.key].scale}
                fill="transparent"
                cursor="move"
                onPointerDown={(e) => start(e, a.key, "move")}
              />
            </g>
          </g>
        ))}
        <g
          transform={transform(pose)}
          stroke="#3893ff"
          strokeWidth={unit}
          fill="none"
        >
          <rect
            x={-width / 2}
            y={-height / 2}
            width={width}
            height={height}
            pointerEvents="none"
          />
          <path d={"M0 " + -height / 2 + "v" + -22 * unit} />
          {["rotate", "resize"].map((action, i) => (
            <g
              key={action}
              data-handle={action}
              transform={
                "translate(" +
                (i ? width / 2 : 0) +
                " " +
                (i ? height / 2 : -height / 2 - 22 * unit) +
                ")"
              }
              cursor={i ? "nwse-resize" : "grab"}
              onPointerDown={(e) => start(e, key, action)}
            >
              <circle r={12 * unit} fill="white" />
              <text
                y={5 * unit}
                fill="#1558b3"
                stroke="none"
                textAnchor="middle"
                fontSize={16 * unit}
              >
                {i ? "↘" : "↻"}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <p className="credit">
        {s.logo?.simplified &&
          "Logo simplified for printing. Check small details and cutouts. "}
        {t(
          "Drag to move. Use ↘ to resize and ↻ to rotate. Faded areas outside the pad are trimmed.",
        )}
      </p>
      <div className="line">
        <label>
          {t("Size")} {Math.round(pose.scale * 100)}%
          <input
            type="range"
            min="15"
            max="300"
            value={Math.round(pose.scale * 100)}
            onChange={(e) => move({ scale: +e.target.value / 100 })}
          />
        </label>
        <label>
          {t("Angle")} {pose.angle}°
          <input
            type="range"
            min="-180"
            max="180"
            value={pose.angle}
            onChange={(e) => move({ angle: +e.target.value })}
          />
        </label>
      </div>
      <button
        className="primary"
        onClick={() => {
          apply(
            Object.fromEntries(
              items.map((a) => [a.key + "Pose", poses[a.key]]),
            ),
          );
          close();
        }}
      >
        {t("Apply artwork")}
      </button>
    </dialog>
  );
}
