// Append only. Saved projects use numeric shape IDs.
export const firstAdventure = 6;
const symmetric = (points) => [
  ...points,
  ...points
    .slice()
    .reverse()
    .filter(([x]) => x)
    .map(([x, y]) => [-x, y]),
];
// Side width/length map to the editor’s Length/Height fields.
// These are pad footprints, not tank measurements or curvature data.
function padSizes(width, length, sideLength, height) {
  return {
    center: { width, length, thickness: 3, textureHeight: 0.6 },
    side: {
      width: sideLength,
      length: height,
      thickness: 3,
      textureHeight: 0.8,
    },
  };
}

export const adventure = [
  {
    name: "Ridgeline",
    reference: "Honda Africa Twin",
    estimates: padSizes(134, 230, 240, 90),
    sizing: [
      "Puig Route · 2018 CRF1000L",
      "Zaddox Grip M · Africa Twin 1100 · combined upper and lower footprint",
    ],
    color: "#eb3225",
    radius: 7,
    center: [
      [
        [0, 10],
        [44, 0],
        [60, 8],
        [50, 41],
        [22, 62],
        [0, 62],
      ],
      [
        [0, 72],
        [24, 72],
        [47, 55],
        [39, 97],
        [18, 116],
        [0, 116],
      ],
      [
        [0, 126],
        [21, 126],
        [37, 112],
        [27, 168],
        [12, 184],
        [0, 184],
      ],
    ],
    sides: [
      [
        [-80, -14],
        [-36, -44],
        [70, -38],
        [80, -17],
        [45, -6],
        [-65, -6],
      ],
      [
        [-60, 4],
        [46, 4],
        [65, 0],
        [29, 40],
        [-24, 44],
      ],
    ],
  },
  {
    name: "Switchback",
    reference: "Suzuki V-Strom 800DE",
    estimates: padSizes(95, 140, 145, 70),
    sizing: ["Ruler photos · center strip", "Ruler photos · upper tank"],
    color: "#ffca12",
    radius: 7,
    // Shallow filler-cap recess, widening shoulders and a rounded seat end.
    center: [
      [
        [0, 9],
        [24, 7],
        [47, 0],
        [51, 9],
        [54, 53],
        [57, 96],
        [56, 111],
        [30, 118],
        [0, 120],
      ],
      [
        [0, 131],
        [30, 129],
        [57, 122],
        [60, 162],
        [54, 176],
        [35, 183],
        [0, 184],
      ],
    ],
    // Right side, front to the right. Follow the seat sweep and tank crease.
    sides: [
      [
        [-80, 39],
        [-62, 18],
        [-46, -10],
        [-31, -35],
        [-18, -43],
        [24, -45],
        [61, -39],
        [78, -24],
        [80, 23],
        [69, 37],
        [27, 40],
        [-40, 43],
      ],
    ],
  },
  {
    name: "Dune",
    reference: "Yamaha Ténéré 700",
    estimates: padSizes(142, 218, 240, 90),
    sizing: ["Eazi-Grip A", "Zaddox Grip M · cut-to-fit size"],
    color: "#2372ef",
    radius: 23,
    center: [
      [
        [0, 0],
        [46, 4],
        [60, 24],
        [35, 68],
        [28, 108],
        [40, 149],
        [26, 179],
        [0, 184],
      ],
    ],
    sides: [
      [
        [-80, -6],
        [-62, -39],
        [5, -44],
        [80, -19],
        [57, 26],
        [-18, 44],
        [-65, 32],
      ],
    ],
  },
  {
    name: "Vector",
    reference: "KTM 890 Adventure",
    estimates: padSizes(128, 213, 222, 120),
    sizing: ["Puig Spirit · 2022", "Universal Stompgrip size"],
    color: "#ff8217",
    radius: 5,
    center: [
      [
        [0, 0],
        [60, 11],
        [41, 48],
        [0, 40],
      ],
      ...[0, 1, 2].map((i) => {
        const y = 50 + 45 * i,
          w = 41 - 6 * i;
        return [
          [0, y],
          [w, y + 9],
          [w - 11, y + 34],
          [0, y + 40],
        ];
      }),
    ],
    sides: [
      [
        [-80, -40],
        [-16, -44],
        [80, -7],
        [50, 37],
        [-20, 44],
        [-47, 9],
      ],
    ],
  },
  {
    name: "Delta",
    reference: "CFMOTO 450MT",
    estimates: padSizes(147, 221, 222, 100),
    sizing: ["Eazi-Grip F", "Universal Moto Discovery size"],
    color: "#12bcb6",
    radius: 16,
    center: [
      [
        [0, 0],
        [40, 6],
        [60, 35],
        [39, 64],
        [0, 76],
      ],
      [
        [0, 86],
        [36, 75],
        [41, 105],
        [23, 129],
        [0, 129],
      ],
      [
        [0, 139],
        [25, 139],
        [30, 160],
        [13, 184],
        [0, 184],
      ],
    ],
    sides: [
      [
        [-80, -20],
        [-44, -43],
        [45, -36],
        [80, -8],
        [47, 39],
        [3, 44],
        [-60, 17],
      ],
    ],
  },
  {
    name: "Summit",
    reference: "Royal Enfield Himalayan 450",
    estimates: padSizes(139, 215, 210, 108),
    sizing: ["Eazi-Grip D", "Photo estimate"],
    color: "#db9034",
    radius: 12,
    finish: "Hex studs",
    center: [
      [
        [0, 0],
        [56, 0],
        [60, 18],
        [45, 61],
        [0, 61],
      ],
      [
        [0, 71],
        [44, 71],
        [52, 94],
        [34, 173],
        [17, 185],
        [0, 185],
      ],
    ],
    sides: [
      [
        [-80, -32],
        [-69, -42],
        [67, -42],
        [81, -31],
        [80, -16],
        [39, 37],
        [20, 42],
        [-68, 14],
        [-80, 1],
      ],
    ],
  },
].map((d) => ({ ...d, center: d.center.map(symmetric) }));

// Keep existing numeric IDs stable. These share the Switchback center pad.
const suzuki = adventure[1];
adventure.push(
  {
    ...suzuki,
    name: "Lower side panel",
    area: "Side panels",
    sideOnly: true,
    sizing: [
      suzuki.sizing[0],
      "Ruler photos · grooved plastic below the seat, beneath the trim",
    ],
    estimates: padSizes(95, 140, 210, 78),
    radius: 6,
    sides: [
      [
        [-80, 37],
        [-79, 10],
        [-58, -7],
        [-28, -24],
        [13, -38],
        [43, -44],
        [57, -40],
        [80, -2],
        [73, 28],
        [54, 34],
        [4, 41],
        [-42, 44],
      ],
    ],
  },
  {
    ...suzuki,
    name: "Right heel guard",
    area: "Heel guard",
    sideOnly: true,
    rightOnly: true,
    sizing: [
      suzuki.sizing[0],
      "Ruler photos · resizing changes bolt spacing. Test both notches on paper",
    ],
    estimates: padSizes(95, 140, 155, 135),
    radius: 3,
    // Right-side photo 3185, normalized from a 1320px-wide view.
    // Solid stock behind both fasteners. The editable tools cut through
    // both tiers after sizing, before artwork and tread are generated.
    sides: [
      [
        [382, 322],
        [452, 298],
        [503, 282],
        [590, 282],
        [601, 336],
        [610, 398],
        [656, 453],
        [659, 560],
        [711, 580],
        [766, 598],
        [768, 611],
        [657, 610],
        [578, 617],
        [493, 617],
        [476, 574],
        [463, 533],
        [397, 476],
        [390, 385],
      ].map(([x, y]) => [(x - 575) / 2.45, (y - 449.5) / 4]),
    ],
  },
  {
    ...suzuki,
    name: "Upper side trim",
    area: "Side panels",
    alignTiers: true,
    minHeight: 25,
    sideOnly: true,
    sizing: [
      suzuki.sizing[0],
      "Ruler photos · light strip above the grooved plastic",
    ],
    estimates: padSizes(95, 140, 250, 46),
    radius: 2,
    // Trace the light band in IMG_3183 (710 px wide). The right side
    // faces forward to the right. Leave both tapered ends short of the seams.
    sides: [
      [
        [238, 170],
        [289, 151],
        [327, 133],
        [365, 99],
        [430, 97],
        [526, 98],
        [577, 100],
        [593, 105],
        [650, 155],
        [645, 158],
        [605, 133],
        [582, 123],
        [548, 121],
        [452, 132],
        [362, 145],
        [304, 156],
        [239, 177],
      ].map(([x, y]) => [(x - 444) / 2.6, (y - 137) / 2.6]),
    ],
  },
  {
    ...suzuki,
    name: "Painted tank side",
    sideOnly: true,
    sizing: [
      suzuki.sizing[0],
      "Ruler photos · glossy painted tank above the light strip",
    ],
    estimates: padSizes(95, 140, 205, 82),
    radius: 5,
    // Original broad side grip retained for saved designs.
    // The rear tip follows the seat corner and the lower edge clears the trim.
    sides: [
      [
        [-80, 31],
        [-73, 4],
        [-66, -17],
        [-53, -31],
        [-31, -40],
        [4, -44],
        [42, -41],
        [60, -32],
        [73, -12],
        [80, 14],
        [79, 38],
        [58, 34],
        [38, 33],
        [2, 37],
        [-42, 42],
        [-77, 44],
      ],
    ],
  },
  // Photo coordinates at 710px high. Flip the photographed left side
  // into the right-facing master. Each crop has its own local ruler scale.
  {
    ...suzuki,
    name: "Painted tank · front",
    sideOnly: true,
    sizing: [suzuki.sizing[0], "3187 / 3189 · front end of painted tank"],
    estimates: padSizes(95, 140, 190, 80),
    radius: 5,
    sides: [
      [
        [24, 204],
        [51, 166],
        [104, 116],
        [143, 82],
        [169, 69],
        [265, 54],
        [335, 54],
        [361, 66],
        [373, 100],
        [370, 182],
        [358, 203],
        [301, 207],
        [119, 208],
        [42, 206],
      ].map(([x, y]) => [(199 - x) / 2.2, (y - 131) / 2.2]),
    ],
  },
  {
    ...suzuki,
    name: "Painted tank · seat end",
    sideOnly: true,
    sizing: [suzuki.sizing[0], "3188 / 3190 · painted tank beside seat"],
    estimates: padSizes(95, 140, 140, 70),
    radius: 5,
    sides: [
      [
        [16, 213],
        [32, 199],
        [122, 196],
        [216, 184],
        [261, 181],
        [273, 191],
        [289, 238],
        [311, 292],
        [335, 338],
        [298, 341],
        [106, 344],
        [31, 342],
        [15, 326],
      ].map(([x, y]) => [(175 - x) / 2, (y - 262) / 2]),
    ],
  },
);

// Keep storage IDs independent from the display order of bikes and parts.
export const motorcycles = adventure
  .filter((part) => !part.sideOnly)
  .map((part) => ({
    reference: part.reference,
    shape: firstAdventure + adventure.indexOf(part),
    parts: adventure.filter((item) => item.reference === part.reference),
  }))
  .sort((a, b) => a.reference.localeCompare(b.reference, "en"));

// Raised tread in the same design coordinates as the inset faces.
export function tread(id, side, cy, draw) {
  const row = (y, w, drop, highlight) =>
    draw(
      [
        [-w, y],
        [0, y + drop],
        [w, y],
        [w - 3, y + 5],
        [0, y + drop + 5],
        [3 - w, y + 5],
      ],
      1,
      highlight,
    );
  switch (id - firstAdventure) {
    case 0:
      for (const y of side ? [-29, -19, 10, 20] : [cy - 9, cy + 2])
        row(y, side ? 28 : 17, 4, y === -29 || y === 10 || (!side && y < cy));
      break;
    case 1:
      for (let i = -2; i <= 2; i++)
        row(cy + i * (side || cy < 100 ? 10 : 6) - 4, side ? 36 : 16, 6, !i);
      break;
    case 2:
      for (let i = -3; i <= 3; i++) {
        const y = cy + i * (side ? 7 : 19),
          w = side ? 34 : 17;
        draw(
          [
            [-w, y - 2],
            [w, y - 2],
            [w, y + 2],
            [-w, y + 2],
          ],
          2,
          Math.abs(i) === 3,
        );
      }
      break;
    case 3:
      for (let i = -2; i <= 2; i++) {
        const x = i * (side ? 14 : 6),
          h = side ? 17 : 7;
        draw(
          [
            [x + 1, -h + cy],
            [x + 5, -h + cy],
            [x - 1, h + cy],
            [x - 5, h + cy],
          ],
          1,
          i >= 1,
        );
      }
      break;
    case 4:
      for (let j = -1; j <= 1; j++)
        for (let i = side ? -4 : -1; i <= (side ? 4 : 1); i++) {
          const x = i * 11,
            y = cy + j * 10;
          draw(
            [
              [x - 4, y],
              [x - 2, y - 3.5],
              [x + 2, y - 3.5],
              [x + 4, y],
              [x + 2, y + 3.5],
              [x - 2, y + 3.5],
            ],
            1,
            !i,
          );
        }
  }
}
