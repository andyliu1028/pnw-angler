# UX guidelines

Preserve the approved map interaction direction from apps/web-demo, not its exact implementation. Review visual changes against approved deterministic screenshots.

- No area or species overlay selected by default; boundaries visible; selection highlights entire area and opens detail; tap empty map to dismiss. No redundant Puget Sound / Map only box.
- Map gestures and controls: pan, native pinch zoom, zoom controls where appropriate, mouse wheel on web; selection must not conflict with pan; polygons stay aligned. Provide accessible alternative area selection.
- Glanceable summaries with explicit text alongside color; do not equate open targeting with retainable fish. Show conditions before a user acts. Label all mock data visibly.
- Source links and last verified status easy to find; distinguish unavailable, stale, unsupported and closed. Never use green status for unknown.
- Outdoor readability: high contrast, comfortable touch targets (aim for 44pt iOS / 48dp Android), scalable text, screen-reader labels, no color-only encoding.
- Keep permission requests contextual; manual lookup remains available. Never imply a mock GPS marker is actual location.
- Loading and offline states preserve context. Avoid silently resetting area or species when controls are used.
- Document new screen flows and edge states in product spec; review with device screenshots and interaction tests.

The proposed [mobile experience spec](specs/mobile-experience.md) defines navigation, screen contracts, edge states and acceptance criteria. Review and approve it before M1. Major UX changes require updated wireframes/state descriptions and interaction/visual regression evidence.
