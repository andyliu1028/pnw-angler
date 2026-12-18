import { validate, type Status } from '../contracts';

export const sampleDate = '2026-12-16';
const areaNames = ['Port Susan & Port Gardner', 'Admiralty Inlet', 'Seattle / Bremerton', 'Tacoma / Vashon'];
const speciesNames = ['Chinook Salmon', 'Coho Salmon', 'Pink Salmon', 'Dungeness Crab', 'Chum Salmon', 'Spot Shrimp'];

// Deterministic examples from the Option 1 preview, never evidence of permission.
// Each row follows the species order below. No synthetic rule spans other dates.
const statuses: Status[][] = [
  ['open', 'restricted', 'unknown', 'closed', 'open', 'unknown'],
  ['restricted', 'open', 'closed', 'open', 'open', 'closed'],
  ['closed', 'restricted', 'open', 'restricted', 'closed', 'unknown'],
  ['closed', 'open', 'restricted', 'open', 'unknown', 'unknown'],
];

export function fixtures(date: string) {
  const current = date === sampleDate;
  const areas = validate('areas', ['8-2', '9', '10', '11'].map((id, i) => ({ id, name: areaNames[i] })));
  const species = validate('species', ['Chinook', 'Coho', 'Pink', 'Crab', 'Chum', 'Spot Shrimp']
    .map((id, i) => ({ id, name: speciesNames[i] })));
  const alerts = validate('alerts', current ? [
    { id: 'demo-9', areaId: '9', speciesId: 'Chinook', status: 'restricted', title: 'Sample Chinook restriction' },
    { id: 'demo-10', areaId: '10', speciesId: 'Chinook', status: 'closed', title: 'Sample Chinook closure' },
  ] : []);
  const regulations = areas.map((area, i) => validate('regulations', {
    areaId: area.id, queryDate: date, datasetVersion: 'demo-preview-v1', lastUpdated: sampleDate,
    cacheStatus: current ? 'fresh' : 'expired', emergencyVerified: current,
    rows: species.map(({ id }, j) => {
      const status = current ? statuses[i][j] : 'unknown';
      return {
        speciesId: id, status, limit: null,
        confidence: status === 'unknown' ? 'unknown' : 'reviewed',
        sourceUrl: status === 'unknown' ? null : 'https://example.invalid/rules',
      };
    }),
  }));
  return { areas, species, alerts, regulations };
}
