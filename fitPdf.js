import { language, t } from "./locale";
import fontkit from "@pdf-lib/fontkit";
import fontUrl from "dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url";
import {
  PDFDocument,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
  moveTo,
  lineTo,
  closePath,
  fill,
  setFillingRgbColor,
  translate,
  scale,
} from "pdf-lib";

const mm = 72 / 25.4;
const ink = rgb(0.08, 0.09, 0.11);
const red = rgb(0.78, 0.16, 0.1);
const overlap = 10;
const tiles = (span, available) =>
  Math.max(1, Math.ceil((span - overlap) / (available - overlap)));

export async function fitPdf(s, footprint) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const bold = await doc.embedFont(await (await fetch(fontUrl)).arrayBuffer(), {
    subset: true,
  });
  const el = language === "el";
  let title = t(s.name)
    .replace(/[\r\n]/g, " ")
    .slice(0, 40);
  while (bold.widthOfTextAtSize(title, 8) > 85 * mm) title = title.slice(0, -1);
  doc.setTitle(s.name + " - " + s.placement + " - 1:1 fit template");
  const [w, h] = s.placement === "Center" ? [210, 297] : [297, 210];
  const left = 13,
    top = 23,
    width = w - 26,
    height = h - 47;
  const cols = tiles(s.width + 1, width),
    rows = tiles(s.length + 1, height);
  const sides = s.placement === "Pair" ? ["Left", "Right"] : [s.placement];
  for (const [index, side] of sides.entries()) {
    const sign = side === "Left" ? -1 : 1;
    const path = (rings) =>
      rings
        .map(
          (ring) =>
            ring
              .map(
                ([x, y], i) =>
                  (i ? "L" : "M") +
                  (sign * x).toFixed(4) +
                  " " +
                  (-y).toFixed(4),
              )
              .join(" ") + " Z",
        )
        .join(" ");
    const outline = path(footprint.outline);
    const marks = footprint.marks[index].map(({ engraved, rings }) => ({
      engraved,
      d: path(rings),
    }));
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const page = doc.addPage([w * mm, h * mm]);
        const text = (str, x, y, size = 9, color = ink) =>
          page.drawText(str, {
            x: x * mm,
            y: (h - y) * mm,
            font: bold,
            size,
            color,
          });
        const line = (x, y, a, b, color = ink) =>
          page.drawLine({
            start: { x: x * mm, y: (h - y) * mm },
            end: { x: a * mm, y: (h - b) * mm },
            thickness: 0.6,
            color,
          });
        text("TankPadCreator", left, 13, 14, red);
        text(
          t(side) +
            "  /  " +
            +s.width.toFixed(2) +
            " x " +
            +s.length.toFixed(2) +
            " mm",
          59,
          13,
          11,
        );
        text(
          "A4   /   1:1   /   " +
            doc.getPageCount() +
            " / " +
            sides.length * rows * cols,
          w - 49,
          13,
        );
        text(title, left, 19, 8);
        const tiled = cols * rows > 1;
        text(
          tiled
            ? el
              ? `Σειρά ${row + 1}/${rows}   Στήλη ${col + 1}/${cols}   /   Σταυροί με επικάλυψη 10 mm`
              : `Row ${row + 1}/${rows}   Column ${col + 1}/${cols}   /   Align crosses with 10 mm overlap`
            : el
              ? "Επίπεδο πατρόν   /   Κόψτε στο μαύρο περίγραμμα"
              : "Flat footprint before bending   /   Cut on the black outline",
          w - 108,
          19,
          8,
        );
        const cx = w / 2 + ((cols - 1) / 2 - col) * (width - overlap);
        const cy =
          top + height / 2 + ((rows - 1) / 2 - row) * (height - overlap);
        page.pushOperators(
          pushGraphicsState(),
          rectangle(
            left * mm,
            (h - top - height) * mm,
            width * mm,
            height * mm,
          ),
          clip(),
          endPath(),
        );
        page.drawSvgPath(outline, {
          x: cx * mm,
          y: (h - cy) * mm,
          scale: mm,
          borderWidth: 0.22,
          borderColor: ink,
        });
        // Batch dense vector paths without separating holes from their outer rings.
        const relief = footprint.relief[index];
        if (relief.length) {
          page.pushOperators(
            pushGraphicsState(),
            translate(cx * mm, (h - cy) * mm),
            scale(sign * mm, mm),
            setFillingRgbColor(0.35, 0.42, 0.48),
          );
          let ops = [];
          for (const ring of relief) {
            for (let i = 0; i < ring.length; i++) {
              const [x, y] = ring[i];
              ops.push((i ? lineTo : moveTo)(+x.toFixed(4), +y.toFixed(4)));
              if (ops.length >= 2048) {
                page.pushOperators(...ops);
                ops = [];
              }
            }
            ops.push(closePath());
          }
          page.pushOperators(...ops, fill(), popGraphicsState());
        }
        // Preserve counters in glyphs and logos. Engraving cuts through raised marks.
        for (const engraved of [false, true])
          for (const mark of marks)
            if (mark.engraved === engraved)
              page.drawSvgPath(mark.d, {
                x: cx * mm,
                y: (h - cy) * mm,
                scale: mm,
                color: engraved ? rgb(0.7, 0.7, 0.7) : ink,
              });
        page.pushOperators(popGraphicsState());
        if (tiled) {
          for (const x of [left + 5, w - left - 5])
            for (const y of [top + 5, top + height - 5]) {
              line(x - 2, y, x + 2, y, red);
              line(x, y - 2, x, y + 2, red);
            }
        }
        if (s.finish !== "Matte" && s.textureHeight > 0) {
          text(
            t(s.finish) +
              "   /   " +
              t("Texture height") +
              " " +
              s.textureHeight +
              " mm",
            left,
            h - 20.5,
            8,
            rgb(0.35, 0.42, 0.48),
          );
        }
        text(
          el
            ? "Εκτύπωση στο 100% χωρίς προσαρμογή στη σελίδα."
            : "Print at 100% / Actual size. Disable Fit to page.",
          left,
          h - 16,
          10,
        );
        text(
          el
            ? "Ελέγξτε την κλίμακα πριν κόψετε. Μαύρο ανάγλυφο, γκρι χάραξη."
            : "Measure the scale before cutting. Black raised, gray engraved.",
          left,
          h - 10,
          8,
        );
        line(w - 64, h - 13, w - 14, h - 13);
        for (let i = 0; i <= 50; i += 5)
          line(w - 64 + i, h - 13, w - 64 + i, h - 13 - (i % 10 ? 1.5 : 3));
        text("50 mm", w - 45, h - 9, 8);
      }
  }
  return new Blob([await doc.save()], { type: "application/pdf" });
}
