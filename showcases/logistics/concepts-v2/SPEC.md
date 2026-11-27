# Varden Freight, the interactive world: the creator's spec (2026-11-26)

Pasted by the creator with the four concept screens in this folder (`1-network.png`, `2-charlotte.png`,
`3-fleet.png`, `4-offices.png`) and the words: "I want this level of fidelity like on screenshots, if needed look for 3d
models on internet or use blender for 3d model sculpturing and baking scene light". Kept as given, only laid out.

The interactive world for Varden Freight is structured as a single-page spatial web application—an always-live 3D architectural environment where camera choreography, real-world editorial photography, and Swiss telemetry UI work together as both a brand flagship and a B2B sales tool.

## 1. Spatial Architecture & Navigation Model

Rather than forcing users down one linear path, the experience operates across three zoom tiers controlled by a persistent frosted-glass top navigation bar (Network, Fleet, Offices, Case Studies, plus Request Quote and Guided Tour).

| Spatial Tier | Camera Scope | Purpose | Transition Trigger |
|---|---|---|---|
| Tier 1: Macro Network | Full East Coast corridor (Savannah to Boston) | Communicate scale, lane density, seasonal resilience, and multimodal coverage at a glance. | Default landing state or clicking Network / pressing Esc. |
| Tier 2: Regional Corridor | Metro cluster (e.g., Newark/NYC Harbor, Mid-Atlantic) | Show port proximity, highway interconnects, and regional office/dispatch footprints. | Clicking Offices or zooming into a multi-node metro area. |
| Tier 3: Micro Diorama & Asset Studio | Individual facility (Charlotte Cross-Dock) or isolated 3D cutaway (Reefer Truck) | Deliver operational proof—pairing interactive 3D architecture with real photography, specs, and conversion CTAs. | Clicking any city pin, office badge, or switching to the Fleet tab. |

Dual-Mode Exploration:

- Free Explore (Default): Users pan, hover, filter, and dive directly into any hub, fleet asset, or office.
- Guided Tour (Optional Pill): Triggers a 60-second choreographed camera walkthrough hitting one proof point per pillar (Network → Charlotte Cross-Dock → Chilled Reefer → Newark Control Tower → Quote), pausable at any moment so the user can take control.

## 2. Module-by-Module Interactive Blueprint

### A. Network Command Canvas (Network)

- Interactive 3D Map: Matte alabaster terrain with fine topographic contours, midnight-navy bathymetric ocean, and spline-animated amber freight routes with continuous directional light trails.
- Dynamic HUD & Cargo Filter (All | Containers | Chilled | Vehicles): Selecting a cargo type dynamically recalculates the top-left dark-glass KPI panel (e.g., swapping total shipments for cold-chain temp compliance), dims irrelevant lanes, and highlights matching hubs.
- Hover Preview Badges: Hovering any city node pops a compact architectural pill featuring a circular real-world photo thumbnail, hub code, and live status dot (Live / High Capacity).
- Seasonal Volume Scrubber (Jan – Dec): Dragging or playing the bottom area-chart scrubber animates seasonal freight volume along the map corridors and updates monthly on-time SLA figures—proving reliability during Q4 retail peaks and winter weather.

### B. "Blueprint-to-Reality" Facility Deep-Dive (Hub Click)

- 58 / 42 Viewport Split: Clicking a hub smoothly glides the camera into its 3D isometric diorama and shifts the focal center left (58% width) as the white frosted Facility Dossier slides in from the right (42%).
- 3D Reality Hotspots (+ Pins): Each facility diorama includes 2–3 pulsing amber pins anchored to operational zones (dock doors, automated sortation bay, yard gate, cold storage). Clicking a pin opens a dark-glass floating photo card with a crisp vector leader line and a single proof metric (e.g., 47 min avg. cross-dock turn).
- Facility Dossier Stack:
  - Full-bleed daylight editorial photo of the real facility with an overlaid status pill (CHARLOTTE HUB · CLT-04 · ACTIVE).
  - 2×2 tabular KPI grid (Sq. Ft., Dock Doors, Avg. Turnaround with delta badge, Order Accuracy).
  - Certification badges (ISO 9001, C-TPAT, FSMA) and a peak-vs-current throughput bar.
  - Dual conversion bar: Download Spec Sheet (gated or instant PDF) and Quote This Lane (pre-fills origin/hub in the quote drawer).

### C. Fleet & Equipment Explorer (Fleet)

- Studio Cutaway Stage: Transitions the map background into a clean alabaster precision-grid turntable featuring a translucent 3D cutaway of the selected equipment class (Containers, Chilled, Vehicles, or Last-Mile EV). Users can click-drag to orbit 360° or click preset angles.
- Interactive Technical Callouts: Glowing leader lines anchored to 3D subsystems (dual-zone cooling unit, GPS/IoT roof dome, aerodynamic skirts) highlight the corresponding hardware section when hovered.
- Real-World Bento Dossier: Pairs a daylight highway photograph of the branded truck with a close-up hardware photo (e.g., digital -18.2°C reefer display), a live stability sparkline, fleet-wide ESG/compliance stats (420 Reefer Units, 99.8% Temp Compliance, 18% Lower CO₂), and a Book Cold-Chain Capacity CTA.

### D. Offices, Control Tower & Human Proof (Offices)

- Architectural Distinction: Swaps warehouse nodes for elevated glass office pins differentiating HQ & 24/7 Control Towers, Customs Brokerage Desks, and Regional Sales Offices.
- Operations & People Dossier: Displays real editorial photography of the 24/7 dispatch floor alongside response metrics (< 4 min Response SLA, 24/7/365 Live Dispatch, 14 Dedicated Leads).
- Executive Trust Card: Anchors every region to a real human leader (natural portrait photo, name, title, and a one-sentence operational guarantee) above Schedule Control Tower Tour and Contact Regional Desk.

### E. Multi-Vertical Case Studies (Case Studies)

- Vertical Story Switcher: Upgrades the original linear delivery follower into 3–4 buyer-specific journeys—for example, Retail & Coffee (Savannah → Brooklyn), Cold-Chain Pharma (Atlanta → Boston), and Automotive Parts (Norfolk → Harrisburg).
- Synchronized Waypoint Timeline: As the camera tracks the shipment across stops, users see real proof photography at each handoff (port crane, driver relay, retail unloading) alongside cumulative transit time, carbon savings, and cost-per-mile benchmarks, concluding with Quote a Similar Lane.

## 3. Visual, Photography & Motion System

Core Design Tokens:

- Surfaces: Cool Matte Alabaster (#F4F6F9) for terrain and daylight cards; Deep Midnight Navy (#0B1220) for ocean depth and high-contrast telemetry modules; rgba(255, 255, 255, 0.78) with backdrop-filter: blur(20px) and 1px crisp hairlines for floating glass panels.
- Accents: Signal Amber (#F59E0B) strictly reserved for active routes, live pins, active nav indicators, and primary CTAs; SLA Emerald (#10B981) strictly for verified status dots and positive performance deltas.
- Typography: Clean Swiss neo-grotesk (e.g., Inter or Neue Haas Grotesk) for UI copy paired with tabular lining figures (font-variant-numeric: tabular-nums) so numbers never jitter when scrubbing timelines or switching filters.

Photography Integration Rules:

- Consistent Art Direction: Shoot or grade all operational photography in bright, slightly cool natural daylight so architectural interiors, trucks, and portraits harmonize with the alabaster 3D world.
- Strict Containment: Photos never float raw over the 3D terrain; they always sit inside framed glass cards, circular hover badges, or leader-line callout frames with subtle ambient shadow depth.

Motion & Camera Physics:

- Camera Transitions: Spring-damped cubic-bezier fly-tos (900ms–1200ms) with slight arc elevation so users never lose geographic context when diving from the East Coast into a building.
- Viewport Reframing: Whenever a right-hand dossier drawer opens (420px–520px wide), the 3D camera target automatically applies a horizontal screen-space offset so the building or truck stays optically centered in the visible left canvas.
- Ambient Micro-Motion: Subtle continuous truck flow along splines, gentle pulsing halos on active + hotspots, and micro-animated telemetry sparklines keep the world feeling alive even when idle.

## 4. Commercial Engine, Deep-Linking & CMS Schema

To make this an active revenue tool for sales teams—not just a static brand microsite—wire every state to shareable data and CRM capture:

- URL Deep-Linking for Account Executives: Every view writes clean query parameters to the URL (e.g., vardenfreight.com/explore?view=hub&id=clt-04&cargo=chilled). Sales reps can paste tailored links into RFP decks or cold outreach so a pharma buyer lands directly on the Chilled Reefer cutaway or Newark Control Tower.
- Context-Aware Lead Capture: Clicking any CTA (Quote This Lane, Book Cold-Chain Capacity, Contact Northeast Desk) opens a sleek slide-over form pre-populated with the user's current context (selected hub, cargo filter, or active case study) and routes the lead directly to the matching regional sales desk in HubSpot/Salesforce.
- Decoupled Headless CMS: Store all non-3D data—real photos, KPI numbers, executive profiles, certification tags, case study copy, and PDF spec sheets—in a headless CMS (e.g., Sanity or Contentful). Marketing teams can update quarterly metrics, swap facility photos, or launch a new hub dossier without touching 3D geometry or engineering code.

## 5. Technical Stack & 12-Week Production Plan

Recommended Stack:

- 3D & WebGL: React / Next.js + Three.js (React Three Fiber) for full camera/shader control, paired with GSAP for timeline-synchronized camera fly-tos and Framer Motion for frosted-glass UI drawers.
- 3D Asset Pipeline: Modeled and baked in Blender (ambient occlusion + soft daylight lightmaps baked into textures for studio-grade lighting at 60fps), exported as GLB with Draco geometry compression and KTX2/Basis textures.
- Performance & Mobile Strategy: Keep initial Macro Map load under 10–12 MB; lazy-load Tier 3 facility dioramas and fleet cutaways in the background on hover/intent. On mobile screens (< 768px), keep the interactive 3D canvas pinned in the top 45% of the screen and convert right-hand dossiers into swipeable bottom sheets.

Phased Production Roadmap:

- Weeks 1–2 — Discovery, Information Architecture & Content Audit: Lock the hub list (start with 3–4 hero facilities + 1–2 offices + 2 fleet cutaways for MVP), audit real company photography or schedule a 2-day architectural/fleet photoshoot, and finalize KPI data sources and CRM routing.
- Weeks 3–4 — UX Wireframes, Visual Design System & Motion Prototype: Finalize Figma screens for all 5 views (desktop + mobile), design token library, photo grading presets, and a clickable camera-timing prototype.
- Weeks 5–8 — 3D Asset Production & Core WebGL World: Build and bake the East Coast topographic/bathymetric map, spline traffic system, hero facility dioramas, and translucent fleet cutaways; implement the React Three Fiber camera rig and dynamic HUD filters.
- Weeks 9–10 — Dossier UI, CMS Wiring & Commercial Hooks: Connect headless CMS schemas, build the Blueprint-to-Reality hotspot cards, executive profiles, deep-link URL router, and context-aware quote/tour forms.
- Weeks 11–12 — Optimization, QA & Launch Enablement: Compress textures/meshes for 60fps across mid-tier laptops, add graceful WebGL fallback for low-power devices, instrument analytics (tracking which hubs, fleet types, and hotspots convert best), and train the sales team on deep-linking.
