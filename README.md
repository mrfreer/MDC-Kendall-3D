# MDC Kendall 3D — Vice City Edition (+ 2D WebAssembly Classic)

An interactive, mobile-first **3D Three.js / WebGL2** recreation of **Miami Dade College — Kendall Campus** paired with a seamless 1-click toggle to the original **C++17 / WebAssembly 2D Campus Dash** arcade game.

- **Direct 3D Launch:** **https://mdc3d.freerschool.com/**
- **2D Classic + 3D Toggle:** **https://campusdash.freerschool.com/**

## Highlights

- **Authentic MDC Kendall Architecture (1:1 Map Scale):** All 18 Kendall buildings recreated from the campus blueprint—highlighting Hilario Candela's 1960s **Tropical Brutalism** (board-formed precast concrete, recessed ground-floor colonnade breezeways, cantilevered waffle-slab roof plates, 3D *brise-soleil* sun-fins, elevated skybridges) alongside Perkins+Will's contemporary cantilevered glass **Building R**, **Building 100 Starbucks** patio, **Fred Shaw Plaza** fountain, **Parking Garage L**, **Aquatic Center Pool**, **Environmental Center** boardwalk, and athletic complexes.
- **Miami Heat, Humidity & Vice City Atmosphere:** Custom GLSL sky dome, animated reflective water shader, heat shimmer haze, humid sun motes, and 4 live weather/time presets (**Vice Golden Hour**, **Blazing 2PM Heat**, **Miami Neon Night**, **5-Minute Miami Sunshower**).
- **South Florida Birds (`0/6`) & Plants/Trees (`0/8`) Field Guides:** Spot animated Muscovy Ducks, White Ibises, Monk Parakeets, Herons/Anhingas, Mockingbirds, and Laughing Gulls—plus identify 8 botanically sculpted South Florida species (Cuban Royal Palm, Royal Poinciana, Southern Live Oak with Spanish moss, South Florida Slash Pine, Gumbo-Limbo, Saw Palmetto, Bougainvillea, and native Coontie Palm).
- **Living Campus — Bilingual Students & Real MDC Kendall Professors:** 75+ randomized Miami Spanish, Spanglish, and "bro" English student lines alongside 6 real celebrated MDC Kendall faculty members sharing 40+ verified MDC Kendall, Miami Dade College, and Miami history & ecology facts via floating speech bubbles and Web Speech synthesis.
- **Dynamic Live Campus Events:** Organically rolls authentic MDC events each visit (or switch on demand via Trips & Events): **MDC Sharks Live Soccer Match**, **Hispanic Heritage Month**, **Black History Month**, **Haitian Heritage Month**, and **Kendall STEM & Makerspace Expo**.
- **Gameplay & Mobile-First Performance:** 3rd-person and 1st-person cameras, drivable Campus Golf Carts & Vice Neon E-Scooters, all 8 Campus Dash 3D Time Trials, GPU-instanced foliage & cars with vertex-shader wind sway, procedural spatial Web Audio + 3-station Vice City Radio, and dual-thumb touch controls built for iPhone/Android browsers.

## Controls

| Action | Desktop | Mobile (iPhone / Android) |
|---|---|---|
| Move | `W` `A` `S` `D` / Arrows | Left-Thumb Analog Joystick |
| Look Around | Drag Mouse / `Q` | Right-Thumb Swipe |
| Sprint / Jump | `Shift` / `Space` | `SPRINT` / `JUMP` buttons |
| Chat / Spot Bird / Identify Plant | `E` | `CHAT / SPOT / PLANT` button |
| Drive / Exit Golf Cart or Scooter | `F` (`H` to honk) | `DRIVE / EXIT` + `📯` buttons |
| Toggle 3rd / 1st Person | `V` | `🎥` Top Bar Button |
| Cycle Miami Weather | `T` | `🌴` Top Bar Button |
| Switch Vice City Radio | `N` | `📻` Top Bar Button |
| Birds / Plants Field Guides | `B` / `P` | `🦜` / `🌿` Top Bar Counters |

## Local Development & Deployment

```bash
npm install
npx vite          # Local dev server (open /?mode=3d to jump straight to 3D)
npx vite build    # Production bundle via @cloudflare/vite-plugin
npx cf deploy     # Deploy to campusdash.freerschool.com & mdc3d.freerschool.com
```

Original C++17 desktop source: [mrfreer/Campus-Dash](https://github.com/mrfreer/Campus-Dash).
