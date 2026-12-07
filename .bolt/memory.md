# Project memory

## Product intent & audience

- Medieval settlement RPG **Halwick: From Ruin to Realm**; mobile-first portrait one-handed play + desktop phone-shaped column; no combat, monetization, energy, or ads. Audience: prototype testers.
- Phases through 2A-4 complete; **Phase 2B complete**: blue-terrain fix + manufacturing/agricultural production indicators. 201 tests pass (194 + 7 new), typecheck clean, lint 0 errors/11 old warnings, production build succeeds. Still never played in a browser or on mobile.
- Core goal: all Territory 1–20 buildings eventually reach level 20 using cross-territory resources.

## Brand personality & voice

- Cozy medieval-fantasy tone; grounded, not epic or combative. Concise contextual UI copy; completion reports explain causes plainly with honest caveats.

## Visual design & UX direction

- Theme: parchment, wood, muted gold, natural green; royal blue + gold buttons/crest; golden tree crest on title/loading screens.
- HUD: top — hero banner, level/XP, gold, backpack; bottom-left joystick; bottom-right interaction + Pack/Skills/Options.
- Building visuals: shared parts library, 24 flat shared colors, no textures/animations. 5 visual stages (Restored→Masterwork); ruins hidden until discovered; cosmetic variants from stable IDs.
- **Production indicators (2B)**: floating markers above Sawmills, Smelters, wheat farms. Active: item icon + compact progress bar. Ready: green tick + quantity, shown simultaneously with progress. Output full: amber "!" outline + quantity, no progress bar. Stopped/out-of-input retain ready tick if output remains; idle/empty → no indicator. Farms: wheat icon + growth bar → tick + amount until harvested. Never over unrestored ruins; sit higher at higher building stages; not tappable, no input interception. No indicators on natural gathering nodes/individual trees/rocks.
- Preserved signatures: cottage blue roof/shutters/flower boxes; old man's weathered dark thatch; parchment fog-of-war atlas; talk box with portrait; "I'm Stuck" recovery.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind + lucide-react + Three.js; `@/` alias; no extra UI packages. Three slot saves; no accounts/cloud. Tests never weakened; contributions/discoveries persist.
- **Blue terrain root cause (fixed 2B)**: ground sheet had fixed size set when world ended mid-Willowbrook; sky color showed through south of it (sharp green/blue line; movement unaffected). Fix: ground size derived from territory extents (auto-covers future territories); not save-stored, applies to existing + new adventures. Ground now ~2× vertices (small mobile render cost). Affected: ~half of Willowbrook, all of Oakgrove, Limestone Hollow, Copper Creek, Harvest Crossing; Territories 1–5 ground points unchanged; water/scenery/buildings/resources/roads/walk areas untouched.
- **Indicator implementation (2B)**: reusable system — `src/game/core/indicators.ts` + `src/game/render/ProductionIndicators.tsx`; each marker polls existing production/growth state 4×/sec (no independent timers), redraws only on visible change, off-screen/distant markers not updated, no accumulation when traveling. Info-only: no taps, no changed interaction distances; menus remain the way to collect/harvest.
- Manufacturing (Sawmill): 2 wood → 1 plank/5s; caps input 100/output 50 (+5%/lvl); speed +3%/lvl; offline 25%; continues across territories; physical presence to interact. Smithing (2A-4): Copper Axe 40 oakwood/30 copper ore/750g; Copper Pickaxe 25 oakwood/45 copper ore/750g; incremental deposits shared across all eligible Blacksmiths; instant craft when complete; copper power 15 vs stone 5; 60 char XP; extra Blacksmiths after original restored (110w/140s/12 planks). Level 5 reserved for iron.
- Territory unlock: Travel Post + key level-1 buildings; regional workshop +2%/lvl, max 20. Reusable territory architecture (`territories.ts`, `territoryValidation.ts`).
- Resources: 3,326 spots preserved across all 10 territories (2B verified in tests).
- Developer priorities: efficiency, reuse systems, no balancing changes; no walkthroughs/screenshots; preserve tokens for upcoming physical mobile playtesting.
- Out of scope: Territory 11+, population/refugees/workers, gems/boosts/monetization, economy rebalancing, iron equipment.

## Open questions & assumptions

- **Unplayed/unverified in browser/mobile**: 2B markers on real device (size/readability), far southern ground edge in fog, larger ground cost on older phones, indicator font fallback (standard font if game font not loaded), save migration in a live session.
- Known prior issue Willowbrook blue terrain: **fixed in 2B** but visually unverified.
- Prior lesson stands: tests can pass while missing live-engine failure modes; validate against real collider builder/generated world and reloaded saves.
- Deferred: iron equipment, Territory 11–20, population/refugees, workers, cross-device saves, purchases, Village Hall celebrations.