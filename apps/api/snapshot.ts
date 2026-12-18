import { validate } from '../../packages/contracts';
import {
  pugetSoundAreas,
  pugetSoundSnapshot,
  pugetSoundSnapshotDate,
  pugetSoundSpecies,
} from '../../packages/regulations/src/puget-sound-snapshot';

export function createSnapshot() {
  return validate('snapshot', {
    date: pugetSoundSnapshotDate,
    areas: pugetSoundAreas,
    species: pugetSoundSpecies,
    rules: pugetSoundAreas.flatMap(({ id: areaId }) =>
      pugetSoundSpecies.map(({ id: speciesId }) => ({
        areaId,
        speciesId,
        ...pugetSoundSnapshot[areaId][speciesId],
      })),
    ),
  });
}
