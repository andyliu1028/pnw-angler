# Fishing trip history DESIGN

[Requirements](PRD.md) · [UX](UX.md) · [Design](DESIGN.md) · [Tests](TEST-PLAN.md) · [Index](../../README.md)

Use a dedicated versioned Preview-only localStorage namespace. Validate date, known area/species, integer counts, bounded notes, photo count and safe encoded raster image type; use data URLs created by browser canvas to resize photos before storage. No file upload or API changes. Quota errors remain visible and the unsaved form stays intact. Existing Catch records are not migrated or modified. Stable must hide the entire new journey.
