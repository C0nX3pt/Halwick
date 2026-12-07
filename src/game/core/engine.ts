import { AREA, AREAS, activeSlots, areaUpgradeCost } from '@/game/config/areas';
import { BALANCE } from '@/game/config/balance';
import { BUILDINGS, buildingCost, type BuildingId } from '@/game/config/buildings';
import type { RecipeId } from '@/game/config/manufacturing';
import { NODE_TYPES, type NodeTypeDef } from '@/game/config/nodeTypes';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '@/game/config/resources';
import { RUIN, RUINS, farmHarvest, ruinUpgradeCost } from '@/game/config/ruins';
import { EQUIPMENT } from '@/game/config/equipment';
import { SMITH_RECIPE, forgedUid } from '@/game/config/smithing';
import { CONVERSATIONS, type ConversationId } from '@/game/config/dialogue';
import { SKILLS, type SkillId } from '@/game/config/skills';
import { FUTURE_PATH, LAST_TERRITORY, TERRITORIES, TERRITORY, territoryAt, territorySafeSpots, type TerritoryId } from '@/game/config/territories';
import { HOME_TRAIL_POINTS, OLD_COTTAGE, OLD_MAN_SPOT, POND, SITES, LOT_COLLIDER, STRUCTURES, lotCenter, lotKey, siteLots } from '@/game/config/world';
import { bonusTotal } from './bonuses';
import { resolveColliders, type Collider } from './collision';
import {
  available, backpackFree, contributeTowards, isCovered, receive, storageFree, type DeliveryPick,
} from './economy';
import { pendingBuildsOnLot, projectKey } from './projects';
import { CONNECTION, CONNECTIONS } from '@/game/config/connections';
import { PATH_PROJECT, PATH_PROJECTS, PATH_XP, pathCost, pathSite } from '@/game/config/paths';
import { FUTURE_EXIT_DISCOVERY, LANDMARKS } from '@/game/config/discoveries';
import {
  collectFrom, depositInto, ensureManufactories, manufactoryLevel, processManufacturing, returnUnused, setRecipe, startProduction, stopAfterCurrent,
} from './manufacturing';
import type { Cost } from '@/game/config/buildings';
import { take, usedCapacity } from './inventory';
import { bestOwned } from './loadout';
import { ownsEquipment, smithLevel } from './smithing';
import { InputState } from './input';
import { addXp } from './progression';
import {
  farmProgress, gateStatus, isNodePresent, isRestored, lotStatus, nodeArea, nodeYieldTotal, prepCost, respawnSeconds, toolForNode,
} from './rules';
import { areaHidden, connectionHidden, exitHidden, postHidden, revealAfterClearing, revealPathsAfterClearing, ruinHidden, siteHidden } from './discovery';
import {
  AUTO_AT_OLD_MAN, MERCHANT_ENTRY, MERCHANT_SPOT, completeConversation, merchantArrived, milestoneConversation, oldManPending, tickMerchant,
} from './story';
import { createInitialState } from './save';
import { isInsideWalkable } from './terrain';
import type { GameEvent, GameState, Settings, Interaction, NodeRuntime, PlayerRuntime, SellSource } from './types';

/** Where an engine persists its adventure and the app-wide settings. Tests use the default no-op target. */
export interface SaveTarget {
  saveGame(state: GameState): boolean;
  saveSettings(settings: Settings): void;
}

const NO_SAVE: SaveTarget = { saveGame: () => true, saveSettings: () => {} };

const SITE_RADIUS = BALANCE.interaction.site;
const FARM_RADIUS = BALANCE.interaction.farm;
const POST_RADIUS = BALANCE.interaction.post;

export function farmSpot(farmId: string) {
  const r = RUIN[farmId];
  return { x: r.x, z: r.z, territory: r.territory };
}

export interface DialogueRuntime {
  id: ConversationId;
  line: number;
}

/** The merchant while he is walking into Home; `leg` is the next trail point he heads for. */
interface MerchantWalk {
  x: number;
  z: number;
  rot: number;
  leg: number;
  /** Heading to his stall after the first conversation instead of toward the player. */
  toStall: boolean;
}

export class GameEngine {
  state: GameState;
  readonly input = new InputState();
  readonly player: PlayerRuntime = { action: 'idle', tool: null, speed: 0, strikePhase: 0, targetId: null };
  /** World time of each node's most recent strike, for hit animations. */
  readonly hitTimes = new Map<string, number>();
  /** World time each discovery was revealed this session, for reveal animations. */
  readonly revealTimes = new Map<string, number>();
  interaction: Interaction | null = null;
  hint: string | null = null;
  /** Conversation on screen; movement and gathering pause while it is open. */
  dialogue: DialogueRuntime | null = null;
  merchantWalk: MerchantWalk | null = null;
  version = 0;

  private colliders: Collider[] = [];

  /** Current obstacle set (read-only copy) for diagnostics and reachability tests. */
  collidersSnapshot(): readonly Collider[] {
    return this.colliders;
  }
  private velocity = { x: 0, z: 0 };
  private gatherTimer = 0;
  private saveTimer = 0;
  private listeners = new Set<() => void>();
  private eventListeners = new Set<(e: GameEvent) => void>();

  constructor(state: GameState = createInitialState(), private readonly target: SaveTarget = NO_SAVE) {
    this.state = state;
    ensureManufactories(state, Date.now());
    this.rebuildColliders();
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  getVersion = () => this.version;

  onEvent(fn: (e: GameEvent) => void) {
    this.eventListeners.add(fn);
    return () => {
      this.eventListeners.delete(fn);
    };
  }

  private changed() {
    this.version++;
    for (const fn of this.listeners) fn();
  }

  private emit(e: GameEvent) {
    for (const fn of this.eventListeners) fn(e);
  }

  private toast(text: string, tone: 'info' | 'success' | 'warning' | 'level' = 'info') {
    this.emit({ type: 'toast', text, tone });
  }

  private fail(text: string) {
    this.toast(text, 'warning');
    this.emit({ type: 'sfx', name: 'error' });
    return false;
  }

  isUnlocked = (t: TerritoryId) => this.state.territories[t].unlocked;

  get currentTerritory(): TerritoryId {
    return territoryAt(this.state.player.z);
  }

  // ---------- World queries ----------

  isNodeActive(n: NodeRuntime) {
    return isNodePresent(this.state, n) && this.isUnlocked(n.territory);
  }

  skillSpeed(skill: SkillId) {
    const s = this.state.skills[skill];
    return 1 + SKILLS[skill].speedBonusPerLevel * (s.level - 1);
  }

  /** Total gathering speed multiplier: tool x skill x (1 + building/area bonuses). */
  gatherSpeed(def: NodeTypeDef, n: NodeRuntime) {
    const tool = toolForNode(this.state, def);
    const stat = def.skill === 'woodcutting' ? 'woodSpeed' : def.skill === 'mining' ? 'mineSpeed' : null;
    const bonus = stat ? bonusTotal(this.state, stat, { territory: n.territory }) : 0;
    return tool.speed * this.skillSpeed(def.skill) * (1 + bonus);
  }

  private rebuildColliders() {
    const s = this.state;
    const c: Collider[] = [];
    for (const st of STRUCTURES) {
      if ('r' in st.collider) c.push({ kind: 'circle', x: st.x, z: st.z, r: st.collider.r });
      else c.push({ kind: 'rect', x: st.x, z: st.z, hx: st.collider.hx, hz: st.collider.hz });
    }
    // Farmland never blocks movement: crops and abandoned fields are ground level, and a field against a
    // territory boundary must never wall the player in.
    for (const r of RUINS) if (r.kind !== 'farmland' && !ruinHidden(s, r.id)) c.push({ kind: 'rect', x: r.x, z: r.z, hx: r.collider.hx, hz: r.collider.hz });
    for (const l of LANDMARKS) if (s.discoveries[l.id]) c.push({ kind: 'circle', x: l.x, z: l.z, r: l.r });
    for (const t of TERRITORIES) {
      if (!postHidden(s, t.id)) c.push({ kind: 'circle', x: t.travelPost.x, z: t.travelPost.z, r: 0.75 });
      if (t.gate && !this.isUnlocked(t.id)) c.push({ kind: 'rect', x: t.gate.x, z: t.gate.barrierZ, hx: 2.4, hz: 0.4 });
    }
    c.push({ kind: 'rect', x: FUTURE_PATH.x, z: FUTURE_PATH.barrierZ, hx: 2.4, hz: 0.4 });
    c.push({ kind: 'circle', x: POND.x, z: POND.z, r: POND.r - 0.2 });
    c.push({ kind: 'circle', x: OLD_MAN_SPOT.x, z: OLD_MAN_SPOT.z, r: 0.45 });
    for (const n of Object.values(s.nodes)) {
      if (isNodePresent(s, n)) c.push({ kind: 'circle', x: n.x, z: n.z, r: NODE_TYPES[n.typeId].radius });
    }
    for (const b of Object.values(s.buildings)) {
      const site = SITES.find((x) => x.id === b.siteId)!;
      const lc = lotCenter(site, b.lots[0]);
      c.push({ kind: 'rect', x: lc.x, z: lc.z, hx: LOT_COLLIDER, hz: LOT_COLLIDER });
    }
    this.colliders = c;
    this.fixPlayerPosition();
  }

  /** True when (x, z) is a valid standing spot: inside the walkable area and clear of every collider. */
  private standingAt(x: number, z: number, margin = 0) {
    const r = BALANCE.player.radius;
    if (!isInsideWalkable(x, z, r + margin, this.isUnlocked, this.openRoads())) return false;
    const f = resolveColliders(x, z, r, this.colliders);
    return Math.hypot(f.x - x, f.z - z) <= 0.01 + margin;
  }

  /**
   * Predetermined recovery points in the player's current territory, nearest first: the restored Travel
   * Post, then the inner end of each unlocked entrance corridor, then the post site even if not yet
   * restored. All are hand-placed open ground, so recovery has a guaranteed destination. Corridor mouths
   * are inside the territory next to the gate; none of them crosses a barrier, a locked corridor or a
   * locked exit, and a player who has not unlocked a neighbour territory never receives its corridor point.
   */
  private recoveryPoints(x: number, z: number): { x: number; z: number }[] {
    const territory = territoryAt(z);
    const pts = territorySafeSpots(territory, this.state.travelPosts[territory]);
    return pts.filter((p) => {
      const c = CONNECTIONS.find((cc) => cc.between[0] === territory || cc.between[1] === territory);
      if (!c || !this.state.connections[c.id]?.restored) return true;
      const k = c.corridor;
      return !(p.x >= k.minX - 0.5 && p.x <= k.maxX + 0.5 && p.z >= k.minZ - 0.5 && p.z <= k.maxZ + 0.5);
    });
  }

  /** Nearest validated recovery point: walkable ground, clear of every obstacle. */
  private safeRecoverySpot(x: number, z: number): { x: number; z: number } | null {
    let best: { x: number; z: number } | null = null;
    let bestD = Infinity;
    for (const p of this.recoveryPoints(x, z)) {
      if (!this.standingAt(p.x, p.z)) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  /** Moves the player out of invalid or trapped positions after the obstacle set changed. */
  private fixPlayerPosition() {
    const p = this.state.player;
    if (this.standingAt(p.x, p.z)) return;
    const fixed = resolveColliders(p.x, p.z, BALANCE.player.radius, this.colliders);
    if (this.standingAt(fixed.x, fixed.z)) {
      p.x = fixed.x;
      p.z = fixed.z;
      return;
    }
    const spot = this.safeRecoverySpot(p.x, p.z);
    if (spot) {
      p.x = spot.x;
      p.z = spot.z;
    }
  }

  /**
   * "I'm Stuck" recovery: return the player to a predetermined safe location in their current territory —
   * the restored Travel Post when possible. Keeps every possession and never crosses locked barriers.
   */
  recoverPlayer(): boolean {
    const p = this.state.player;
    const wedged = !this.standingAt(p.x, p.z)
      || !this.standingAt(p.x + 1, p.z)
      || !this.standingAt(p.x - 1, p.z)
      || !this.standingAt(p.x, p.z + 1)
      || !this.standingAt(p.x, p.z - 1);
    if (!wedged) return false;
    const spot = this.safeRecoverySpot(p.x, p.z);
    if (!spot) return false;
    p.x = spot.x;
    p.z = spot.z;
    this.player.action = 'idle';
    this.player.targetId = null;
    this.toast('Moved to safe ground nearby', 'success');
    this.save();
    this.changed();
    return true;
  }

  // ---------- Simulation ----------

  update(rawDt: number) {
    const dt = Math.min(rawDt, 0.1);
    const s = this.state;
    s.worldTime += dt;
    this.updateMovement(dt);
    this.updateGathering(dt);
    this.updateWorld();
    this.updateStory(dt);
    this.updateInteraction();
    if (processManufacturing(s, dt, Date.now()) > 0) this.changed();
    this.saveTimer += dt;
    if (this.saveTimer >= BALANCE.save.autosaveSeconds) this.save();
  }

  private openRoads() {
    return CONNECTIONS.filter((c) => this.state.connections[c.id]?.restored).map((c) => c.corridor);
  }

  /** True while standing at any storage depot (home or a restored regional one). */
  atDepot() {
    const it = this.interaction;
    if (!it) return false;
    return it.kind === 'depot' || (it.kind === 'ruin' && RUIN[it.id]?.function === 'depot' && isRestored(this.state, it.id));
  }

  private updateMovement(dt: number) {
    const { speed, radius, turnSpeed } = BALANCE.player;
    const v = this.dialogue ? { x: 0, z: 0 } : this.input.vector();
    const k = 1 - Math.exp(-14 * dt);
    this.velocity.x += (v.x * speed - this.velocity.x) * k;
    this.velocity.z += (v.z * speed - this.velocity.z) * k;
    const p = this.state.player;
    const unlocked = this.isUnlocked;
    const roads = this.openRoads();
    const walk = (x: number, z: number) => isInsideWalkable(x, z, radius, unlocked, roads);

    let nx = p.x + this.velocity.x * dt;
    let nz = p.z + this.velocity.z * dt;
    if (!walk(nx, nz)) {
      if (walk(nx, p.z)) nz = p.z;
      else if (walk(p.x, nz)) nx = p.x;
      else {
        nx = p.x;
        nz = p.z;
      }
    }
    const fixed = resolveColliders(nx, nz, radius, this.colliders);
    if (walk(fixed.x, fixed.z)) {
      p.x = fixed.x;
      p.z = fixed.z;
    }

    const moving = Math.hypot(v.x, v.z) > 0.05;
    this.player.speed = Math.hypot(this.velocity.x, this.velocity.z);
    const target = this.player.targetId ? this.state.nodes[this.player.targetId] : null;
    let desired: number | null = null;
    if (target && this.player.speed < 1.5) desired = Math.atan2(target.x - p.x, target.z - p.z);
    else if (moving) desired = Math.atan2(v.x, v.z);
    if (desired !== null) {
      let d = desired - p.rot;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      p.rot += d * (1 - Math.exp(-turnSpeed * dt));
    }
  }

  /** Nearest node in reach. `usable` = the owned tool can work it. */
  private nodesInReach() {
    const p = this.state.player;
    const range = BALANCE.gathering.range + BALANCE.player.radius;
    let usable: NodeRuntime | null = null;
    let usableD = Infinity;
    let blockedNeeds: string | null = null;
    let any = false;
    for (const n of Object.values(this.state.nodes)) {
      if (Math.abs(n.x - p.x) > 4 || Math.abs(n.z - p.z) > 4) continue;
      if (!this.isNodeActive(n)) continue;
      const def = NODE_TYPES[n.typeId];
      const d = Math.hypot(n.x - p.x, n.z - p.z) - def.radius;
      if (d > range) continue;
      any = true;
      const tool = toolForNode(this.state, def);
      if (!tool.ok) {
        blockedNeeds = tool.needs ?? 'a stronger tool';
        continue;
      }
      const score = n.id === this.player.targetId ? d - 0.5 : d;
      if (score < usableD) {
        usableD = score;
        usable = n;
      }
    }
    return { usable, blockedNeeds, any };
  }

  private setHint(h: string | null) {
    if (h !== this.hint) {
      this.hint = h;
      this.changed();
    }
  }

  private updateGathering(dt: number) {
    const pr = this.player;
    if (this.dialogue) {
      pr.targetId = null;
      pr.tool = null;
      pr.strikePhase = 0;
      pr.action = 'idle';
      return;
    }
    const full = backpackFree(this.state) <= 0;
    const reach = this.nodesInReach();
    const target = full ? null : reach.usable;

    if (full && reach.any) this.setHint('Backpack full. Visit a storage depot.');
    else if (!reach.usable && reach.blockedNeeds) this.setHint(reach.blockedNeeds.startsWith('a ') ? `You need ${reach.blockedNeeds} for this` : `Needs a stronger tool: ${reach.blockedNeeds}`);
    else this.setHint(null);

    if (!target) {
      pr.targetId = null;
      pr.tool = null;
      pr.strikePhase = 0;
      pr.action = pr.speed > 0.4 ? 'walk' : 'idle';
      return;
    }
    const def = NODE_TYPES[target.typeId];
    if (pr.targetId !== target.id) {
      pr.targetId = target.id;
      this.gatherTimer = def.interval * 0.45;
    }
    pr.tool = def.tool;
    pr.action = def.technique;

    this.gatherTimer += dt * this.gatherSpeed(def, target);
    pr.strikePhase = Math.min(1, this.gatherTimer / def.interval);
    if (this.gatherTimer >= def.interval) {
      this.gatherTimer -= def.interval;
      this.strike(target);
    }
  }

  /** One strike: adds tool power to progress and pays out resources proportionally. Exposed for tests. */
  strike(n: NodeRuntime) {
    const s = this.state;
    const def = NODE_TYPES[n.typeId];
    const tool = toolForNode(s, def);
    if (!tool.ok || n.depleted) return 0;
    n.progress = Math.min(def.durability, n.progress + tool.power);
    const shouldHave = Math.floor((n.total * n.progress) / def.durability + 1e-9);
    const want = Math.max(0, shouldHave - (n.total - n.remaining));
    const give = Math.min(want, n.remaining, Math.floor(backpackFree(s) / RESOURCES[def.resource].weight));
    n.remaining -= give;
    s.backpack[def.resource] = (s.backpack[def.resource] ?? 0) + give;
    if (give < want) n.progress = (def.durability * (n.total - n.remaining)) / n.total;

    this.hitTimes.set(n.id, s.worldTime);
    this.emit({ type: 'sfx', name: def.technique });
    this.emit({ type: 'burst', x: n.x, z: n.z, color: RESOURCES[def.resource].color, count: 5, y: 1 });
    if (give > 0) {
      this.emit({ type: 'float', x: n.x, z: n.z, text: `+${give}`, color: RESOURCES[def.resource].color, resource: def.resource });
      const xp = def.xpPerUnit * give;
      this.grantXp(def.skill, xp);
      this.grantXp('character', Math.ceil(xp / 2));
    }

    if (n.remaining <= 0) {
      n.depleted = true;
      n.respawnAt = def.renewable ? s.worldTime + respawnSeconds(s, n) : null;
      this.player.targetId = null;
      this.emit({ type: 'sfx', name: 'deplete' });
      this.emit({ type: 'burst', x: n.x, z: n.z, color: def.tool === 'axe' ? '#5f9e4a' : RESOURCES[def.resource].color, count: 18, y: 0.8 });
      if (!def.renewable) {
        s.stats.nodesCleared += 1;
        const found = revealAfterClearing(s, n.id);
        for (const d of found) {
          this.revealTimes.set(d.id, s.worldTime);
          const mid = d.roads[Math.floor(d.roads.length / 2)];
          const at = d.rects[0] ?? (mid ? { x: (mid[0] + mid[2]) / 2, z: (mid[1] + mid[3]) / 2 } : { x: n.x, z: n.z });
          this.emit({ type: 'discover', id: d.id, x: at.x, z: at.z });
          this.emit({ type: 'burst', x: at.x, z: at.z, color: '#f2c94c', count: 34, y: 1.2 });
          this.toast(`Discovered: ${d.name}`, 'success');
          if (d.note) this.toast(d.note, 'info');
        }
        const paths = revealPathsAfterClearing(s);
        for (const p of paths) {
          this.revealTimes.set(p.id, s.worldTime);
          this.toast(`Found an old path: ${p.name}. Paving it is optional.`, 'info');
        }
        if (found.length > 0) this.emit({ type: 'sfx', name: 'discover' });
        else if (paths.length === 0) this.toast('Cleared for good', 'success');
      }
      this.rebuildColliders();
      this.save();
    }
    this.changed();
    return give;
  }

  grantXp(skill: SkillId, amount: number) {
    const gained = addXp(this.state.skills[skill], amount);
    if (gained > 0) {
      const lvl = this.state.skills[skill].level;
      const p = this.state.player;
      const label = skill === 'character' ? 'Level' : `${SKILLS[skill].name}`;
      this.toast(`${label} ${lvl} reached!`, 'level');
      this.emit({ type: 'sfx', name: 'levelup' });
      this.emit({ type: 'burst', x: p.x, z: p.z, color: '#f2c94c', count: 24, y: 1.2 });
    }
  }

  private updateWorld() {
    const s = this.state;
    const p = s.player;
    let respawned = false;
    for (const n of Object.values(s.nodes)) {
      if (!n.depleted || n.respawnAt === null || s.worldTime < n.respawnAt) continue;
      const def = NODE_TYPES[n.typeId];
      if (!def.renewable) {
        n.respawnAt = null;
        continue;
      }
      if (Math.hypot(n.x - p.x, n.z - p.z) < def.radius + BALANCE.player.radius + 0.2) {
        n.respawnAt = s.worldTime + 2;
        continue;
      }
      n.depleted = false;
      n.respawnAt = null;
      n.total = nodeYieldTotal(s, n);
      n.remaining = n.total;
      n.progress = 0;
      this.hitTimes.set(n.id, s.worldTime - 10);
      respawned = true;
    }
    if (respawned) {
      this.rebuildColliders();
      this.changed();
    }
    for (const [id, f] of Object.entries(s.farms)) {
      if (f.stage === 'growing' && farmProgress(s, id) >= 1) {
        f.stage = 'ready';
        this.toast('Your wheat is ready to harvest', 'success');
        this.changed();
      }
    }
  }

  private interactables(): (Interaction & { r: number })[] {
    const s = this.state;
    const R = BALANCE.interaction.radius;
    const out: (Interaction & { r: number })[] = [];
    for (const st of STRUCTURES) {
      if (st.id === OLD_COTTAGE.id && s.story.flags.oldManStorage) out.push({ kind: 'depot', id: st.id, x: st.x + 1.2, z: st.z + 1.6, r: 3.2 });
    }
    if (this.isUnlocked('home')) out.push({ kind: 'npc', id: 'oldMan', x: OLD_MAN_SPOT.x, z: OLD_MAN_SPOT.z, r: BALANCE.story.talkRadius });
    if (this.hasMarket() && merchantArrived(s) && !this.merchantWalk) out.push({ kind: 'merchant', id: 'merchant', x: MERCHANT_SPOT.x, z: MERCHANT_SPOT.z, r: 3 });
    for (const site of SITES) {
      if (this.isUnlocked(site.territory) && !siteHidden(s, site.id)) out.push({ kind: 'site', id: site.id, x: site.x, z: site.z, r: SITE_RADIUS });
    }
    for (const r of RUINS) {
      if (!this.isUnlocked(r.territory) || ruinHidden(s, r.id)) continue;
      const farm = r.function === 'farm' && isRestored(s, r.id);
      out.push({ kind: farm ? 'farm' : 'ruin', id: r.id, x: r.x, z: r.z, r: farm ? FARM_RADIUS : Math.max(r.collider.hx, r.collider.hz) + BALANCE.interaction.ruinExtra });
    }
    for (const a of AREAS) {
      if (this.isUnlocked(a.territory) && !areaHidden(s, a.id)) out.push({ kind: 'area', id: a.id, x: a.sign.x, z: a.sign.z, r: 2 });
    }
    for (const t of TERRITORIES) {
      if (!this.isUnlocked(t.id)) {
        if (t.gate && s.territories[TERRITORIES[t.index - 2].id].unlocked && !exitHidden(s, t.id)) {
          out.push({ kind: 'gate', id: t.id, x: t.gate.x, z: t.gate.z, r: R + 0.6 });
        }
        continue;
      }
      if (!postHidden(s, t.id)) out.push({ kind: 'travelPost', id: t.id, x: t.travelPost.x, z: t.travelPost.z, r: POST_RADIUS });
    }
    for (const c of CONNECTIONS) {
      if (s.connections[c.id]?.restored || !c.between.every((t) => this.isUnlocked(t)) || connectionHidden(s, c.id)) continue;
      for (const e of c.ends) out.push({ kind: 'connection', id: c.id, x: e.x, z: e.z, r: R + 0.6 });
    }
    for (const p of PATH_PROJECTS) {
      const ps = s.paths[p.id];
      if (!ps?.found || ps.built || !this.isUnlocked(p.territory)) continue;
      const at = pathSite(p);
      out.push({ kind: 'path', id: p.id, x: at.x, z: at.z, r: R });
    }
    if (this.isUnlocked(LAST_TERRITORY) && s.discoveries[FUTURE_EXIT_DISCOVERY]) out.push({ kind: 'future', id: 'future', x: FUTURE_PATH.x, z: FUTURE_PATH.z, r: R + 0.6 });
    return out;
  }

  private updateInteraction() {
    const p = this.state.player;
    let best: Interaction | null = null;
    let bestD = Infinity;
    for (const it of this.interactables()) {
      const d = Math.hypot(it.x - p.x, it.z - p.z);
      if (d <= it.r && d / it.r < bestD) {
        bestD = d / it.r;
        best = { kind: it.kind, id: it.id, x: it.x, z: it.z };
      }
    }
    if (best?.id !== this.interaction?.id || best?.kind !== this.interaction?.kind) {
      this.interaction = best;
      this.changed();
    }
  }

  // ---------- Storage & market ----------

  depositAll() {
    return this.deposit();
  }

  /** Moves backpack items into shared storage; only allowed while standing at a depot. */
  deposit(only?: ResourceId, amount = Infinity) {
    const s = this.state;
    if (!this.atDepot()) return this.fail('Visit a storage depot to deposit');
    let moved = 0;
    for (const id of only ? [only] : RESOURCE_IDS) {
      const have = s.backpack[id] ?? 0;
      if (have <= 0) continue;
      const fit = Math.floor(storageFree(s) / RESOURCES[id].weight);
      const n = Math.min(have, fit, Math.max(0, Math.floor(amount)));
      if (n <= 0) continue;
      s.backpack[id] = have - n;
      s.storage[id] = (s.storage[id] ?? 0) + n;
      moved += n;
    }
    if (moved === 0) {
      return this.fail(usedCapacity(s.backpack) === 0 ? 'Your backpack is empty' : 'Shared storage is full');
    }
    const p = s.player;
    this.emit({ type: 'float', x: p.x, z: p.z, text: `${moved} stored`, color: '#9fd17a' });
    this.emit({ type: 'sfx', name: 'deposit' });
    if (usedCapacity(s.backpack) > 0) this.toast('Storage full. Some items stayed in your backpack.', 'warning');
    this.afterAction();
    return true;
  }

  /** `both` sells from the backpack first, then shared storage. */
  sell(id: ResourceId, amount: number, source: SellSource = 'storage') {
    const s = this.state;
    const price = BALANCE.market.sell[id];
    if (!this.hasMarket()) return this.fail('Restore the marketplace to trade');
    if (!price) return this.fail('The merchant will not buy that');
    const want = Math.max(0, Math.floor(amount));
    let n = 0;
    if (source !== 'storage') n += take(s.backpack, id, want);
    if (source !== 'backpack') n += take(s.storage, id, want - n);
    if (n <= 0) return this.fail(`No ${RESOURCES[id].name.toLowerCase()} to sell there`);
    s.gold += n * price;
    const p = s.player;
    this.emit({ type: 'float', x: p.x, z: p.z, text: `+${n * price}`, color: '#e3b341', resource: 'gold' });
    this.emit({ type: 'sfx', name: 'coin' });
    this.afterAction();
    return true;
  }

  buySeeds(bundles: number) {
    const s = this.state;
    const { seedPrice, seedBundle } = BALANCE.market;
    const qty = seedBundle * bundles;
    const price = qty * seedPrice;
    if (!this.hasMarket()) return this.fail('Restore the marketplace to trade');
    if (s.gold < price) return this.fail('Not enough gold');
    if (backpackFree(s) + storageFree(s) < qty) return this.fail('No room for seeds');
    s.gold -= price;
    receive(s, 'wheatSeeds', qty);
    this.emit({ type: 'sfx', name: 'coin' });
    this.toast(`Bought ${qty} wheat seeds`, 'info');
    this.afterAction();
    return true;
  }

  // ---------- Construction plots ----------

  preparePlot(siteId: string, lot: number, pick?: DeliveryPick) {
    const s = this.state;
    const site = SITES.find((x) => x.id === siteId);
    if (!site || !siteLots(site).includes(lot) || !this.isUnlocked(site.territory) || siteHidden(s, siteId)) return false;
    const status = lotStatus(s, siteId, lot);
    if (status === 'overgrown') return this.fail('Clear the trees and rocks on this lot first');
    if (status !== 'cleared') return false;
    const lp = s.lots[lotKey(siteId, lot)];
    const cost = prepCost(siteId);
    if (contributeTowards(s, cost, lp.contributed, pick) === 0) return this.fail('You have nothing this lot still needs');
    this.emit({ type: 'sfx', name: 'deposit' });
    if (isCovered(cost, lp.contributed)) {
      lp.prepared = true;
      const c = lotCenter(site, lot);
      this.emit({ type: 'burst', x: c.x, z: c.z, color: '#c9a36a', count: 22, y: 0.4 });
      this.toast('Lot prepared. Ready to build!', 'success');
    } else {
      this.toast('Materials delivered. Bring the rest later.', 'info');
    }
    this.afterAction();
    return true;
  }

  build(siteId: string, lots: number[], defId: BuildingId, pick?: DeliveryPick) {
    const s = this.state;
    const def = BUILDINGS[defId];
    const site = SITES.find((x) => x.id === siteId);
    if (!site || !this.isUnlocked(site.territory) || siteHidden(s, siteId)) return false;
    if (lots.length !== 1 || !siteLots(site).includes(lots[0])) return this.fail(`${def.name} fills one lot`);
    if (def.unlockedBy && !isRestored(s, def.unlockedBy)) return this.fail(`Restore the ${RUIN[def.unlockedBy].name} first`);
    for (const l of lots) {
      const st = lotStatus(s, siteId, l);
      if (st === 'occupied') return this.fail('That lot is already taken');
      if (st === 'overgrown') return this.fail('Clear the trees and rocks first');
      if (st === 'cleared') return this.fail('Prepare the lot first');
    }
    const key = projectKey.build(siteId, lots, defId);
    const other = lots.flatMap((l) => pendingBuildsOnLot(s, siteId, l)).find((p) => p.key !== key);
    if (other) return this.fail(`Finish or cancel the planned ${BUILDINGS[other.defId].name} first`);
    const r = this.fund(key, buildingCost(defId, 1), pick);
    if (r === 'none') return this.fail('You have nothing this building still needs');
    if (r === 'partial') return this.delivered();
    s.stats.buildingsBuilt += 1;
    const uid = `b-${siteId}-${lots.join('')}-${Math.floor(s.worldTime * 1000).toString(36)}`;
    s.buildings[uid] = { uid, defId, siteId, lots: [...lots], level: 1 };
    for (const l of lots) s.sites[siteId].lots[l] = uid;
    ensureManufactories(s, Date.now());
    const c = lotCenter(site, lots[0]);
    this.emit({ type: 'burst', x: c.x, z: c.z, color: '#e3b341', count: 30, y: 1.5 });
    this.emit({ type: 'sfx', name: 'build' });
    this.toast(`${def.name} built!`, 'success');
    this.grantXp('character', def.xpOnBuild);
    this.rebuildColliders();
    this.afterAction();
    return true;
  }

  upgrade(uid: string, pick?: DeliveryPick) {
    const s = this.state;
    const b = s.buildings[uid];
    if (!b) return false;
    const def = BUILDINGS[b.defId];
    if (b.level >= def.prototypeMaxLevel) return this.fail('Maximum level for this prototype');
    const r = this.fund(projectKey.upgrade(uid, b.level + 1), buildingCost(b.defId, b.level + 1), pick);
    if (r === 'none') return this.fail('You have nothing this upgrade still needs');
    if (r === 'partial') return this.delivered();
    b.level += 1;
    s.stats.upgradesCompleted += 1;
    const site = SITES.find((x) => x.id === b.siteId)!;
    const c = lotCenter(site, b.lots[0]);
    this.emit({ type: 'burst', x: c.x, z: c.z, color: '#9fd17a', count: 26, y: 2 });
    this.emit({ type: 'sfx', name: 'upgrade' });
    this.toast(`${def.name} upgraded to level ${b.level}`, 'success');
    this.grantXp('character', Math.round(def.xpOnBuild * 0.6 * b.level));
    this.afterAction();
    return true;
  }

  // ---------- Abandoned structures ----------

  restoreRuin(id: string, pick?: DeliveryPick) {
    const s = this.state;
    const def = RUIN[id];
    if (!def || !this.isUnlocked(def.territory) || ruinHidden(s, id)) return false;
    const rs = s.ruins[id];
    if (rs.level > 0) return false;
    if (contributeTowards(s, def.cost, rs.contributed, pick) === 0) return this.fail('You have nothing this building still needs');
    this.emit({ type: 'sfx', name: 'deposit' });
    if (isCovered(def.cost, rs.contributed)) {
      rs.level = 1;
      ensureManufactories(s, Date.now());
      this.emit({ type: 'burst', x: def.x, z: def.z, color: '#f2c94c', count: 40, y: 1.8 });
      this.emit({ type: 'sfx', name: 'build' });
      this.toast(`${def.name} restored!`, 'success');
      this.grantXp('character', BALANCE.restoreXp);
      this.interaction = null;
    } else {
      this.toast('Materials delivered. Bring the rest later.', 'info');
    }
    this.afterAction();
    return true;
  }

  upgradeRuin(id: string, pick?: DeliveryPick) {
    const s = this.state;
    const def = RUIN[id];
    const rs = s.ruins[id];
    if (!def || rs.level === 0) return false;
    if (rs.level >= def.maxLevel) return this.fail('This building is at its highest level');
    const r = this.fund(projectKey.ruinUpgrade(id, rs.level + 1), ruinUpgradeCost(def, rs.level + 1), pick);
    if (r === 'none') return this.fail('You have nothing this upgrade still needs');
    if (r === 'partial') return this.delivered();
    rs.level += 1;
    s.stats.upgradesCompleted += 1;
    this.emit({ type: 'burst', x: def.x, z: def.z, color: '#9fd17a', count: 26, y: 2 });
    this.emit({ type: 'sfx', name: 'upgrade' });
    this.toast(`${def.name} upgraded to level ${rs.level}`, 'success');
    this.grantXp('character', 20 * rs.level);
    this.afterAction();
    return true;
  }

  // ---------- Blacksmithing ----------

  /** True while standing at Blacksmith `id` (the original ruin or a plot-built one) and it is restored. */
  atBlacksmith(id: string) {
    const it = this.interaction;
    const s = this.state;
    if (!it || smithLevel(s, id) <= 0) return false;
    return RUIN[id] ? it.kind === 'ruin' && it.id === id : it.kind === 'site' && it.id === s.buildings[id]?.siteId;
  }

  /**
   * Gives materials toward a recipe at the Blacksmith the player is standing at. Funds are shared by every
   * Blacksmith; the item is forged and equipped the moment the last material arrives. Each recipe is made once.
   */
  craftEquipment(blacksmithId: string, equipment: string, pick?: DeliveryPick) {
    const s = this.state;
    const recipe = SMITH_RECIPE[equipment];
    if (!recipe || !this.atBlacksmith(blacksmithId)) return false;
    const def = EQUIPMENT[equipment];
    if (ownsEquipment(s, equipment)) return this.fail(`You already own a ${def.name}`);
    if (smithLevel(s, blacksmithId) < recipe.minLevel) return this.fail(`Needs a level ${recipe.minLevel} Blacksmith`);
    const r = this.fund(projectKey.craft(equipment), recipe.cost, pick);
    if (r === 'none') return this.fail('You have nothing this still needs');
    if (r === 'partial') return this.delivered();
    s.equipment.push({ uid: forgedUid(equipment), defId: equipment, rarity: def.baseRarity, enhancement: 0, rolled: {} });
    s.loadout = bestOwned(s.equipment);
    const p = s.player;
    this.emit({ type: 'burst', x: p.x, z: p.z, color: '#d07a3e', count: 30, y: 1.4 });
    this.emit({ type: 'sfx', name: 'upgrade' });
    this.toast(`${def.name} forged and equipped!`, 'success');
    this.grantXp('character', 60);
    this.afterAction();
    return true;
  }

  // ---------- Manufacturing ----------

  /** Production buildings are worked in person: the player must be standing at the ruin or the building's plot. */
  private atManufactory(id: string) {
    const it = this.interaction;
    const s = this.state;
    if (!s.manufacturing[id] || manufactoryLevel(s, id) <= 0 || !it) return false;
    return RUIN[id] ? it.kind === 'ruin' && it.id === id : it.kind === 'site' && it.id === s.buildings[id]?.siteId;
  }

  manufactureDeposit(id: string, res: ResourceId, amount: number, source: SellSource) {
    if (!this.atManufactory(id)) return false;
    const n = depositInto(this.state, id, res, amount, source);
    if (n <= 0) return this.fail('Nothing could be added');
    this.emit({ type: 'sfx', name: 'deposit' });
    this.toast(`Added ${n} ${RESOURCES[res].name}`, 'info');
    this.afterAction();
    return true;
  }

  manufactureCollect(id: string, res: ResourceId, amount: number) {
    if (!this.atManufactory(id)) return false;
    const { moved, xp } = collectFrom(this.state, id, res, amount);
    if (moved <= 0) return this.fail(backpackFree(this.state) <= 0 ? 'Your backpack is full' : 'Nothing to collect');
    this.emit({ type: 'sfx', name: 'deposit' });
    this.toast(`Collected ${moved} ${RESOURCES[res].name}`, 'success');
    if (xp > 0) this.grantXp('character', xp);
    this.afterAction();
    return true;
  }

  manufactureStart(id: string) {
    if (!this.atManufactory(id)) return false;
    startProduction(this.state.manufacturing[id]);
    this.afterAction();
    return true;
  }

  manufactureStop(id: string) {
    if (!this.atManufactory(id)) return false;
    stopAfterCurrent(this.state.manufacturing[id], manufactoryLevel(this.state, id));
    this.afterAction();
    return true;
  }

  manufactureReturn(id: string) {
    if (!this.atManufactory(id)) return false;
    const n = returnUnused(this.state, id);
    if (n <= 0) return this.fail(storageFree(this.state) <= 0 ? 'Storage is full' : 'No materials to return');
    this.toast(`Returned ${n} to storage`, 'success');
    this.afterAction();
    return true;
  }

  manufactureRecipe(id: string, recipe: RecipeId) {
    if (!this.atManufactory(id)) return false;
    if (!setRecipe(this.state, id, recipe)) return this.fail('Stop production and empty the building first');
    this.afterAction();
    return true;
  }

  // ---------- Renewable areas ----------

  upgradeArea(id: string, pick?: DeliveryPick) {
    const s = this.state;
    const def = AREA[id];
    if (!def || !this.isUnlocked(def.territory) || areaHidden(s, id)) return false;
    const level = s.areas[id];
    if (level >= def.maxLevel) return this.fail('This area is at its highest level');
    const r = this.fund(projectKey.area(id, level + 1), areaUpgradeCost(def, level + 1), pick);
    if (r === 'none') return this.fail('You have nothing this upgrade still needs');
    if (r === 'partial') return this.delivered();
    s.areas[id] = level + 1;
    s.stats.upgradesCompleted += 1;
    // Only fresh nodes of this area take the new yield; regrowth timers and partly gathered nodes are left alone.
    for (const n of Object.values(s.nodes)) {
      if (n.depleted || n.progress > 0 || nodeArea(n.id) !== id) continue;
      const total = nodeYieldTotal(s, n);
      if (total !== n.total) {
        n.total = total;
        n.remaining = total;
      }
    }
    this.emit({ type: 'burst', x: def.x, z: def.z, color: '#9fd17a', count: 34, y: 1 });
    this.emit({ type: 'sfx', name: 'upgrade' });
    this.toast(`${def.name} upgraded to level ${level + 1}: ${activeSlots(def, level + 1)} nodes`, 'success');
    this.rebuildColliders();
    this.afterAction();
    return true;
  }

  // ---------- Farming ----------

  plant(farmId: string) {
    const s = this.state;
    const f = s.farms[farmId];
    const { seedCost } = BALANCE.farming;
    if (!f || f.stage !== 'empty') return false;
    if (RUIN[farmId] && !isRestored(s, farmId)) return this.fail('Restore the farmland first');
    if (available(s, 'wheatSeeds') < seedCost) return this.fail(`You need ${seedCost} wheat seeds`);
    const fromPack = take(s.backpack, 'wheatSeeds', seedCost);
    take(s.storage, 'wheatSeeds', seedCost - fromPack);
    s.farms[farmId] = { stage: 'growing', plantedAt: s.worldTime };
    const spot = farmSpot(farmId);
    this.emit({ type: 'sfx', name: 'plant' });
    this.emit({ type: 'burst', x: spot.x, z: spot.z, color: '#8a6b3d', count: 16, y: 0.3 });
    this.toast('Seeds planted', 'info');
    this.afterAction();
    return true;
  }

  harvestAmount(farmId?: string) {
    const lvl = this.state.skills.farming.level;
    const base = farmId ? farmHarvest(Math.max(1, this.state.ruins[farmId]?.level ?? 1)) : BALANCE.farming.harvestWheat;
    return Math.round(base * (1 + SKILLS.farming.yieldBonusPerLevel * (lvl - 1)));
  }

  harvest(farmId: string) {
    const s = this.state;
    if (s.farms[farmId]?.stage !== 'ready') return false;
    const amount = this.harvestAmount(farmId);
    if (backpackFree(s) + storageFree(s) < amount) return this.fail('Make room in your backpack or storage first');
    receive(s, 'wheat', amount);
    s.farms[farmId] = { stage: 'empty', plantedAt: 0 };
    const spot = farmSpot(farmId);
    this.emit({ type: 'float', x: spot.x, z: spot.z, text: `+${amount}`, color: RESOURCES.wheat.color, resource: 'wheat' });
    this.emit({ type: 'burst', x: spot.x, z: spot.z, color: '#e8c25a', count: 26, y: 0.8 });
    this.emit({ type: 'sfx', name: 'harvest' });
    this.grantXp('farming', BALANCE.farming.xpFarming);
    this.grantXp('character', BALANCE.farming.xpCharacter);
    this.afterAction();
    return true;
  }

  // ---------- Territories & travel ----------

  contribute(territory: TerritoryId, pick?: DeliveryPick) {
    const s = this.state;
    const t = s.territories[territory];
    if (t.unlocked || !TERRITORY[territory].gate || exitHidden(s, territory)) return false;
    const g = gateStatus(s, territory);
    if (!g.previousUnlocked) return this.fail(`Unlock ${TERRITORY[g.previous].name} first`);
    if (g.missing.length > 0) return this.fail(`Restore ${g.missing.length} required building${g.missing.length > 1 ? 's' : ''} first`);
    if (g.postMissing) return this.fail('Restore the Travel Post first');
    if (g.connectionsMissing.length > 0) return this.fail(`Repair the ${g.connectionsMissing[0].name} first`);
    const cfg = TERRITORY[territory];
    const given = contributeTowards(s, cfg.unlockCost, t.contributed, pick);
    if (given === 0) return this.fail('You have nothing they still need');
    this.emit({ type: 'sfx', name: 'deposit' });
    if (isCovered(cfg.unlockCost, t.contributed)) {
      t.unlocked = true;
      this.interaction = null;
      const gate = cfg.gate!;
      this.emit({ type: 'sfx', name: 'unlock' });
      this.emit({ type: 'burst', x: gate.x, z: gate.z - 4, color: '#f2c94c', count: 40, y: 1.5 });
      this.toast(`${cfg.name} unlocked! The way is open.`, 'success');
      this.grantXp('character', cfg.unlockXp);
      this.rebuildColliders();
    } else {
      this.toast(`Contributed ${given} toward the way to ${cfg.name}`, 'info');
    }
    this.afterAction();
    return true;
  }

  restorePost(territory: TerritoryId, pick?: DeliveryPick) {
    const s = this.state;
    const def = TERRITORY[territory];
    if (!this.isUnlocked(territory) || s.travelPosts[territory] || postHidden(s, territory)) return false;
    const r = this.fund(projectKey.post(territory), def.travelPost.cost, pick);
    if (r === 'none') return this.fail('You have nothing this post still needs');
    if (r === 'partial') return this.delivered();
    s.travelPosts[territory] = true;
    this.emit({ type: 'burst', x: def.travelPost.x, z: def.travelPost.z, color: '#7fc6e8', count: 30, y: 1.6 });
    this.emit({ type: 'sfx', name: 'build' });
    this.toast('Travel Post restored', 'success');
    this.grantXp('character', 25);
    this.afterAction();
    return true;
  }

  /** Optional paving: one-time, no bonuses, never required for progress. */
  buildPath(id: string, pick?: DeliveryPick) {
    const s = this.state;
    const def = PATH_PROJECT[id];
    const ps = s.paths[id];
    if (!def || !ps || !ps.found || ps.built || !this.isUnlocked(def.territory)) return false;
    const cost = pathCost(def);
    const given = contributeTowards(s, cost, ps.contributed, pick);
    if (given === 0 && !isCovered(cost, ps.contributed)) return this.fail('You have nothing this path still needs');
    if (!isCovered(cost, ps.contributed)) return this.delivered();
    ps.built = true;
    this.revealTimes.set(`${id}:built`, s.worldTime);
    const at = pathSite(def);
    this.emit({ type: 'burst', x: at.x, z: at.z, color: '#f2c94c', count: 30, y: 0.6 });
    this.emit({ type: 'sfx', name: 'unlock' });
    this.toast(`${def.name} paved`, 'success');
    this.grantXp('character', PATH_XP);
    this.interaction = null;
    this.afterAction();
    return true;
  }

  /** Secondary roads open only once both ends are legitimately unlocked. */
  restoreConnection(id: string, pick?: DeliveryPick) {
    const s = this.state;
    const def = CONNECTION[id];
    const cs = s.connections[id];
    if (!def || !cs || cs.restored || connectionHidden(s, id)) return false;
    const locked = def.between.find((t) => !this.isUnlocked(t));
    if (locked) return this.fail(`Unlock ${TERRITORY[locked].name} first`);
    const given = contributeTowards(s, def.cost, cs.contributed, pick);
    if (given === 0 && !isCovered(def.cost, cs.contributed)) return this.fail('You have nothing this road still needs');
    if (!isCovered(def.cost, cs.contributed)) return this.delivered();
    cs.restored = true;
    const e = def.ends[0];
    this.emit({ type: 'burst', x: e.x, z: e.z, color: '#f2c94c', count: 36, y: 1.4 });
    this.emit({ type: 'sfx', name: 'unlock' });
    const message = def.style === 'bridge'
      ? `${def.name} rebuilt. The river can now be crossed.`
      : def.between[0] === def.between[1] ? `${def.name} cleared. The far side of the ridge is open.` : `${def.name} restored. It works both ways.`;
    this.toast(message, 'success');
    this.grantXp('character', def.xp);
    this.interaction = null;
    this.rebuildColliders();
    this.afterAction();
    return true;
  }

  /** Returns materials from a planned building so the lots can be used for something else. */
  cancelBuild(key: string) {
    const s = this.state;
    const funds = s.projects[key];
    if (!key.startsWith('build:') || !funds) return false;
    const items = Object.entries(funds) as [ResourceId | 'gold', number][];
    const weight = items.reduce((a, [k, n]) => a + (k === 'gold' ? 0 : n * RESOURCES[k].weight), 0);
    if (weight > backpackFree(s) + storageFree(s)) return this.fail('Make room in your backpack or storage first');
    for (const [k, n] of items) {
      if (k === 'gold') s.gold += n;
      else receive(s, k, n);
    }
    delete s.projects[key];
    this.toast('Plan cancelled. Materials returned.', 'info');
    this.afterAction();
    return true;
  }

  /** Delivers toward a stored project; completed projects are removed so funds never carry over. */
  private fund(key: string, cost: Cost, pick?: DeliveryPick): 'none' | 'partial' | 'done' {
    const s = this.state;
    const funds = s.projects[key] ?? {};
    const moved = contributeTowards(s, cost, funds, pick);
    if (isCovered(cost, funds)) {
      delete s.projects[key];
      return 'done';
    }
    if (moved === 0) return 'none';
    s.projects[key] = funds;
    return 'partial';
  }

  private delivered() {
    this.emit({ type: 'sfx', name: 'deposit' });
    this.toast('Materials delivered. Bring the rest later.', 'info');
    this.afterAction();
    return true;
  }

  /** Restored travel post the player is standing at, if any. */
  currentPost(): TerritoryId | null {
    const p = this.state.player;
    for (const t of TERRITORIES) {
      if (!this.state.travelPosts[t.id]) continue;
      if (Math.hypot(t.travelPost.x - p.x, t.travelPost.z - p.z) <= POST_RADIUS + 0.4) return t.id;
    }
    return null;
  }

  canTravelTo(to: TerritoryId) {
    return this.isUnlocked(to) && this.state.travelPosts[to];
  }

  travel(to: TerritoryId) {
    const s = this.state;
    const from = this.currentPost();
    if (!from) return this.fail('Travel from a restored Travel Post');
    if (from === to) return false;
    if (!this.isUnlocked(to)) return this.fail('That territory is still locked');
    if (!s.travelPosts[to]) return this.fail('That Travel Post has not been restored');
    const post = TERRITORY[to].travelPost;
    const arrival = resolveColliders(post.x - 1.9, post.z + 0.6, BALANCE.player.radius, this.colliders);
    s.player.x = arrival.x;
    s.player.z = arrival.z;
    s.player.rot = Math.PI;
    this.velocity = { x: 0, z: 0 };
    this.player.targetId = null;
    this.interaction = null;
    this.emit({ type: 'teleport' });
    this.emit({ type: 'sfx', name: 'travel' });
    this.emit({ type: 'burst', x: arrival.x, z: arrival.z, color: '#7fc6e8', count: 30, y: 1 });
    this.toast(`Arrived at ${TERRITORY[to].name}`, 'info');
    this.afterAction();
    return true;
  }

  // ---------- Story & conversations ----------

  hasMarket() {
    return RUINS.some((r) => r.function === 'market' && isRestored(this.state, r.id));
  }

  /** True when the Old Man has something new to say; shown as a small marker above him. */
  oldManWishesToSpeak() {
    return oldManPending(this.state) !== null;
  }

  /** Where the merchant is drawn, or null before he has come to Home. */
  merchantPosition(): { x: number; z: number; rot: number } | null {
    if (this.merchantWalk) return this.merchantWalk;
    return merchantArrived(this.state) ? MERCHANT_SPOT : null;
  }

  startConversation(id: ConversationId) {
    if (this.dialogue) return false;
    this.dialogue = { id, line: 0 };
    this.velocity = { x: 0, z: 0 };
    this.emit({ type: 'sfx', name: 'tap' });
    this.changed();
    return true;
  }

  /** Talking to the Old Man by choice plays anything pending, otherwise a friendly word. */
  talk(npc: string) {
    if (npc !== 'oldMan') return false;
    return this.startConversation(oldManPending(this.state) ?? 'oldManChat');
  }

  advanceDialogue() {
    const d = this.dialogue;
    if (!d) return;
    const conv = CONVERSATIONS[d.id];
    if (d.line + 1 < conv.lines.length) {
      d.line += 1;
      this.emit({ type: 'sfx', name: 'tap' });
      this.changed();
      return;
    }
    this.dialogue = null;
    const s = this.state;
    const hadPickaxe = s.equipment.length;
    completeConversation(s, d.id);
    if (s.equipment.length > hadPickaxe) {
      this.toast('Received: Stone Pickaxe', 'success');
      this.emit({ type: 'sfx', name: 'levelup' });
      this.emit({ type: 'burst', x: s.player.x, z: s.player.z, color: '#f2c94c', count: 24, y: 1.2 });
    }
    if (d.id === 'opening') this.toast("You can now store supplies at the Old Man's cottage", 'info');
    if (d.id === 'merchant' && this.merchantWalk) this.merchantWalk.toStall = true;
    if (d.id === 'tutorialEnd') this.toast('The settlement is yours to rebuild', 'level');
    if (d.id === 'banner') this.toast('The royal banner now flies beside the Old Man\'s cottage', 'success');
    if (conv.hint) this.toast(conv.hint, 'info');
    this.afterAction();
  }

  private updateStory(dt: number) {
    const s = this.state;
    const p = s.player;
    const home = this.currentTerritory === 'home';
    if (!home && this.merchantWalk && !this.merchantWalk.toStall) this.merchantWalk = null;
    if (tickMerchant(s, dt) && !this.merchantWalk && home) {
      this.merchantWalk = { x: MERCHANT_ENTRY.x, z: MERCHANT_ENTRY.z, rot: Math.PI, leg: 1, toStall: false };
      this.toast('Someone is coming up the old trail...', 'info');
    }
    this.walkMerchant(dt);
    if (this.dialogue) return;

    const milestone = milestoneConversation(s);
    if (milestone) {
      this.startConversation(milestone);
      return;
    }
    if (!home) return;
    const pending = oldManPending(s);
    if (pending && AUTO_AT_OLD_MAN.includes(pending) && Math.hypot(p.x - OLD_MAN_SPOT.x, p.z - OLD_MAN_SPOT.z) <= BALANCE.story.talkRadius) {
      this.startConversation(pending);
    }
  }

  /** Walks the merchant up the trail toward the player, then on to his stall after they have spoken. */
  private walkMerchant(dt: number) {
    const m = this.merchantWalk;
    if (!m) return;
    const p = this.state.player;
    let tx: number;
    let tz: number;
    const meet = 1.9;
    if (m.toStall) {
      tx = MERCHANT_SPOT.x;
      tz = MERCHANT_SPOT.z;
    } else {
      const dp = Math.hypot(p.x - m.x, p.z - m.z);
      if (dp <= meet) {
        if (!this.dialogue) this.startConversation('merchant');
        m.rot = Math.atan2(p.x - m.x, p.z - m.z);
        return;
      }
      const next = HOME_TRAIL_POINTS[m.leg];
      // Follow the trail until the player is closer than the next bend, then walk straight to them.
      const viaTrail = next && Math.hypot(p.x - next[0], p.z - next[1]) < dp;
      tx = viaTrail ? next[0] : p.x;
      tz = viaTrail ? next[1] : p.z;
    }
    if (this.dialogue && !m.toStall) return;
    const dx = tx - m.x;
    const dz = tz - m.z;
    const d = Math.hypot(dx, dz);
    const step = BALANCE.story.merchantWalkSpeed * dt;
    if (d <= step) {
      m.x = tx;
      m.z = tz;
      if (m.toStall) this.merchantWalk = null;
      else if (HOME_TRAIL_POINTS[m.leg] && tx === HOME_TRAIL_POINTS[m.leg][0] && tz === HOME_TRAIL_POINTS[m.leg][1]) m.leg += 1;
    } else {
      m.x += (dx / d) * step;
      m.z += (dz / d) * step;
      m.rot = Math.atan2(dx, dz);
    }
  }

  // ---------- Persistence ----------

  private afterAction() {
    this.save();
    this.changed();
  }

  /** Marks one uncovered historical entry as read; only its full text being opened does this. */
  readJournalEntry(id: string) {
    const s = this.state;
    if (!s.discoveries[id] || s.journalRead[id]) return false;
    s.journalRead[id] = true;
    this.changed();
    return true;
  }

  save() {
    this.saveTimer = 0;
    return this.target.saveGame(this.state);
  }

  updateSettings(patch: Partial<GameState['settings']>) {
    Object.assign(this.state.settings, patch);
    this.target.saveSettings(this.state.settings);
    this.changed();
  }
}
