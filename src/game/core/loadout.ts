import { EQUIPMENT, equipmentStat, type EquipmentInstance, type EquipmentSlot } from '@/game/config/equipment';

/** The strongest owned item per slot; tools equip themselves automatically. */
export function bestOwned(equipment: EquipmentInstance[]): Record<EquipmentSlot, string> {
  const out = {} as Record<EquipmentSlot, string>;
  const score = (e: EquipmentInstance) => equipmentStat(e, 'power') * 1000 + equipmentStat(e, 'capacity') + equipmentStat(e, 'speed');
  for (const e of equipment) {
    const slot = EQUIPMENT[e.defId].slot;
    const cur = equipment.find((o) => o.uid === out[slot]);
    if (!cur || score(e) > score(cur)) out[slot] = e.uid;
  }
  return out;
}
