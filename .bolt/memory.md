# Project memory

## Product intent & audience

- Medieval settlement RPG **Halwick: From Ruin to Realm**; mobile-first portrait one-handed play + desktop phone-shaped column; no combat, monetization, energy, or ads. Audience: prototype testers.
- Phases through 2A-4 + **Phase 2B complete** (blue-terrain fix + manufacturing/agricultural production indicators). 201 tests pass, typecheck clean, production build succeeds. Still never verified played in a browser or on mobile.
- Core goal: all Territory 1–20 buildings eventually reach level 20 using cross-territory resources.

## Brand personality & voice

- Cozy medieval-fantasy tone; grounded, not epic or combative. Concise contextual UI copy; completion reports explain causes plainly with honest caveats.

## Visual design & UX direction

- Theme: parchment, wood, muted gold, natural green; royal blue + gold buttons/crest; golden tree crest on title/loading screens.
- HUD: top — hero banner, level/XP, gold, backpack; bottom-left joystick; bottom-right interaction + Pack/Skills/Options.
- Building visuals: shared parts library, 24 flat shared colors, no textures/animations. 5 visual stages (Restored→Masterwork); ruins hidden until discovered; cosmetic variants from stable IDs.
- **Production indicators (2B)**: floating markers above Sawmills, Smelters, wheat farms. Active: item icon + progress bar; Ready: green tick + quantity (simultaneous with progress); Output full: amber "!" + quantity, no bar. Stopped/out-of-input retain ready tick if output remains. Farms: wheat icon + growth bar → tick + amount. Never over unrestored ruins; sit higher at higher stages; not tappable. None on natural gathering nodes.
- Preserved signatures: cottage blue roof/shutters/flower boxes; old man's weathered dark thatch; parchment fog-of-war atlas; talk box with portrait; "I'm Stuck" recovery.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind + lucide-react + Three.js; `@/` alias; no extra UI packages. Three slot saves; no accounts/cloud. Tests never weakened; contributions/discoveries persist.
- **Blue terrain fixed (2B)**: ground sheet had fixed size from when world ended mid-Willowbrook; sky showed south of it. Fix: ground size derived from territory extents (auto-covers future territories); applies to existing + new adventures. Ground now ~2× vertices. Willowbrook south half, Oakgrove, Limestone Hollow, Copper Creek, Harvest Crossing affected; Territories 1–5 ground points unchanged.
- **Indicator implementation (2B)**: `src/game/core/indicators.ts` + `src/game/render/ProductionIndicators.tsx`; markers poll production/growth state 4×/sec, redraw only on visible change, skip off-screen/distant; info-only, menus remain the way to collect/harvest.
- Manufacturing: Sawmill 2 wood → 1 plank/5s, caps input 100/output 50 (+5%/lvl), speed +3%/lvl, offline 25%, cross-territory, physical presence to interact. Smithing (2A-4): Copper Axe 40 oakwood/30 copper ore/750g; Copper Pickaxe 25 oakwood/45 copper ore/750g; shared incremental deposits; copper power 15 vs stone 5; 60 char XP; extra Blacksmiths 110w/140s/12 planks. Level 5 reserved for iron.
- Territory unlock: Travel Post + key level-1 buildings; regional workshop +2%/lvl, max 20. Reusable territory architecture (`territories.ts`, `territoryValidation.ts`). Resources: 3,326 spots across 10 territories (2B-verified).
- **Preview debugging (latest)**: user reported preview stuck on "Picking up where you left off". Diagnosis: (1) Bolt project settings listed Halwick as website, not mobile-style app — setting changed to match; (2) first browser load takes ~90s. Advised full tab reload, patient first load, and checking Terminal tab for errors. Error log was empty; fix unverified.
- Developer priorities: efficiency, reuse systems, no balancing changes; no walkthroughs/screenshots; preserve tokens for upcoming physical mobile playtesting.
- Out of scope: Territory 11+, population/refugees/workers, gems/boosts/monetization, economy rebalancing, iron equipment.

## Open questions & assumptions

- **Unplayed/unverified in browser/mobile**: whether the project-type setting change actually resolves the stuck preview; 2B markers on real device (size/readability); far southern ground edge in fog; larger ground cost on older phones; indicator font fallback; save migration in a live session.
- Prior lesson stands: tests can pass while missing live-engine failure modes; validate against real collider builder/generated world and reloaded saves.
- Deferred: iron equipment, Territory 11–20, population/refugees, workers, cross-device saves, purchases, Village Hall celebrations.