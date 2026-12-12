# Private Phoenix demo

The goal is to publish the web demo from main to the existing private Always Free VM in the dedicated compartment without repeated sign-in or deployment approval. Keep existing merge automation intact and the federation trust inactive. Do not add public ingress, paid resources or project management changes.

## Implementation and acceptance

1. Run lint, type checking, tests and a production build of apps/web-demo in a job without OCI credentials. Bind the release to its commit. Keep build scripts and browser code outside the privileged job.
2. Gate the hosted deployment job on the intended repository, main branch and oci-pnw-angler environment. First verify a read-only signed OCI request, target compartment, Phoenix VM and private networking. Keep the temporary admin key out of output, artifacts and app code. Replace with restricted federation after independent workflow controls are verified.
3. For private access, serialize sessions, temporarily allow only the runner's individual IPv4 address in addition to the existing Bastion allowlist, and restore the original list and end the session on exit. Verify cleanup. Validate the SSH host identity. The VM login needs a separate authorized key currently held in Cloud Shell. Stop at that boundary if no safe deployment identity is available.
4. Serve static files on VM loopback with atomic release switching and retain the prior release for rollback. Use an authenticated tunnel to the real VM. Verify the release ID, app rendering, local JS, CSS and loaded map tile images in a browser. Test denial from outside the authenticated path. Report failed checks and untested steps separately.

The independent plan agent prepared this plan. Record implementation, validation, independent review and any re-review in the PR before merge.
