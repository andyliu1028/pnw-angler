# WDFW boundary markers in Preview

[Interactive map](../../features/interactive-map/PRD.md) · [UX](../../features/interactive-map/UX.md) · [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/)

Show approximate WDFW landmark locations for the selected marine area. Keep markers aligned while panning and zooming (MAP-002), preserve selection and rule lookup (MAP-003, MAP-005), and link the official area definition (MAP-004).

Pin the marker coordinates from the [WDFW recreational marine area marker layer](https://geodataservices.wdfw.wa.gov/arcgis/rest/services/FP_Projects/Recreational_Marine_Area/MapServer/0) and the Vashon Point record from [WDFW's major fishing area reference points](https://geodataservices.wdfw.wa.gov/arcgis/rest/services/ApplicationServices/Major_Fishing_Area/MapServer/3), retrieved December 17, 2026. Match landmarks to areas with [WAC 220-311-010](https://app.leg.wa.gov/wac/default.aspx?cite=220-311-010). The marker layer has no area field, so shared landmarks are assigned from the written definitions and unmatched points are omitted. The app keeps publishing its own simplified area shapes and draws marker points as an independent SVG group. Marker locations and names provide context for reading the definitions.

Verify that switching from Area 9 to Area 10 removes the Hood Canal Bridge marker, keeps the shared Apple Cove Point marker, and updates the accessible marker list. Check that pins move with the map while rule selection still works. Run the Preview build, documentation checks, and the Preview and Stable browser suites.

The Preview build, documentation checks, and all 27 Preview and Stable browser tests passed. Independent review checked the 31 marker coordinates against WDFW. A Seattle-area capture with live tiles verified the muted streets and blue water fills, and the compact-map test checked the selected status label and dot.

Revert the marker change to remove its pins and detail list. Preview is the release target. The authorized Stable release promotes the same sea marks, muted basemap, area fills, and landmark list. Its exact artifact manifest requires approval before promotion. The separate private reference-data release updates the shoreline geometry for both channels. Revert that publication separately to restore the previous geometry.
