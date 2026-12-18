import { describe, expect, it } from 'vitest';
import { getStableNavigation, stableOrigin, stableUrl } from './stableNavigation';

const link = { isTopFrame: true, userActivated: true };
const redirect = { isTopFrame: true, userActivated: false };

describe('Stable WebView navigation', () => {
  it('allows the Stable site and its same-origin forms, redirects, and frames', () => {
    expect(getStableNavigation(stableUrl, redirect)).toBe('webview');
    expect(getStableNavigation(`${stableOrigin}/#catch`, link)).toBe('webview');
    expect(getStableNavigation(`${stableOrigin}/`, { ...redirect, isTopFrame: false })).toBe('webview');
  });

  it('launches only explicitly selected external HTTPS links in the browser', () => {
    const official = 'https://wdfw.wa.gov/fishing/regulations';
    expect(getStableNavigation(official, link)).toBe('browser');
    expect(getStableNavigation(official, redirect)).toBe('block');
    expect(getStableNavigation(official, { ...link, isTopFrame: false })).toBe('block');
    expect(getStableNavigation(`${stableOrigin}.example.org/`, link)).toBe('browser');
  });

  it.each(['http://example.org', 'javascript:alert(1)', 'file:///private/test', 'mailto:user@example.org',
    'https://name@example.org/', 'https://name:pass@example.org/', 'invalid URL'])('blocks unsafe navigation to %s', url => {
    expect(getStableNavigation(url, link)).toBe('block');
  });
});
