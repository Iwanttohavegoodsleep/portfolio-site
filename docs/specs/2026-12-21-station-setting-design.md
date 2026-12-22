# Setting design: Tsukimidai station (approved 2026-12-21)

Reference mockup: `mockups/station.html` (generator `mockups/station.mjs`).

## Intent
A playful, cat-like vampire girl hanging around a quiet Japanese place at night, watching the visitor.
The setting is **in the city, but with the calm of the countryside**: not empty, not crowded.

## The scene
- **Tsukimidai (月見台) station**, a small local stop on the quiet edge of the city, under a big moon.
- **Far away:** the city skyline and a radio tower glow low on the horizon (left). Hills on the right.
- **Station:** short canopy with two lights, a wooden shelter with a bench, the station name board,
  a timetable, a phone, a vending machine, one lamp post, a back fence with grass, two lit houses behind it,
  a tree, telephone poles and wires.
- **River + bridge:** the platform ends at a **steel truss railway bridge**. The river crosses **under** the
  tracks (in 3D it runs away on both sides of the bridge), between **grassy embankments** with a
  **lamp-lit walking path** on top. The **last train** crosses the bridge, its lit windows reflected in the water.
- **Life:** fireflies over the bank, moon and lamp reflections in the river.

## Layout update (user, 2026-12-22): replaces the objects, sections and spots below
Open countryside platform (mockup C) in dark wood, roof tiles and paper (mockup B); no big canopy, no vending machine.
Left to right: name board = About · phone = Contact · lamp post · timetable = Education · tiled shelter = Projects ·
departure board with the commit graph = GitHub · lockers under it = Skills · stamp stand = Certificates.
Her spots: name board, bench by the cat, on the departure board, leaning on the lamp post.

## Clickable sections (old)
About = station name board · Projects = wooden shelter · Education = timetable · GitHub = vending machine ·
Contact = phone · Skills = lamp post.

## Her spots, old (she moves between them)
Platform edge by the vending machine · the bench · on top of the station sign · sitting on the riverbank slope ·
walking the river path. (Ready-made Mixamo animations only; see `skills/r3f-diorama`.)

## Approaches considered
T1 suburban station with arriving train (too busy/cinematic), T2 rice-field station (too empty),
T3 elevated city station (too full), T4 inside the carriage (too little to explore). **Chosen:** a mix
of T2's calm and T3's city, plus option 2 for the water (river + railway bridge) over a small canal or no water.

## Left to the builder
Exact 3D models and layout, camera framing.

## Passing train (user request)
- Every **2–4 minutes (random)** a train passes through: it comes in from one side, runs along the tracks in
  front of the platform without stopping, crosses the bridge and leaves. Direction alternates.
- Between passes the tracks and bridge are empty (the mockup shows one mid-crossing).
- While it passes: its lit windows sweep light across the platform and shimmer in the river; the crossing light
  blinks; her hair and coat sway in the wind (the model's spring bones); she turns to watch it, and sometimes waves.
- If sound is on (off by default): a soft rumble and a far-off crossing bell.
- Visitors who opened a section aren't interrupted: the text box stays readable on top.
