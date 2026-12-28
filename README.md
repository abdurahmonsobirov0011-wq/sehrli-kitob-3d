# The Enchanted Book — A Magical Snow Globe

An interactive, real-time 3D web experience built **100% procedurally from scratch** using **HTML5, CSS3, JavaScript (ES6+), Three.js, GSAP, WebGL, and Vite**.

Zero external 3D models, zero Blender/Mixamo assets, zero videos or GIFs — every mesh, texture, shader, particle system, animation, and musical chime is generated directly in code.

## Highlights

- **Antique Burgundy Leather Book**: Procedurally generated pebbled leather bump/albedo textures, embossed antique gold filigree medallion, 3D brass corner hardware, ribbed curved spine, gilded page blocks, and 14 individually curved flipping sheets.
- **Multi-Tiered Golden Pedestal**: Stepped metallic gold `LatheGeometry` with burgundy velvet gallery inlay, pearl bead trims, crystal cabochons, and radial mandala seal.
- **Symmetrical Vintage Candlesticks**: Turned brass profiles, beeswax pillars with melted drips, custom GLSL swaying/flickering flames, additive amber halos, and synchronized flickering `PointLight`s.
- **Crystal Glass Snow Globe**: Dual-layer museum crystal glass combining `MeshPhysicalMaterial` clearcoat with a custom GLSL Fresnel reflection shader (dual warm candle specular highlights + cool winter arc) that keeps the inner scene crystal clear and distortion-free.
- **Vintage Bollywood-Inspired Miniature Dancer**: Anatomically proportioned articulated rig built from Three.js primitives, sculpted expressive face (eyes with catchlights, brows, nose, smiling lips, retro wavy hair), crimson-and-gold brocade sherwani with swaying coat tails, flowing silk sash, and continuous multi-phrase procedural dance choreography.
- **Winter Snowfall & Magic Dust**: Contained swirling snowflake particles inside the glass dome (420 desktop / 280 mobile) plus ambient shimmering golden embers outside.
- **9-Phase Cinematic GSAP Sequence**:
  1. Magic Appearance
  2. Book Appearance
  3. Book Opening
  4. Golden Platform
  5. Candle Appearance
  6. Snow Globe
  7. Dancing Character
  8. Snowfall
  9. Cinematic Camera
- **Full Interactive Controls**: Replay Animation, Open/Close Book, Pause/Resume Dance, Snow Intensity slider, bidirectional Camera Zoom slider, Reset Camera, and procedural Web Audio API music-box Sound On/Off.
- **Responsive & Mobile-Optimized**: Automatic portrait/landscape camera framing, adaptive pixel ratio, optimized shadow maps/particles, touch `OrbitControls`, and collapsible mobile control drawer.

## Project Structure

```
kitob/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.js
    ├── scene.js
    ├── camera.js
    ├── renderer.js
    ├── lighting.js
    ├── book.js
    ├── pages.js
    ├── bookDecorations.js
    ├── pedestal.js
    ├── candles.js
    ├── snowGlobe.js
    ├── humanCharacter.js
    ├── humanFace.js
    ├── characterClothes.js
    ├── danceAnimation.js
    ├── snowParticles.js
    ├── animationController.js
    ├── interaction.js
    └── style.css
```

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```
