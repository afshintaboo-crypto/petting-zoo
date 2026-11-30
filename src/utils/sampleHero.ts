import type { CharacterBuildState } from '../types/character'
import { createInitialCharacterState } from './characterCalculations'

/**
 * Generates a ready-to-play Level 3 Human Soldier Fighter (Champion)
 * sample character using SRD 5.2.1 data.
 */
export function createSampleHeroState(): CharacterBuildState {
  const base = createInitialCharacterState()
  return {
    ...base,
    name: 'Aldric Vance',
    level: 3,
    portrait: { kind: 'preset', presetId: 'fighter' },
    heroicInspiration: true,
    speciesId: 'human',
    speciesSize: 'Medium',
    speciesSkillChoice: 'Perception',
    backgroundId: 'soldier',
    boostMode: '2-1',
    boostPlus2: 'STR',
    boostPlus1: 'CON',
    classId: 'fighter',
    subclassId: 'champion',
    classSkills: ['Athletics', 'Survival'],
    fightingStyleFeatId: 'defense',
    abilityMethod: 'standard-array',
    baseAbilities: {
      STR: 15,
      DEX: 13,
      CON: 14,
      INT: 8,
      WIS: 12,
      CHA: 10,
    },
    bonusOriginFeatId: 'tough',
    armorMode: 'chain-mail',
    gold: 25,
    inventory: [
      {
        instanceId: 'sample-chain-mail',
        itemId: 'chain-mail',
        name: 'Chain Mail',
        category: 'armor',
        quantity: 1,
        equipped: true,
        source: 'class',
      },
      {
        instanceId: 'sample-shield',
        itemId: 'shield',
        name: 'Shield',
        category: 'armor',
        quantity: 1,
        equipped: true,
        source: 'class',
      },
      {
        instanceId: 'sample-spear',
        itemId: 'spear',
        name: 'Spear',
        category: 'weapon',
        quantity: 1,
        equipped: true,
        source: 'background',
      },
    ],
  }
}
