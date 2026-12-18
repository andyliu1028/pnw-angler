# CI/CD for the OCI Phoenix

## Before review

[Stable](https://pnw-angler.129-146-236-197.sslip.io/) serves the approved root. [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) tracks main. Both ship in one atomic archive. Expo runs separately for local development. The first migration requires the edge change below. Until verified, use local Preview.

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
2. The locked publisher runs standalone npm ci and npm run build in apps/web-demo without deployment secrets. With SOURCE_SHA set, the build verifies the approved Stable file hashes, installs frozen root dependencies and adds Preview under dist/preview. The root release.txt identifies the combined package. Stable changes require explicit approval of a new manifest in tools/phx/stable.json, review of the locked browser assertions and a tested rollback. Never refresh hashes to silence a failure.
3. Only the restricted publish job uses `oci-pnw-angler`. Preserve its exact branch restriction and admin-enforced lock. Keep OCI signing and SSH keys in environment secrets. Never run application scripts with deployment credentials. Do not activate the old OIDC trust, restore administrator keys or loosen the environment for retries.
4. The publisher opens temporary Bastion access, checks the pinned host key, rejects anonymous SSH and verifies the release through VM loopback. The public HTTPS edge is separate. No personal login or per-release approval is needed.

Inspect both runs and compare the public release with the intended full SHA. For a manual retry, use `gh workflow run release-phx.yml --ref main` once the cause is fixed.

```powershell
gh run list --workflow release-phx.yml --limit 6
$expected = gh api repos/andyliu1028/pnw-angler/commits/main --jq .sha
$site = 'https://pnw-angler.129-146-236-197.sslip.io'
node tools/phx/smoke.mjs $expected
if ($LASTEXITCODE) { throw "Public route verification failed" }
$served = (Invoke-RestMethod "$site/release.txt").Trim()
if ($served -ne $expected) { throw "Expected $expected but saw $served" }
```

Open the site without cookies. Confirm certificate trust, JS, CSS, visible boundaries, map tiles, zoom and area selection. The site is intentionally public. Keep personal data, credentials and private fixtures out of all assets. SSH must remain restricted to Bastion.

## Operations and recovery

The Phoenix compartment is `pwn-angler`. The 10 Mbps load balancer forwards TCP 443 to the private VM on 8443. The `pnw-edge` Caddy service forwards to 127.0.0.1:18443. A VM replacement needs the edge service and certificate provisioned separately. The shared sslip.io name depends on the current public IP. Check the live certificate before expiry. The first certificate expires 2027-03-16 UTC and renewal is manual. Keep the private key on the VM, validate the renewed chain, restart pnw-edge and retest externally.

If the post-install browser check fails, inspect the rollback step and compare release.txt with the previous good SHA. For a bad release that passed checks, revert the offending change through the usual merge path. An edge-only outage calls for checking DNS, certificate, listener, backend health and pnw-edge before reverting code. After any failure verify temporary Bastion session deletion and removal of that run's runner IP. Preserve other sessions. Pause dispatch with PHX_RELEASE_ENABLED=false for publisher repairs. Never open public SSH to debug a failed release.
