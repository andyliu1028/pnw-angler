export const stableOrigin = 'https://pnw-angler.129-146-236-197.sslip.io';
export const stableUrl = `${stableOrigin}/`;

export function getStableNavigation(
  url: string,
  { isTopFrame, userActivated }: { isTopFrame: boolean; userActivated: boolean },
): 'webview' | 'browser' | 'block' {
  try {
    const target = new URL(url);
    if (target.protocol !== 'https:' || target.username || target.password) return 'block';
    if (target.origin === stableOrigin) return 'webview';
    return isTopFrame && userActivated ? 'browser' : 'block';
  } catch {
    return 'block';
  }
}
