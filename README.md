<p align="center">
  <img src="public/logo.svg" width="64" alt="">
</p>
<h1 align="center">TankPadCreator</h1>
<p align="center">Design motorcycle tank pads and knee grips in 3D, then export printable STL files.</p>
<p align="center">
  <a href="https://tankpadcreator.vercel.app/builder"><strong>Open the designer</strong></a> ·
  <a href="#first-design">First design</a> ·
  <a href="#tank-fit">Tank fit</a> ·
  <a href="#local-development">Local development</a>
</p>

![TankPadCreator showing a connected Ridgeline center pad and the shape library](docs/screenshots/designer.png)

Choose from 12 designs, adjust individual sections, and add raised or engraved artwork. Work flat, enter measured curvature, or position your design on a tank scan. The editor processes your files and generates the STL in your browser.

> [!IMPORTANT]
> The templates are original designs. Motorcycle names identify styling references only. Measure your tank and check a test print before making the final pad.

Use **EL** or **EN** in the header to switch languages without losing edits. The browser remembers your choice. Entering Greek lettering automatically selects DejaVu Sans for the 3D design and STL.

Επιλέξτε **EL** για ελληνικά. Για έλεγχο εφαρμογής, πατήστε **PDF → Λήψη PDF** και εκτυπώστε σε A4 στο **100%**. Μετρήστε την κλίμακα των 50 mm πριν κόψετε.

## First design

Select a motorcycle on the welcome page to open its template directly. Choose **Start designing** to resume your work or bookmark [/builder](https://tankpadcreator.vercel.app/builder). The logo returns to the welcome page. Save your design before refreshing or closing the tab.

1. **Name the design.** Click the pencil next to **Untitled design**. The name becomes part of the downloaded filename.
2. **Choose a motorcycle and location.** Pick your bike in **Motorcycle** or keep **Universal shapes**. Select **Center** for a tank protector, **Left** or **Right** for a single knee grip, or **Pair** for both sides in one STL.
3. **Choose a shape.** To reproduce the first screenshot, choose **Honda Africa Twin** for **Ridgeline**, then **Connected**. Pick the shape and location before fine-tuning parts. Changing either resets individual section adjustments.
4. **Set dimensions.** Scroll to **Dimensions** and enter measurements in millimeters using the sliders or number fields. Center pads use width and length. Side grips use length and height. Thickness ranges from 2 to 8 mm.
5. **Check the surface.** Leave both curvature values at zero for a flat print, or follow [Tank fit](#tank-fit) for a curved pad.
6. **Check the fit.** Choose **PDF → Download PDF** and print on A4 at **100% / Actual size** with **Fit to page** off. Check the 50 mm ruler. Align red crosses on oversized templates with 10 mm of overlap, then cut along the black outline. **Pair** gives you mirrored grips on separate pages. Text and logos follow the same size, rotation, position and clipping as the STL. Blue-gray areas show the actual texture pattern. Black artwork is raised and gray artwork is engraved. The template shows the flat footprint before bending, so use it to check coverage and placement only.
7. **Save and export.** Click **Save** to update the current design. Use **Library → Save as** to keep a named version without overwriting the original. Click **Export STL**, review the summary, then choose **Download STL**.

**Navigate the preview** — Drag to orbit and scroll to zoom. Switch between **Pad** and **Top**, use the zoom buttons or **Fit to view**, and expand the preview for a closer look. Use **Undo**, **Redo**, or **Reset design** to revise your work.

## Shapes and sections

The standard library includes **Sport**, **Touring**, **Classic**, **Shield**, **Rally**, and **Arrow**. The six Adventure designs each include a center profile and matching side grips.

| Template | Commercial reference |
| --- | --- |
| Ridgeline | [Honda Africa Twin split grips](https://techspec-usa.com/product/honda-africa-twin-adventure-2020-current-xl2-tank-grips-free-center-tank-protector-included/) |
| Switchback | [Suzuki V-Strom 800DE accessories](https://www.globalsuzuki.com/motorcycle/smgs/products/2026v-strom800de/pdf/accessories_catalog.pdf#page=4) |
| Dune | [Yamaha Ténéré 700 rubber tank pad](https://shop.yamaha-motor.com.au/product/off-road/adventure/tenere-700/bw3-ftpad-00) |
| Vector | [KTM 890 Adventure grips](https://endurrad.com/en/products/adesivi-serbatoio-per-ktm-890-adventure-2021-2022-71846) |
| Delta | [CFMOTO 450MT knee grips](https://cfmotobenelux.com/en/product/450mt-tankpad/) |
| Summit | Royal Enfield Himalayan 450 · two-piece protector and tapered knee grips |

### Adventure sizing references

Choose a bike under **Motorcycle**. Choose **Center**, **Left**, **Right** or **Pair** to see matching parts. The V-Strom side templates are grouped under **Tank grips**, **Side panels** and **Heel guard**. All dimensions below are in millimeters. Center sizes are width × length. Side sizes are length × height for one side. These are starting footprints for original designs. They do not establish tank dimensions, curvature, or exact fit.

| Template and bike | Center | One side |
| --- | --- | --- |
| Ridgeline · Honda Africa Twin | [134 × 230 · Puig Route, 2018 CRF1000L](https://puighitechparts.es/en/tuning-motos/tank-pads/route-tank-protector?bike=20973) | [240 × 90 · Zaddox Grip M, Africa Twin 1100](https://www.motea.uk/tank-traction-pad-grip-m-compatible-with-honda-africa-twin-1100-black-a246212-0) |
| Switchback · Suzuki V-Strom 800DE | 95 × 140 · ruler photos | 145 × 70 · upper tank estimate |
| Dune · Yamaha Ténéré 700 | [142 × 218 · Eazi-Grip A](https://eazi-grip.com.au/eazi-grip-product-finder/yamaha/tenere-700) | [240 × 90 · Zaddox Grip M](https://www.motea-shop.com/en_us/tank-traction-pad-lateral-compatible-with-yamaha-tenere-700-zaddox-grip-m-black-214184-0) |
| Vector · KTM 890 Adventure | [128 × 213 · Puig Spirit, 2022](https://puighitechparts.es/en/tuning-motos/tank-pads/spirit-tank-pads?bike=29660) | [222 × 120 · universal Stompgrip](https://www.4moto-shop.de/stompgrip-universal-s-2-pcs-ca-222-mm-x-120-mm.html?language=en) |
| Delta · CFMOTO 450MT | [147 × 221 · Eazi-Grip F](https://eazi-grip.com.au/eazi-grip-product-finder/cfmoto/450mt) | [222 × 100 · universal Moto Discovery](https://moto-discovery.com/eshop/en/rubber-side-tank-pads-set-large-6727.html?___from_store=fr) |
| Summit · Royal Enfield Himalayan 450 | [139 × 215 · Eazi-Grip D](https://eazi-grip.com.au/eazi-grip-product-finder/royal-enfield/himalayan-450) | 210 × 108 · estimated from photo proportions |

For the glossy V-Strom 800DE tank, choose **Painted tank · front** (190 × 80 mm, photos 3187 and 3189) or **Painted tank · seat end** (140 × 70 mm, photos 3188 and 3190). Each has independent left, right and pair exports. These estimates cover the visible ends only. The photos do not establish the length or contour between them.

For the Suzuki V-Strom 800DE, choose a side location to see **Painted tank side** (205 × 82 mm per side, a wider alternative to the Switchback upper grip), **Upper side trim** (250 × 46 mm overall per side, for the light strip above the grooved plastic), **Lower side panel** (210 × 78 mm per side, for the grooved plastic below the trim) and **Right heel guard** (155 × 135 mm, switches to Right). These are approximate flat protector footprints based on ruler photographs. The center strip spans roughly 14 cm along the ruler. The other sizes allow for panel edges, seams and fasteners. Check each outline on paper before printing, especially the heel guard. The right heel guard starts with two open bolt recesses. Choose **Bolt cutouts** in the preview. Drag each numbered center to move it and the handle on its right to resize it. You can also enter X, Y and diameter in mm. Positive X points right and positive Y points down from the guard center. **Reset** affects the selected bolt. **Apply** updates the model, PDF and STL. Resizing the footprint scales the spacing while keeping the diameters in mm. Check both bolts and the adjacent slot with a 100% paper print. No tank curvature was inferred.

The Zaddox pads are cut-to-fit. Ridgeline uses the combined footprint of both pieces on one side and draws on two different Honda generations. KTM and CFMOTO side sizes use universal examples because model-specific dimensions were unavailable. Check a paper outline against your bike before printing.

All six presets use the same nominal 3 mm thickness and 0.6 mm center or 0.8 mm side texture height. These are editable design choices. Raised details can increase total thickness.

Use **Edit dimensions** to change size and thickness, and **Surface texture & appearance** to change relief. Switching between center and side keeps their dimensions separately. **Reset estimates** restores the current location’s estimated dimensions and texture height, clearing individual section edits for that location.

### Center pads

| Control | What it changes |
| --- | --- |
| **Separate** | Keeps the sections as individual pieces in one STL. |
| **Connected** | Joins the sections with a bridge. Set its width from 8 to 32 mm and its thickness from 0.5 mm up to 60% of the pad thickness. |
| **Individual sections** | Select a part from top to bottom. Adjust its width and length, then use **Gap above** to set the clearance from the previous part. |
| **Reset parts** | Restores the template’s section proportions and gaps. |

Single-piece designs such as Shield and Dune already have a continuous center pad.

![Connected Ridgeline with bridge dimensions and Part 2 controls expanded](docs/screenshots/sections.png)

### Side grips

Choose **Pair** to preview both grips together. For separate files, export **Left** and **Right** individually. Ridgeline splits each side into upper and lower grips, so a pair contains four pieces.

![Two Dune side grips with raised ribs and blue accents](docs/screenshots/pair.png)

## Artwork and appearance

1. Under **Text**, choose Inter, Barlow Condensed, Orbitron, Roboto Slab, or Space Mono. Enter up to 14 characters and click **Apply**.
2. Under **Custom logo**, upload a PNG, SVG, WebP, or JPEG up to 5 MB. A simple silhouette on a transparent background or dark artwork on white traces best.
3. Open **Edit artwork**. Select **Logo** or **Text**, drag to move, and use the corner handles to resize and rotate. For precise adjustments, use **Size** and **Angle**. Faded portions outside the pad are trimmed. Click **Apply artwork**.
4. Choose **Raised** or **Engraved** independently for each element. Set the height or depth from 0.1 to 1.5 mm in 0.1 mm increments. Engraving cuts through overlapping raised artwork.

| Position the logo and text | Review the printable dimensions |
| :---: | :---: |
| ![Position artwork dialog with the logo selected beside ADV 700](docs/screenshots/artwork.png) | ![Export summary for the Dune pair with two raised elements](docs/screenshots/export.png) |

**What prints?** The STL includes the pad shape, bridges, curvature, and raised or engraved geometry. Adding artwork replaces the decorative stripes or ribs. Accent colors affect only the preview.

### Printable surface textures

In **Surface texture & appearance**, choose **Stripped steel** for a raised weave, **Rubber grain** for grip dots, **Hex studs** for solid hexagons, **Snake skin** for staggered scales, **Honeycomb** for open hexagons, **Diamond** for angular studs, or **Chevron** for V-shaped ribs.

**Pattern density** offers Sparse, Standard, Dense, and Extra dense presets. Selecting a preset applies that density across finishes, with size and spacing in millimeters tailored to each pattern. Adjust either value for a custom pattern. Select **Custom** to recall the last manual values for that finish. Use **Save** to keep your settings across reloads. Smaller motifs and narrower gaps fit more elements on the pad and can increase export time and file size.

Set **Texture height** from 0 to 1.5 mm above the face (default 0.5 mm). Choose **Matte** or set the height to zero to omit the texture. The pattern follows the pad curvature, leaving clearance around artwork, edges, and ribs. Narrow areas may stay smooth. Check your slicer’s layer preview to confirm that the relief is large enough for your print settings.

## Tank fit

### Manual curvature

Under **Tank surface**, select **Manual curvature**. Measure how far the tank surface drops away from a straightedge tangent to the center of the intended pad area. Enter the **Horizontal** and **Vertical** drops in millimeters at the corresponding edges. This produces a symmetric approximation. Leave both at zero for a flat STL.

### Fit to a scan

1. Prepare a full tank-only STL up to 50 MB. Use millimeters, with **Z up** and **+Y toward the handlebars**.
2. Choose **Import a tank STL**, name the scan, and select the file. Reuse an imported scan from **Surface source**.
3. In **Tank** view, drag the pad to position it or drag the tank to orbit. Fine-tune **Across** and **Along** for a center pad or **Forward** and **Up** for a side grip. Adjust **Angle** to rotate. **Center pad** resets placement.
4. Inspect the edges in the preview. The export follows the imported surface at the selected placement. Fit depends on scan quality, scale, and alignment.

### Before printing

- The export summary lists dimensions **before bending**. Raised artwork adds to the listed thickness.
- Open the STL in your slicer using millimeters. Check the piece count, orientation, supports, and relief detail. Split separate pieces in the slicer if needed.
- **Library** shows thumbnails, placement and dimensions. Choose **Load** to edit a saved design and **Undo** to recover your previous edits. Rename, duplicate or delete a saved entry using its card. Deletion requires confirmation and leaves the current editor open. The most recently saved or loaded design opens on your next visit. The library uses local browser storage. Imported scans also stay in that browser. Clearing site data can remove both. Keep your original scan and artwork files.

## Local development

Use Node.js 22.12 or newer, npm, and a WebGL-capable browser.

```sh
git clone https://github.com/AnastasiosF/TankPadCreator.git
cd TankPadCreator
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). No account or API keys are required for local editing.

### Tests and production build

Keep the development server running. In a second terminal at the project root, run

```sh
npx playwright install chromium
npm test
npm run build
```

The Playwright tests cover section adjustments, bridges, artwork transforms, scan placement, and STL exports. The Adventure tests check mesh closure and piece counts. Set `APP_URL` to test another server or `CHROME_PATH` to use an existing Chromium executable.

Vite writes the production build to `dist/`. Run `npx vite preview` to inspect it locally. Vercel automatically builds pushes to `main` and publishes successful builds to [tankpadcreator.vercel.app](https://tankpadcreator.vercel.app/).

### Project structure

| Area | Files |
| --- | --- |
| React editor and controls | [main.jsx](main.jsx), [ArtworkEditor.jsx](ArtworkEditor.jsx), [style.css](style.css) |
| Three.js preview and surface placement | [preview.js](preview.js), [surface.js](surface.js), [mounts.js](mounts.js), [scans.js](scans.js) |
| Pad geometry, solid operations, and STL export | [model.js](model.js), [adventure.js](adventure.js) |
| Logo tracing and font outlines | [artwork.js](artwork.js), [lettering.js](lettering.js) |
