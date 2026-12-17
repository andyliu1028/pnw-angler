export type MobileScreenId = 'map' | 'detail' | 'search' | 'regulations' | 'alerts' | 'catchLog' | 'license' | 'settings';

export type MobileScreenDefinition = {
  id: MobileScreenId;
  label: string;
  title: string;
  intent: string;
};

export const mobileScreens: MobileScreenDefinition[] = [
  {
    id: 'map',
    label: 'Map',
    title: 'Map',
    intent: 'Select a marine area, river, lake, or reach and show date-specific rule answers in context.',
  },
  {
    id: 'detail',
    label: 'Detail',
    title: 'Rule Detail',
    intent: 'Explain the selected rule status with source trace, confidence, and dataset metadata.',
  },
  {
    id: 'search',
    label: 'Search',
    title: 'Search',
    intent: 'Find areas, waterbodies, species, and regulation sections.',
  },
  {
    id: 'regulations',
    label: 'Regs',
    title: 'Regulations',
    intent: 'Browse the full regulation publication by structured section with source metadata.',
  },
  {
    id: 'alerts',
    label: 'Alerts',
    title: 'Alerts',
    intent: 'List mock emergency notices without presenting them as official rules.',
  },
  {
    id: 'catchLog',
    label: 'Catch',
    title: 'Catch Log',
    intent: 'Capture local-only placeholder catch entries for future trip logging.',
  },
  {
    id: 'license',
    label: 'License',
    title: 'License',
    intent: 'Provide a placeholder for official WDFW/MyWDFW deep links.',
  },
  {
    id: 'settings',
    label: 'Settings',
    title: 'Settings',
    intent: 'Expose demo dataset metadata, disclaimers, and future data preferences.',
  },
];

export function getMobileScreen(id: MobileScreenId) {
  return mobileScreens.find((screen) => screen.id === id) ?? mobileScreens[0];
}
