import { validate } from '../../packages/contracts';
import {
  pugetSoundSnapshot,
  pugetSoundSnapshotDate,
} from '../../packages/regulations/src/puget-sound-snapshot';
import { snapshotSpecies } from '../../packages/regulations/src/snapshot-species';
import { shellfishRules } from '../../packages/regulations/src/shellfish-snapshot';
import { washingtonMarineAreas } from '../../packages/regulations/src/washington-marine-areas';
import { coastAndStraitSnapshot } from '../../packages/regulations/src/coast-and-strait-snapshot';

const rulesByArea = { ...coastAndStraitSnapshot, ...pugetSoundSnapshot };

export function createSnapshot() {
  return validate('snapshot', {
    date: pugetSoundSnapshotDate,
    areas: washingtonMarineAreas,
    species: snapshotSpecies,
    rules: washingtonMarineAreas.flatMap(({ id: areaId }) => {
      const rules = { ...rulesByArea[areaId], ...shellfishRules(areaId, rulesByArea[areaId].Crab) };
      return snapshotSpecies.map(({ id: speciesId }) => ({
        areaId,
        speciesId,
        ...rules[speciesId],
      }));
    }),
  });
}
