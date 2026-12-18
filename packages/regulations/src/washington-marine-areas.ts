export const coastAndStraitAreas = [
  { id: '1', name: 'Ilwaco' },
  { id: '2', name: 'Westport / Ocean Shores' },
  { id: '2-1', name: 'Willapa Bay' },
  { id: '2-2', name: 'Grays Harbor' },
  { id: '3', name: 'La Push' },
  { id: '4', name: 'Neah Bay' },
  { id: '5', name: 'Sekiu and Pillar Point' },
  { id: '6', name: 'East Juan de Fuca Strait' },
] as const;

export const pugetSoundAreas = [
  { id: '7', name: 'San Juan Islands' },
  { id: '8-1', name: 'Deception Pass, Hope Island and Skagit Bay' },
  { id: '8-2', name: 'Ports Susan and Gardner' },
  { id: '9', name: 'Admiralty Inlet' },
  { id: '10', name: 'Seattle / Bremerton' },
  { id: '11', name: 'Tacoma / Vashon' },
  { id: '12', name: 'Hood Canal' },
  { id: '13', name: 'South Puget Sound' },
] as const;

export const washingtonMarineAreas = [...coastAndStraitAreas, ...pugetSoundAreas];
