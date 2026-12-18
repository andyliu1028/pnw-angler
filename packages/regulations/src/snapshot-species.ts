export const originalSnapshotSpecies = [
  { id: 'Chinook', name: 'Chinook Salmon' },
  { id: 'Coho', name: 'Coho Salmon' },
  { id: 'Pink', name: 'Pink Salmon' },
  { id: 'Crab', name: 'Dungeness Crab' },
  { id: 'Chum', name: 'Chum Salmon' },
  { id: 'Spot Shrimp', name: 'Spot Shrimp' },
] as const;

const beachShellfishSpecies = [
  { id: 'Clams', name: 'Clams' },
  { id: 'Horse Clams', name: 'Horse Clams' },
  { id: 'Geoduck', name: 'Geoduck' },
  { id: 'Razor Clams', name: 'Razor Clams' },
  { id: 'Oysters', name: 'Oysters' },
  { id: 'Mussels', name: 'Mussels' },
] as const;

const additionalShellfishSpecies = [
  { id: 'Red Rock Crab', name: 'Red Rock Crab' },
  { id: 'Tanner Crab', name: 'Tanner Crab' },
  ...beachShellfishSpecies,
] as const;

export const isBeachSpecies = (speciesId: string) => beachShellfishSpecies.some(({ id }) => id === speciesId);
export type ShellfishSpeciesId = (typeof additionalShellfishSpecies)[number]['id'];
export const snapshotSpecies = [...originalSnapshotSpecies, ...additionalShellfishSpecies] as const;
