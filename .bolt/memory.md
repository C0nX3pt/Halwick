# Project memory

## Product intent & audience

- Medieval settlement RPG **Halwick: From Ruin to Realm**; mobile-first portrait one-handed play + desktop phone-shaped column; no combat, monetization, energy, or ads. Audience: prototype testers.
- Phases through 2B complete (blue-terrain fix + production indicators); now running under **Expo** framework. 208 tests pass, typecheck clean. Never verified played in a browser or on a real device.
- Core goal: all Territory 1–20 buildings eventually reach level 20 using cross-territory resources.

## Brand personality & voice

- Cozy medieval-fantasy tone; grounded, not epic or combative. Concise contextual UI copy; completion reports explain causes plainly with honest caveats.

## Visual design & UX direction

- Theme: parchment, wood, muted gold, natural green; royal blue + gold buttons/crest; golden tree crest on title/loading screens.
- HUD: top — hero banner, level/XP, gold, backpack; bottom-left joystick; bottom-right interaction + Pack/Skills/Options.
- Building visuals: shared parts library, 24 flat shared colors, no textures/animations. 5 visual stages (Restored→Masterwork); ruins hidden until discovered; cosmetic variants from stable IDs.
- **Production indicators (2B)**: floating markers above Sawmills, Smelters, wheat farms. Active: item icon + progress bar; Ready: green tick + quantity; Output full: amber "!" + quantity, no bar. Farms: wheat icon + growth bar → tick + amount. Never over unrestored ruins; higher at higher stages; not tappable; none on natural nodes.
- Preserved signatures: cottage blue roof/shutters/flower boxes; old man's weathered dark thatch; parchment fog-of-war atlas; talk box with portrait; "I'm Stuck" recovery.

## Decisions, constraints & rationale

- Stack: React + Tailwind + lucide-react + Three.js, now under **Expo**; `@/` alias; no extra UI packages. Three slot saves; no accounts/cloud. Tests never weakened.
- **Expo Go sound fix (latest)**: game crashed in Expo Go on startup — sound system requires a native module Expo Go lacks. Fix: lazy-load sound on first use; if unavailable, run silently. Note: in Expo Go the game runs but audio is silent (platform limit, not a bug); full dev build would restore sound. Fix not verified on device.
- **Blue terrain fix (2B)**: ground sheet size now derived from territory extents (auto-covers future territories); Willowbrook south half, Oakgrove, Limestone Hollow, Copper Creek, Harvest Crossing affected; Territories 1–5 unchanged.
- **Indicators (2B)**: `src/game/core/indicators.ts` + `src/game/render/ProductionIndicators.tsx`; poll 4×/sec, redraw only on visible change, skip off-screen/distant; info-only.
- Manufacturing: Sawmill 2 wood → 1 plank/5s; Smithing: Copper Axe 40 oakwood/30 copper ore/750g, Copper Pickaxe 25 oakwood/45 copper ore/750g; copper power 15 vs stone 5; 60 char XP; level 5 reserved for iron.
- Territory unlock: Travel Post + key level-1 buildings; regional workshop +2%/lvl, max 20. Reusable territory architecture. Resources: 3,326 spots across 10 territories.
- Earlier preview-stuck issue ("Picking up where you left off"): project-type setting changed to mobile-style app; first browser load ~90s. Resolution unverified.
- Developer priorities: efficiency, reuse systems, no balancing changes; no walkthroughs/screenshots; preserve tokens for upcoming physical mobile playtesting.
- Out of scope: Territory 11+, population/refugees/workers, gems/boosts/monetization, economy rebalancing, iron equipment.

## Open questions & assumptions

- **Unverified on device**: Expo Go lazy-sound fix; 2B marker size/readability on real phone; far southern ground edge in fog; larger ground cost on older phones; indicator font fallback; save migration in a live session.
- Prior lesson stands: tests can pass while missing live-engine failure modes; validate against real collider builder/generated world and reloaded saves.
- Deferred: iron equipment, Territory 11–20, population/refugees, workers, cross-device saves, purchases, Village Hall celebrations.