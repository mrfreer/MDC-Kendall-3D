# Character Showcase — External Asset Licenses & Sources

All character meshes and skeletal animations in this directory are externally authored assets used for the SkinnedMesh + `THREE.AnimationMixer` prototype showcase:

1. **`student_female.glb` (`Feminine_TPose.glb`) & `student_male.glb` (`Masculine_TPose.glb`)** (Realistic atlased PBR rigged humans, ~11.1k tris, 1 SkinnedMesh / 1 draw call each, 58–60 standard humanoid bones)
   - **Upstream source:** `readyplayerme/animation-library` (official Ready Player Me open-source animation library reference avatars).
   - **License:** MIT / Ready Player Me open-source repository license.

2. **`Michelle.glb`** (Stylized PBR rigged human comparison reference, 28,106 tris, 65 Mixamo joints)
   - **Upstream source:** `mrdoob/three.js` (`examples/models/gltf/Michelle.glb`), originally authored by **Adobe Mixamo** (`Ch03`).
   - **License:** Adobe Mixamo Royalty-Free Terms of Use.

3. **`Xbot.glb`** (Mixamo reference humanoid animation clips: `idle`, `walk`, `run`, `agree`, `headShake`)
   - **Upstream source:** `mrdoob/three.js` (`examples/models/gltf/Xbot.glb`), originally authored by **Adobe Mixamo**.
   - **License:** Adobe Mixamo Royalty-Free Terms of Use (used solely as a skeletal animation source; mesh is never rendered).

4. **`AnimationLibrary_Godot_Standard.gltf` + `.bin`** (46 universal humanoid animations including `Idle_Loop`, `Idle_Talking_Loop`, `Walk_Loop`, `Walk_Formal_Loop`, `Jog_Fwd_Loop`, `Sprint_Loop`, `Sitting_Enter`, `Sitting_Idle_Loop`, `Sitting_Talking_Loop`, `Sitting_Exit`, `Driving_Loop`, `Jump_*`, `Interact`)
   - **Upstream source:** **Quaternius — Universal Animation Library (UAL1)** via `J-Ponzo/gltf-universal-animation-library`.
   - **License:** **CC0 1.0 Universal (Public Domain)** — free for any educational, personal, or commercial use with no restrictions.
