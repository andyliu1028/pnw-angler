# Private reference data delivery

The private PNW Angler data repository is the source for maintained guide and map data. It contains the species catalog, WDFW guide images, reviewed Stable and Preview rules snapshots, and WDFW marine geometry. Stable and Preview remain separate release channels. Stable starts with its already approved snapshot bytes. The migration preserves each rules snapshot's original date, identifiers and source links.

## Publication

1. Validate the entire private revision in GitHub Actions. Publish the reviewed commit only after validation succeeds.
2. Fetch the published commit on Phoenix with the existing read-only deploy key. Read the required files as Git blobs, validate again with the installed validator, and activate the complete revision atomically. Retain the previous validated revision for in-flight requests and recovery.
3. Serve the rules and geometry over HTTPS as public map data. Serve the WDFW guide and image bytes only after the Fish ID invite check. Keep the existing guide response versions during migration.
4. Load each channel’s current synced rules and the marine geometry in both hosted web channels. The browser downloads guide images for the profile being viewed. Updated images and descriptions do not require a web release.

## Acceptance and recovery

- Compare the migrated rules and geography with the approved inputs. Verify source dates and unknown or unavailable behavior. Both channels display the snapshot date. The [snapshot freshness follow-up](snapshot-freshness.md) changes the new builds to retain the latest validated reported statuses and limits across midnight without implying verified current permission; deployed Stable retains its pinned behavior until promotion.
- Validate file types, data shape, image references and hashes. A failed sync must leave the previous release available.
- Verify the server routes and browser contracts for private guide images, visibility, and guide rendering after a profile switch.
- Publish the private dataset and install the reviewed VM runtime before publishing the client. Verify both channels and the live data version after release.
- Revert a data change in the private repository to publish the previous content. Restore the previous API or edge configuration if a runtime upgrade fails. Roll back the Preview client before rolling back its data endpoints.
