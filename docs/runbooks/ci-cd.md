# CI/CD for the OCI Phoenix

## Before review

[Stable](https://pnw-angler.129-146-236-197.sslip.io/) serves the approved root. [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) tracks main. Both ship in one atomic archive. Expo runs separately for local development. Stable serves the approved app and reads its dated rules at `/api/v1/snapshot.json`. On Phoenix the edge serves rules from the validated private reference-data publication. Stable loads marine boundaries from the same Phoenix publication. The snapshot and boundaries included in the pinned archive are the publisher smoke baseline. A publisher release changes Preview and keeps the approved Stable directory pinned.

## Edge cutover

After confirming /preview/index.html and /preview/release.txt on the VM, replace the old Expo handler in pnw-edge with [these directives](../../tools/phx/routes.caddy) inside the existing site block before the catch-all proxy. Remove the separate Expo upstream. Validate the full Caddy configuration, reload and run the public smoke check. Keep the previous configuration for recovery. New VM bootstraps handle the directory directly. The locked publisher cannot change an existing edge. Never rerun bootstrap on a live host.

Start with `git status -sb` and `git fetch origin`. Compare against current main. Preserve unrelated edits. Use the repository review and merge process. Record each gate and any skipped checks in the feature plan.

Stage new documentation so the checker sees the same paths as CI. From the monorepo root, use the pinned package manager and run these commands.

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm docs:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Check changed screens at phone width. Exercise map selection, zoom, assets and the relevant fixture cases. Verify unknown and emergency states when touching regulation logic. Never interpret a missing search result as permission to fish.

## Release path

1. On the deployed main revision, `.github/workflows/release-phx.yml` dispatches when `PHX_RELEASE_ENABLED=true`. The locked `phx-publisher` branch verifies the requested SHA equals current main. A successful dispatch alone does not mean the app is live.
2. The locked publisher assembles the approved Stable directory and a separate Preview build. It verifies hashes for the entire Stable directory, including the API response. A Stable promotion requires explicit approval of the candidate manifest, independent review and a tested rollback. For a local candidate, run `SOURCE_SHA=$(git rev-parse HEAD) node tools/phx/package.mjs --candidate <empty-directory>` after the frozen root install. For a promotion, set `PNW_REFERENCE_DATA_DIR` to the verified private publication files so the candidate uses their exact snapshot and boundary bytes. Check the candidate root, both API responses, and Preview, then update the protected publisher with the approved files and manifest. The public root and Preview revision files identify the archive. The date in the snapshot response identifies the reviewed rule data.
3. The restricted publish job uses `oci-pnw-angler`. The separate, owner-only Fish ID credential handoff also uses that environment when provisioned. Preserve its exact branch restriction and admin-enforced lock. Keep the publisher's OCI signing key and restricted `pnwdeploy` SSH key in that GitHub environment. Retrieve the `opc` key for manual VM administration from OCI Secret Management using the [Phoenix credential runbook](../../tools/phx/README.md#credentials). Never run application scripts with deployment credentials. Do not activate the old OIDC trust, restore administrator keys or loosen the environment for retries.
4. The publisher opens temporary Bastion access, checks the pinned host key, rejects anonymous SSH and verifies the release through VM loopback. The public HTTPS edge is separate. No personal login or per-release approval is needed.

Inspect both runs and compare the public release with the intended full SHA. The public smoke checks code hashes and verifies that the live map files are present. The locked loopback smoke checks the exact hashes of the map fixtures in the approved archive. For a manual retry, use `gh workflow run release-phx.yml --ref main` once the cause is fixed.

```powershell
gh run list --workflow release-phx.yml --limit 6
$expected = gh api repos/andyliu1028/pnw-angler/commits/main --jq .sha
$site = 'https://pnw-angler.129-146-236-197.sslip.io'
node tools/phx/smoke.mjs $expected
if ($LASTEXITCODE) { throw "Public route verification failed" }
$served = (Invoke-RestMethod "$site/release.txt").Trim()
if ($served -ne $expected) { throw "Expected $expected but saw $served" }
```

Open the site without cookies. Confirm HTTPS, both channels, the rules API and its content type, the visible snapshot date, map boundaries and area selection. The site is intentionally public. Keep personal data, credentials and private fixtures out of all assets. SSH must remain restricted to Bastion.

## Private reference data

Update the guide, images, rules snapshots, and marine boundaries in the private reference-data repository. Its workflow validates the changes and advances the published branch. The VM's read-only sync installs the complete revision and retains its previous copy. The web release keeps its existing build credentials and does not read the private repository. Verify the served revision and public map payload after publication. Guide assets require a valid Fish ID invite and do not consume credits. See the [delivery plan](../exec-plans/active/private-reference-data.md).

## Fish ID runtime

The static release can discover hosted Fish ID once the Phoenix operator follows the [Fish ID runbook](../../tools/phx/fish-id/README.md). After the service is enabled, verify invite rejection and the grouped results and guide on both channels using that runbook. Use mocked responses for repeated browser checks to preserve the shared recognition allowance.

## Operations and recovery

The Phoenix compartment is `pwn-angler`. The 10 Mbps load balancer forwards TCP 443 to the private VM on 8443. The `pnw-edge` Caddy service forwards to 127.0.0.1:18443. A VM replacement needs the edge service and certificate provisioned separately. The shared sslip.io name depends on the current public IP. Check the live certificate before expiry. The first certificate expires 2027-03-16 UTC and renewal is manual. Keep the private key on the VM, validate the renewed chain, restart pnw-edge and retest externally.

If the post-install browser check fails, inspect the rollback step and compare release.txt with the previous good SHA. For a bad release that passed checks, revert the offending change through the usual merge path. An edge-only outage calls for checking DNS, certificate, listener, backend health and pnw-edge before reverting code. After any failure verify temporary Bastion session deletion and removal of that run's runner IP. Preserve other sessions. Pause dispatch with PHX_RELEASE_ENABLED=false for publisher repairs. Never open public SSH to debug a failed release.
