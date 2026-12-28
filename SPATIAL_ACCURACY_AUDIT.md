# Vice Kendall: Spatial Accuracy Audit (`SPATIAL_ACCURACY_AUDIT.md`)

**Campus:** Miami Dade College — Kendall Campus  
**Address:** 11011 SW 104th Street, Miami, FL 33176  
**Audit Phase:** Phase A — Measurement, Diagnosis, Reference Data & Developer Measurement Tools *(No campus buildings rescaled or moved yet.)*

---

## 1. Executive Diagnosis — Why the Campus Feels "Off"

Your spatial intuition from walking Kendall Campus daily is **100% corroborated by real-world geodetic measurements**. The disconnect is **not** a single minor placement bug—it is a compounding interaction of **four measurable factors**:

1. **Global Horizontal Compression (~0.58× East–West, ~0.50× North–South):**  
   The 3D world was ported directly from the 2D arcade `CampusMap.cpp` (`2400 × 1920` logical pixels) using `WORLD_SCALE = 0.25`, yielding a `600m × 480m` map. In reality, MDC Kendall spans roughly **`980m × 790m`** (~185 acres). Every major academic building footprint is currently **31% to 60% smaller** than reality, and inter-building distances are **22% to 48% shorter** than reality.
2. **Anisotropic North–South Squashing (~16% flatter N–S than E–W):**  
   Across all 15 surveyed buildings, mean game/real dimension scale is **`0.579×` East–West** vs. **`0.497×` North–South** (and centroid spacing scales **`0.605×` E–W** vs. **`0.548×` N–S**). Rectangular courtyards and buildings—especially Building 2 (`-40.4%` E–W vs. `-60.1%` N–S)—feel noticeably narrower front-to-back than side-to-side.
3. **Human & Vertical Scale Are True 1:1 While Horizontal Space Is ~0.55×:**  
   Characters (`1.68m – 1.77m`), eye height (`1.66m`), benches (`~0.45m`), doorways (`~2.1–2.8m`), parked cars (`~4.5m`), and building floor heights (`10m–22.8m`) are modeled at **1:1 real-world meters**. Placing 1:1 people, cars, and 2–5 story facades onto a ~0.55× horizontal footprint makes buildings appear taller/boxier and fills plazas roughly **3× faster by area** (`0.58 × 0.50 = 0.29×` real ground area!).
4. **Arcade "Usain Bolt" Walking Speed (`10.2 m/s`) — The Biggest Perceptual Multiplier:**  
   Characters still inherit `baseSpeed = 14.5 – 16.4 m/s` from *Campus Dash* racing. Even with the `0.68×` exploration multiplier, **normal walking runs at `10.1 – 11.2 m/s` (~23 mph)—more than 7× faster than a real 1.4 m/s human walk** (and sprinting hits `22–24 m/s`, ~50 mph).  
   - **Combined effect:** `0.56×` distance compression ÷ `7.3×` walking speed = **walks take ~1/13th as long as real life**. Crossing from Building 2 to Building 9 takes **4.7 seconds** instead of **~52 seconds**; walking from the South Entrance on SW 104th St to Fred Shaw Plaza takes **17.7 seconds** instead of **~4–5.5 minutes**.

---

## 2. Reference Sources & Licensing

| Source | Status | Usage & Licensing |
|---|---|---|
| **OpenStreetMap (Overpass API)** | **Fetched & Verified** (`4,639` building/water/feature elements + `4,416` road/path/context elements) | Primary real-world WGS84 polygon footprints, Olympic Pool, Diving Well, Building 9 East Fountain, pedestrian walkways, and SW 104th St coordinates. Open Database License (ODbL); attribute `© OpenStreetMap contributors`. |
| **Miami-Dade County Open Data GIS (`Building_Footprint` ArcGIS REST)** | Queried (`HTTP 400` on public envelope endpoint) | Inaccessible via direct unauthenticated REST envelope query during this pass; can be cross-checked later via Miami-Dade Open Data Portal CSV/Shapefile download. |
| **Official MDC Kendall Campus Map & Concept3D Tour** | Already in project references | Used for building labels, entrance orientation, walkway canopies, and architectural verification. |
| **Google Maps Satellite / Street View** | Visual reference only | Never bundled into game assets; used only to cross-check building roof overhangs vs. ground-level colonnade setbacks. |

> **Reusable Reference File:** All verified OpenStreetMap building polygons, centroids, bearings, and route benchmarks are saved in [`src3d/spatialReferenceData.js`](src3d/spatialReferenceData.js) so future changes can validate against ground truth automatically.

---

## 3. Existing Coordinate System Audit

Source files audited: [`src3d/campusData.js`](src3d/campusData.js), [`src3d/playerAndVehicles.js`](src3d/playerAndVehicles.js), [`src3d/campusCharacters.js`](src3d/campusCharacters.js), [`src3d/kendallQuad.js`](src3d/kendallQuad.js), [`src3d/worldBuilder.js`](src3d/worldBuilder.js).

| Property | Current Implementation | Finding |
|---|---|---|
| **Origin of coordinates** | Hand-authored 2D pixel grid in `src/CampusMap.cpp` (`WORLD_W = 2400`, `WORLD_H = 1920`) | **Not derived from geographic coordinates.** Manually traced from the schematic campus directory map. |
| **Scale factor** | `WORLD_SCALE = 0.25` (`x3d = (x2d - 1200) * 0.25`, `z3d = (y2d - 960) * 0.25`) | Claims `1 unit = 1m`, but because the 2D schematic map was `2400 × 1920`, multiplying by `0.25` yields `600m × 480m` instead of `~980m × 790m`. |
| **Axis consistency** | Equal numeric multiplier (`0.25`) on both X and Z | **Anisotropic relative to reality**: schematic map was compressed more heavily North–South (`0.497×`) than East–West (`0.579×`). |
| **Recent architectural edits** | Building R shifted `+30m` east (`x2d = 1904`) to open Pine Rockland Walk; Lot 2 trimmed east edge to clear Building M SW stair | Improved local realism (Building 2→R error dropped to `-22.5%`, the best route on campus!), proving that local real-world spacing fixes immediately feel better. |
| **Campus rotation** | `0.00°` (all buildings strictly axis-aligned N/S/E/W) | Real Kendall buildings share a uniform **`-2.64°`** bearing relative to true East/North (Miami-Dade PLSS survey grid). |

---

## 4. Standardized Real-World Coordinate System (Target Standard)

- **Scale:** `1 Three.js world unit = 1.000 real-world meter`
- **Geographic Origin (`0, 0, 0`):** **Fred Shaw Plaza Center** — **`25.675258° N, -80.373185° W`** (exact geometric center of the open quad bounded by Building 6 East, Building 9 West, Building 2 North, and Aquatic Center South).
- **Orientation (Three.js Right-Handed Y-Up):** `+X = True East`, `+Z = True South` (`-Z = True North`), `+Y = Up`.
- **WGS84 Ellipsoid Tangent-Plane Conversion at $\phi_0 = 25.675258^\circ$:**
  - Meridional scale: **$110{,}783.04\text{ m / deg latitude}$**
  - Prime-vertical scale: **$100{,}391.38\text{ m / deg longitude}$**
  - Formula:
    $$x = (\lambda - \lambda_0) \cdot 100391.38, \qquad z = -(\phi - \phi_0) \cdot 110783.04$$
- **Campus Grid Rotation:** Real buildings sit at **`-2.64°`** (`±0.15°`) relative to true cardinal axes. For clean architectural modeling, either (a) rotate the campus tangent plane by `+2.64°` so campus walls stay cleanly axis-aligned while preserving 100% exact internal distances, or (b) keep true north and apply `-2.64°` to the campus root group.
- **Expected Measurement Uncertainty:** OSM building polygons traced from high-resolution aerial imagery typically have **`±1.0m – 2.5m`** positional accuracy; roof overhangs (notably Building 6's cantilevered 3rd floor and Building 2/9 breezeways) can add `1.5m – 3.5m` over ground-level wall footprints.

---

## 5. Building Footprint Comparison (Real World vs. Current Game)

All center coordinates `(Center X, Center Z)` are expressed in meters **relative to Fred Shaw Plaza Center `(0, 0)`** (`+X = East`, `+Z = South`).  
*Note: At MDC Kendall, **Building 7 IS Building G** (Theodore R. Gibson Health Center, tagged `(G)(7)` in official directories and OSM).*

| Building | Real W × D (m) | Game W × D (m) | Width Diff (%) | Depth Diff (%) | Real Center (X, Z) m | Game Center (X, Z) m | Center Shift (m) | Real Bearing |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Bldg 2** (Learning Commons) | `127.6 × 89.0` | `76.0 × 35.5` | `-51.6` (`-40.4%`) | `-53.5` (`-60.1%`) | `(22.0, 82.2)` | `(14.0, 46.3)` | `36.8m` | `-2.53°` |
| **Bldg 3** (Science & Math) | `96.9 × 92.9` | `58.0 × 44.0` | `-38.9` (`-40.1%`) | `-48.9` (`-52.6%`) | `(-82.3, 169.8)` | `(-54.0, 92.0)` | `82.8m` | `-2.47°` |
| **Bldg 4** (Gill / SAS) | `35.1 × 64.8` | `17.0 × 27.0` | `-18.1` (`-51.6%`) | `-37.8` (`-58.3%`) | `(-182.1, 23.6)` | `(-102.0, 6.5)` | `81.9m` | `-2.67°` |
| **Bldg 5** (Public Safety) | `47.8 × 51.1` | `33.0 × 27.5` | `-14.8` (`-31.0%`) | `-23.6` (`-46.2%`) | `(-184.1, 92.1)` | `(-109.0, 44.3)` | `89.0m` | `-2.53°` |
| **Bldg 6** (McCarthy Hall) | `82.0 × 67.7` | `46.5 × 36.0` | `-35.5` (`-43.3%`) | `-31.7` (`-46.8%`) | `(-89.0, 10.7)` | `(-56.8, 3.0)` | `33.2m` | `-2.77°` |
| **Bldg G / 7** (Gibson Center) | `90.7 × 72.2` | `54.0 × 37.0` | `-36.7` (`-40.5%`) | `-35.2` (`-48.8%`) | `(-39.0, -119.7)` | `(-19.5, -71.0)` | `52.5m` | `-2.68°` |
| **Bldg 8** (Hernandez Center) | `95.3 × 58.3` | `53.5 × 30.5` | `-41.8` (`-43.9%`) | `-27.8` (`-47.7%`) | `(-135.2, -60.0)` | `(-87.3, -39.8)` | `52.0m` | `-2.85°` |
| **Bldg 9** (Kassewitz) | `44.8 × 120.0` | `27.0 × 62.0` | `-17.8` (`-39.7%`) | `-58.0` (`-48.3%`) | `(75.6, -27.5)` | `(44.5, -16.0)` | `33.1m` | `-2.66°` |
| **Bldg R** (Global Business) | `98.2 × 41.7` | `49.5 × 23.5` | `-48.7` (`-49.6%`) | `-18.2` (`-43.7%`) | `(160.8, -76.6)` | `(125.8, -44.8)` | `47.3m` | `-2.73°` |
| **Bldg M** (Fine Arts) | `52.5 × 165.4` | `33.0 × 85.5` | `-19.5` (`-37.1%`) | `-79.9` (`-48.3%`) | `(-312.8, 81.5)` | `(-185.5, 37.3)` | `134.7m` | `-2.78°` |
| **Bldg K** (Fascell Center) | `21.2 × 54.1` | `13.5 × 27.0` | `-7.7` (`-36.3%`) | `-27.1` (`-50.0%`) | `(-225.1, 24.0)` | `(-125.3, 6.5)` | `101.4m` | `-2.46°` |
| **Bldg 1** (Administration) | `46.7 × 48.4` | `28.5 × 26.5` | `-18.2` (`-39.0%`) | `-21.9` (`-45.2%`) | `(69.9, 162.4)` | `(39.8, 91.8)` | `76.8m` | `-2.62°` |
| **Bldg 100 / D** (Student Life) | `39.2 × 56.5` | `21.5 × 25.5` | `-17.7` (`-45.2%`) | `-31.0` (`-54.9%`) | `(-88.4, 88.4)` | `(-53.3, 46.3)` | `54.9m` | `-2.61°` |
| **Bldg N** (Arts Studio) | `40.0 × 60.3` | `19.0 × 28.5` | `-21.0` (`-52.5%`) | `-31.8` (`-52.7%`) | `(-240.3, 93.0)` | `(-146.5, 42.8)` | `106.4m` | `-2.53°` |
| **Bldg L** (Parking Garage) | `107.2 × 74.6` | `62.5 × 37.0` | `-44.7` (`-41.7%`) | `-37.6` (`-50.4%`) | `(-281.8, -48.6)` | `(-169.8, -42.5)` | `112.2m` | `-2.65°` |

*Remaining NW buildings (`E` Environmental Center, `NURSERY`, `MAINT`) are unnamed/partial polygons in OSM (`435375566`, `435577108`, etc.) and should be verified on satellite/in-person in Phase C.*

**Key Footprint Findings:**
- **Irregular / Multi-wing footprints** (`Bldg 2` with its recessed west breezeway & central courtyard, `Bldg 3` cruciform science labs, `Bldg M` long bar + east Art Gallery wing) appear larger in bounding-box depth than a single rectangular slab; Phase B/C must preserve their exact recesses rather than inflating solid rectangular boxes.
- **Mean Dimension Ratios:** `Width = 0.579×` real, `Depth = 0.497×` real.

---

## 6. Landmark-to-Landmark Distance Comparison (12 Core Routes)

Walking times compare a **comfortable real walk (`1.4 m/s`)** against the **current game exploration stroll (`10.2 m/s`)**.

| Route (Identifiable Equivalent Endpoints) | Real Straight (m) | Real OSM Walk (m) | Game Straight (m) | Discrepancy | Real Walk @ 1.4 m/s | Game Walk @ 10.2 m/s | Recommended Correction |
|---|---:|---:|---:|---:|---:|---:|---|
| **Fred Shaw Plaza → Bldg 9 entrance** | `57.6m` | *~64m est.* | `34.9m` | **`-39.4%`** (`-22.7m`) | `41–46s` | `3.4s` | Expand Plaza E–W; move Bldg 9 `+22m` east |
| **Fred Shaw Plaza → Bldg 2 entrance** | `45.0m` | *~50m est.* | `31.8m` | **`-29.5%`** (`-13.2m`) | `32–36s` | `3.1s` | Expand Plaza N–S; move Bldg 2 `+13m` south |
| **Fred Shaw Plaza → Bldg 8 Food Court** | `138.7m` | `182.2m` | `90.7m` | **`-34.6%`** (`-48.0m`) | `130s` (2m10s) | `8.9s` | Shift Bldg 8 NW by `~48m` |
| **Bldg 2 → Bldg 9** (entrances) | `72.7m` | *~84m est.* | `47.6m` | **`-34.4%`** (`-25.1m`) | `52–60s` | `4.7s` | Phase B calibration target (`72.7m` ±3m) |
| **Bldg 2 → Bldg 6** (entrances) | `78.0m` | *~90m est.* | `53.9m` | **`-30.9%`** (`-24.1m`) | `56–64s` | `5.3s` | Shift Bldg 6 west `-32m` & expand |
| **Bldg 2 → Bldg R** (north → west ent) | `146.8m` | *~170m est.* | `113.8m` | **`-22.5%`** (`-33.0m`) | `105–121s` | `11.2s` | Shift Bldg R `+35m` E / `-32m` N |
| **Bldg 8 → Bldg 9** (east face → west ent) | `142.3m` | *~165m est.* | `94.5m` | **`-33.6%`** (`-47.8m`) | `102–118s` | `9.3s` | Scales naturally with Plaza + Bldg 8/9 fix |
| **Bldg 9 → Fountain** (east face → fountain) | `28.7m` | `35.6m` | `10.3m` | **`-64.1%`** (`-18.4m`) | `25s` | `1.0s` | Move East Fountain `+18m` further east into courtyard lawn |
| **Bldg 6 → Bldg 8** (north face → Food Court) | `46.7m` | `64.7m` | `32.0m` | **`-31.4%`** (`-14.7m`) | `46s` | `3.1s` | Expand walkway corridor between Bldg 6 & 8 by `+15m` |
| **Bldg G → Swimming Pool** (south face → center) | `13.3m` | *~18m deck* | `15.3m` | **`+14.8%`** (`+2.0m`) | `13s` | `1.5s` | Keep tight deck gap (`~13m`), double pool length to `50m` |
| **Bldg M → Bldg N** (east face → west face) | `18.9m` | *~24m path* | `14.1m` | **`-25.3%`** (`-4.8m`) | `17s` | `1.4s` | Widen arts courtyard between M & N by `+5m` |
| **South Entrance (SW 104th) → Fred Shaw Plaza** | `344.5m` | `458.7m` | `180.1m` | **`-47.7%`** (`-164.4m`) | `328s` (5m28s) | `17.7s` | Expand South Lakes & Main Entrance boulevard |

*Note: Entries marked `~est.` lacked a direct connected OSM `footway` polygon node inside the open plaza interior (OSM maps perimeter walks cleanly, so pedestrian routes across open Fred Shaw Plaza use `1.10–1.15×` straight-line factor).*

---

## 7. Outdoor Spaces & Negative Space Audit

| Outdoor Feature | Real-World Measurement | Current Game | Discrepancy & Impact |
|---|---|---|---|
| **Fred Shaw Plaza** (Bldg 6E → 9W × Pool → Bldg 2N) | **`101.1m × 78.7m`** (`~7,957 m²`) | **`56.0m × 52.0m`** (`2,912 m²`) | **Only 36.6% of real ground area!** Planters, pavilion, and swings feel crowded compared to the grand open plaza. |
| **Fred Shaw Plaza Stage Pavilion Roof** (OSM `1386891145`) | **`15.5m × 15.3m`** | `15.8m × 9.6m` | Width is spot-on (`+1.9%`), depth is `-37%` shallower. |
| **Olympic Swimming Pool** (OSM `380583922`) | **`51.3m × 25.7m`** + **`17.8m × 18.5m`** diving well | **`27.0m × 14.5m`** (no separate diving well) | Currently a **25m backyard-sized pool** instead of a true 50m Olympic complex! |
| **Building 9 East Courtyard Fountain** | `28.7m` east of Bldg 9; diameter est. `6–8m` | `10.3m` east of Bldg 9; basin diameter `3.6m`, pad `9.0m` | Tucked too tight against Building 9's east wall. |
| **Covered Walkways / Breezeways** | `~4.5m – 7.0m` wide (`Bldg 2` west waffle colonnade `~12m` deep) | `4.8m` – `12.0m` | **Already accurate 1:1 scale!** Feels good up close. |
| **Major Campus Sidewalks** | `~3.0m – 5.5m` (`10–18 ft`) | `7.5m – 9.0m` (`30–36px × 0.25`) | Slightly wide relative to compressed buildings (`1.5×` real width). |
| **Structural Column Bays** | `~6.0m – 7.5m` (`20–25 ft`) | `6.1m – 6.8m` (`Bldg 2, 8, 9, M`) | **Spot-on real architectural bay rhythm!** |
| **Parking Lanes & Stalls** | Standard US stall `2.7m × 5.5m`, aisle `7.3m` | Vehicles `~4.5m`, lots compressed ~55% | Cars are 1:1 while lots are ~55%, making parking lots hold fewer rows than real Lots 2, 3, 7, 12. |
| **South-West Lake** (OSM `106965110`) | **`174.2m × 59.9m`** | **`85.0m × 29.5m`** | Exactly **49% of real dimensions** (`-51%`). |

---

## 8. Human Scale, Movement Speed & Camera Calibration Audit

| Property | Suggested Reference | Current Game Value | Source | Verdict |
|---|---|---|---|---|
| **Female Character Height** | `1.65–1.90 m` | **`1.68 m`** (`±10%` NPC variation) | `campusCharacters.js:518` | **SPOT ON (1:1)** |
| **Male Character Height** | `1.65–1.90 m` | **`1.77 m`** (`±10%` NPC variation) | `campusCharacters.js:522` | **SPOT ON (1:1)** |
| **1st-Person Eye Height** | `1.55–1.75 m` | **`1.66 m`** (eye-level dev mode: `1.65 m`) | `playerAndVehicles.js:1354` | **SPOT ON (1:1)** |
| **Doorway Height** | `~2.03 m` (transom `~2.8m`) | `2.85 m` transom / `3.7 m` storefront | `kendallQuad.js:27-29` | Accurate commercial glazing height |
| **Bench Seat Height** | `~0.45 m` | **`0.44 – 0.46 m`** | `kendallQuad.js:448, 1086` | **SPOT ON (1:1)** |
| **Comfortable Walk Speed** | `1.3–1.5 m/s` | **`10.1 – 11.2 m/s`** (`baseSpeed * 0.68`) | `playerAndVehicles.js:1212`, `campusData.js:887` | **CRITICAL: 7.3× TOO FAST!** |
| **Brisk Walk / Jog / Sprint** | `1.6–1.9` / `2.5–3.5 m/s` | **`21.8 – 24.4 m/s`** (`baseSpeed * sprintMult`) | `playerAndVehicles.js:1213` | **CRITICAL: ~7× TOO FAST!** |
| **Indoor Walk / Sprint** | `1.3–1.5 m/s` | `2.55 m/s` walk / `4.15 m/s` sprint | `playerAndVehicles.js:1216` | Much closer (~1.8× real walk) |
| **3rd-Person Camera Distance** | `~3.5–5.5 m` (natural) | **`7.8 m`** (zoomable `4.0–18.0m`) | `playerAndVehicles.js:689` | Slightly pulled back—shrinks perceived size of nearby plazas & people |
| **Camera Vertical FOV** | `50°–58°` (architectural) | **`64°`** (boost `74°`) | `playerAndVehicles.js:1349` | Mild wide-angle foreshortening; dev Eye-Level mode tests **`50°`** |

> **Critical Insight on Gameplay Feel vs. Strict Realism:**  
> Real human walking (`1.4 m/s`) feels great indoors and across a plaza, whereas on a true 1:1 `980m` campus, players exploring for 15 minutes may want a comfortable **stroll around `1.8 – 2.2 m/s`** and a brisk **jog/sprint around `4.5 – 5.5 m/s`** (with golf carts & scooters filling the `10–15 m/s` role!). Testing this exact balance during **Phase B** on a true 1:1 Fred Shaw Plaza + Building 2 + Building 9 calibration area will immediately show what feels both authentic and fun.

---

## 9. Developer Spatial Measurement Mode (Implemented & Hidden in Normal Gameplay)

Implemented in [`src3d/spatialDebug.js`](src3d/spatialDebug.js) (lazy-loaded on demand—**zero bytes / zero UI during normal gameplay**):

- **Activation:** Append `?spatialDebug=1` to the URL (supports `&spatialOrtho=1&spatialOsm=1&spatialBoxes=1&spatialGrid=5m`), OR press **`Alt + Shift + M`** anytime in 3D mode.
- **Capabilities:**
  - **2-Point Click Measurement:** Click `Pick`, then click any two points on campus → displays 3D cyan/coral markers, yellow connecting line, exact distance in **meters and feet**, plus `ΔX` and `ΔZ`.
  - **Live Coordinates & Speed:** Real-time World `(X, Y, Z)`, Plaza-relative `(X, Z)`, 2D Blueprint `(x2d, y2d)`, actual `m/s`, MPH, and ratio to real `1.4 m/s` walking pace.
  - **Walk Route Tracker:** `Start / Pause / Reset` accumulated meters walked, feet, elapsed seconds, and average `m/s`.
  - **Reference Grids:** Toggle `5m` campus grid or `1m` precision grid following the player.
  - **Building Bounding Boxes:** Toggle cyan wireframes around all simulated buildings.
  - **Real-World OSM 1:1 Comparison Overlay:** Toggle true-scale coral OpenStreetMap polygons anchored on Fred Shaw Plaza directly over the live 3D campus!
  - **Perspective Switcher:** Switch instantly between **3rd-Person**, **Eye-Level Architectural Validation (`1.65m`, `50°` FOV)**, and **Overhead Orthographic** (true top-down projection with zoom slider, scroll-wheel zoom, and WASD pan).

---

## 10. Overhead Comparison Analysis

An exact 1:1 meter overhead overlay comparing **Real World OpenStreetMap footprints (coral)** against **Current Simulated Buildings (blue)** anchored at Fred Shaw Plaza `(0, 0)` has been generated in both:
- Vector blueprint diagram: `spatial_overhead_comparison.svg` (artifact directory)
- Live 3D engine orthographic view: `?spatialDebug=1&spatialOrtho=1&spatialOsm=1`

**Primary Visual Findings from Overhead Comparison:**
1. **Concentric Shrinkage Around Fred Shaw Plaza:** Every simulated building sits cleanly in the *correct topological quadrant* relative to Fred Shaw Plaza, but pulled inward toward `(0, 0)` by ~40%—like a photograph zoomed out to 55% while keeping human figures at 100%.
2. **Compressed Core Courtyards:** Fred Shaw Plaza (`56×52m` vs `101×79m`), the Building 6–8 corridor (`32m` vs `47m`), and the Building 9 East Fountain lawn (`10.3m` vs `28.7m`) are the tightest spatial pinches in the central academic core.
3. **Truncated South Approach:** The South Lakes (`85×29.5m` vs `174×60m`) and Main Entrance boulevard (`180m` vs `344.5m`) compress the iconic long drive/walk in from SW 104th Street nearly in half.
4. **Missing Diving Well & Undersized Olympic Pool:** The Aquatic Center currently shows a single `27×14.5m` pool instead of the real `51.3×25.7m` 50m Olympic pool + adjacent `17.8×18.5m` diving well.

---

## 11. Completed Phase B & C Corrections — True 1:1 Campus Distances (Before vs. After)

Per user direction (*"The most important thing to me now is #2. We have to get the distances right. We can worry about the speed after."*), the entire simulated campus has now been upgraded to **true 1:1 real-world meter distances and building footprints** (`WORLD_SCALE_X = 0.42`, `WORLD_SCALE_Z = 0.465`, expanding campus from `600 × 480m` to **`1008 × 893m`**), while preserving walking speed untouched for the next pass and dynamically re-anchoring every interior, doorway, collider, tree, bench, hammock island, skybridge, ramp, courtyard student route, and surrounding neighborhood road.

### Global Scale Accuracy (Before vs. After)

| Metric | Before (Phase A) | After (Phase B/C 1:1) | Target |
|---|---:|---:|---:|
| **Mean Building Width Scale (Game / Real)** | `0.587×` (-41.3%) | **`0.997×` (-0.3%)** | `1.00× (±5%)` |
| **Mean Building Depth Scale (Game / Real)** | `0.506×` (-49.4%) | **`0.992×` (-0.8%)** | `1.00× (±5%)` |
| **Centroid E–W Spacing Regression** | `0.581×` (-41.9%) | **`1.001×` (+0.1%)** | `1.00× (±5%)` |
| **Centroid N–S Spacing Regression** | `0.557×` (-44.3%) | **`1.013×` (+1.3%)** | `1.00× (±5%)` |
| **Olympic Pool Dimensions** | `27.0 × 14.5 m` (-47%) | **`51.2 × 25.6 m`** (Real `51.3 × 25.7 m`, **-0.2%**) | `< 5%` |
| **Diving Well** | Missing | **`17.6 × 17.7 m`** (Real `17.8 × 18.5 m`) | Present |
| **All 15 Surveyed Buildings Dimension Error** | `-21%` to `-60%` | **`0.0%` to `2.9%`** (15 / 15 under 3%) | `< 5%` |

### Verified Building Footprints (After 1:1 Calibration)

| Bldg | Real W × D | New Game W × D | Dimension Error (W / D) | Centroid Shift vs. OSM |
|---|---|---|---|---:|
| **2** | `127.6 × 89.0 m` | **`127.7 × 86.5 m`** | `+0.1% / -2.8%` | `2.5 m` |
| **3** | `96.9 × 92.9 m` | **`97.0 × 91.1 m`** | `+0.2% / -1.9%` | `5.1 m` |
| **4** | `35.1 × 64.8 m` | **`34.4 × 64.2 m`** | `-2.0% / -0.9%` | `0.3 m` |
| **5** | `47.8 × 51.1 m` | **`47.9 × 51.1 m`** | `+0.1% / 0.0%` | `4.8 m` |
| **6** | `82.0 × 67.7 m` | **`81.9 × 67.9 m`** | `-0.2% / +0.3%` | `4.5 m` |
| **G** | `90.7 × 72.2 m` | **`90.7 × 72.1 m`** | `0.0% / -0.2%` | `3.3 m` |
| **8** | `95.3 × 58.3 m` | **`94.9 × 58.1 m`** | `-0.4% / -0.3%` | `3.8 m` |
| **9** | `44.8 × 120.0 m` | **`44.9 × 120.0 m`** | `+0.4% / 0.0%` | `4.2 m` |
| **R** | `98.2 × 41.7 m` | **`98.3 × 41.9 m`** | `+0.1% / +0.3%` | `0.2 m` |
| **M** | `52.5 × 165.4 m` | **`52.9 × 165.5 m`** | `+0.9% / +0.1%` | `2.0 m` |
| **K** | `21.2 × 54.1 m` | **`21.0 × 53.9 m`** | `-1.0% / -0.2%` | `0.1 m` |
| **1** | `46.7 × 48.4 m` | **`46.6 × 48.4 m`** | `-0.2% / 0.0%` | `4.3 m` |
| **100** | `39.2 × 56.5 m` | **`38.6 × 54.9 m`** | `-1.5% / -2.9%` | `3.3 m` |
| **N** | `40.0 × 60.3 m` | **`39.5 × 59.5 m`** | `-1.4% / -1.3%` | `3.7 m` |
| **L** | `107.2 × 74.6 m` | **`107.1 × 73.5 m`** | `-0.1% / -1.5%` | `0.8 m` |

### Verified Landmark Routes (Before vs. After)

| Route | Real Straight | Before | After | Final Error |
|---|---:|---:|---:|---:|
| **Fred Shaw Plaza → Building 9 entrance** | `57.6 m` | `34.9 m` (-39.4%) | **`55.7 m`** | **`-3.2%`** |
| **Fred Shaw Plaza → Building 2 entrance** | `45.0 m` | `28.5 m` (-36.7%) | **`46.5 m`** | **`+3.2%`** |
| **Fred Shaw Plaza → Building 8 Food Court** | `138.7 m` | `89.3 m` (-35.6%) | **`139.2 m`** | **`+0.4%`** |
| **Building 2 → Building 9 (entrances)** | `72.7 m` | `46.6 m` (-36.0%) | **`69.1 m`** | **`-4.9%`** |
| **Building 2 → Building 6 (entrances)** | `78.0 m` | `47.8 m` (-38.7%) | **`79.8 m`** | **`+2.3%`** |
| **Building 2 → Building R (north → west)** | `146.8 m` | `124.2 m` (-15.4%) | **`145.4 m`** | **`-0.9%`** |
| **Building 8 → Building 9** | `142.3 m` | `94.7 m` (-33.4%) | **`142.6 m`** | **`+0.2%`** |
| **Building 9 → Fountain (east courtyard)** | `28.7 m` | `10.3 m` (-64.1%) | **`29.1 m`** | **`+1.3%`** |
| **Building 6 → Building 8 (Food Court)** | `46.7 m` | `32.0 m` (-31.5%) | **`44.9 m`** | **`-3.9%`** |
| **Building G → Swimming Pool** | `13.3 m` | `17.7 m` (+33.6%) | **`13.4 m`** | **`+1.0%`** |
| **Building M → Building N** | `18.9 m` | `15.7 m` (-16.8%) | **`25.2 m`** | `+33.2%`* |
| **South Entrance (SW 104th) → Fred Shaw Plaza** | `344.5 m` | `180.0 m` (-47.8%) | **`339.6 m`** | **`-1.4%`** |

*\*Note on M → N:* Both Building M (shift `2.0 m`) and Building N (shift `3.7 m`) match their true GPS centroids; the `+6.3 m` edge-to-edge difference comes from axis-aligned simplification of Building M's `-2.78°` true-north bearing over its `165.5 m` length (`165.5 × sin(2.78°) ≈ 8.0 m` skew).

### Next Pass (Pending User Go-Ahead): Walking Speed & Camera Calibration
Walking speeds (`playerAndVehicles.js`) were intentionally kept unchanged for this distance pass. Once you walk the true 1:1 campus, we can tune Between Classes exploration walk/jog speed (e.g., `2.0–2.4 m/s` stroll, `5.0–6.0 m/s` jog) and camera distance/FOV as a dedicated follow-up pass.

---

## 12. Remaining Uncertainties & In-Person Campus Visit Checklist

The following details **cannot** be resolved to sub-meter accuracy from OSM aerial footprints alone and are ideal for quick measurement or photos on your next walk on campus:

- [ ] **Ground-Floor Wall Setbacks vs. Roof Overhangs:** Measure how far the ground-floor glass walls sit inward from the 2nd/3rd-floor roof fascia on **Building 2** (north & south rotations), **Building 6** (cantilevered 3rd floor), and **Building 9** (west breezeway).
- [ ] **Fred Shaw Plaza Sub-Dimensions:** Pace or measure (a) the clear walkway width between the **Royal Palm / Hammock Island** and the **Pavilion steps**, and (b) the exact diameter of the **Building 9 East Courtyard Fountain** basin.
- [ ] **Staircase & Ramp Widths:** Exact widths of the **Fred Shaw Plaza north concrete ramp**, **Building 3 lawn terrace steps**, and **Building G sandstone entrance steps**.
- [ ] **Doorway & Breezeway Clear Heights:** Verify ground-floor soffit height under **Building 2 West waffle-slab breezeway** (currently `~4.4m`) and **Building M west colonnade** (currently `5.0m`).
- [ ] **Timed Benchmark Walks (with phone stopwatch or our Developer Walk Tracker):**
  - [ ] Building 2 north doors → Building 9 west doors (normal teaching-day pace)
  - [ ] Building 6 north doors → Building 8 Food Court / Bookstore portico
  - [ ] Building 2/9 → Building R west entrance along the Pine Rockland walk
  - [ ] South Entrance (`#BeMDC` sign) → Fred Shaw Plaza
- [ ] **NW Preserve & Facilities (`Building E`, Nursery, Maintenance):** Verify exact building footprints & trail bridge span, since OSM lacks named building polygons for those three structures.
