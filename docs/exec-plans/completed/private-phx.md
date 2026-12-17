# Private Phoenix demo

The private publisher shipped in [PR 12](https://github.com/andyliu1028/pnw-angler/pull/12). Public HTTPS was added separately. Use the [runbook](../../runbooks/ci-cd.md) for current access and certificate maintenance.


> Historical delivery record. See the [current index](../../README.md) for live behavior and outstanding gaps.

The goal is to publish the web demo from main to the replacement private Always Free VM in the dedicated compartment without repeated sign-in or deployment approval. Keep existing merge automation intact and the federation trust inactive. Do not add public ingress, paid resources or project management changes.

## Implementation and acceptance

1. Run lint, type checking, tests and a production build of apps/web-demo in a job without OCI credentials. Bind the release to its commit. Keep build scripts and browser code outside the privileged job.
2. For supervised setup, gate the hosted deployment job on the intended repository, main branch and oci-pnw-angler environment. After cutover, only the locked controller branch can enter this environment. First verify a read-only signed OCI request, target compartment, Phoenix VM and private networking. Keep the temporary admin key out of output, artifacts and app code. Replace the temporary signer with the dedicated identity described below. Keep federation inactive until its separate checks pass.
3. The tenancy has zero available service gateways. Reuse the existing VCN, subnet, private SSH rules, Bastion and route tables. Do not add gateways. Test the existing Bastion using a temporary PORT_FORWARDING session to the VM's private SSH port. Serialize deployments and add only the runner's individual IPv4 address to the Bastion allowlist for the test. Use an ephemeral Bastion session key. Verify the relay against the [session public host key](https://docs.oracle.com/en-us/iaas/tools/python/latest/api/bastion/models/oci.bastion.models.Session.html) when supplied. Otherwise use first contact for the public relay with a disposable key and no agent forwarding. Always pin the target SSH host key from the authenticated instance boot log. End the session and restore the original allowlist on exit. Verify cleanup after both successes and failures.
4. Use cloud-init to run the reviewed tools/phx/bootstrap.sh with only the dedicated deployment public key on the replacement. Verify initialization and the SSH host keys from the new boot record. Never transfer the Cloud Shell private key. Limit the deploy key to release installation and required verification, denying interactive shell access and arbitrary forwarding. Report this prerequisite as pending until installed and tested.
5. Serve atomic static releases on VM loopback with Python under systemd running as a nonroot dynamic user. Retain the prior release for rollback. Verify the release ID, app rendering, local JS, CSS and loaded map tile images in a browser over the authenticated private path. Confirm the target rejects anonymous SSH before opening the authenticated tunnel. Check that the VM has no public IP and only the loopback web listener serves HTTP. Report failed checks and untested steps separately.

## Approved replacement and cutover

The original VM login belongs to a different Cloud Shell user. The owner approved replacement in Phoenix AD2. The overlap uses two E2 Micro instances and 147 GB of combined boot storage. Stop on any capacity or cost uncertainty.

Point all live checks and release operations at the replacement instance ID and private address 10.84.1.58. Use the owner-approved temporary OCI API key only for supervised setup and deployment. Keep unattended publishing disabled pending restricted credentials and verified workflow controls.

Keep the original server and its boot volume intact until the replacement passes the live browser checks, anonymous SSH denial and temporary access cleanup. On failure, preserve the original and report the failed check. After success, confirm the old and new instance IDs differ, retire only the approved original server and its boot volume, and verify the replacement remains healthy. Leave unrelated resources untouched.

## Supervised release checks

- Keep the global release flag off. Require manual dispatch with the exact reviewed commit SHA and verify it matches both the run and current main before using the temporary signer. Reject mismatches.
- Bastion rejected the first public key after reporting ACTIVE. Retry only the initial relay login with bounded attempts and backoff. Keep host verification intact. Never retry publication as part of connection setup. On exhaustion, fail and clean up.
- Give Chrome a bounded startup window for its local debugging endpoint. Fail promptly if Chrome exits or the deadline expires. Keep browser assertions and rollback intact.

## Restricted automatic releases after supervised setup

1. Record the VM identity, private address and SSH host public keys from the authenticated replacement boot record in the independently reviewed controller revision. Pin the target keys on every connection. Reject key changes until a new boot record is verified. The runtime identity needs no console history access.
2. Create the controller branch from the reviewed revision. Inspect every workflow on that branch for access to secrets. [Lock the branch](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), prohibit force pushes and deletion, and apply restrictions to administrators. Verify the live protection before moving credentials. Restrict oci-pnw-angler to that exact branch only, remove main and all tag rules, and disable administrator bypass. [Environment rules use the workflow ref](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments). Keep ordinary main merges unchanged.
3. Replace the temporary admin signer with a dedicated OCI IAM user scoped to the demo Bastion in pwn-angler. Allow only required Bastion reads, single-client allowlist updates and temporary session operations for the intended target. Verify the effective privileges and resource filters. Block unattended use if broader permissions are required. Keep the forced-command deployment key separate. Never expose credentials to main.
4. Keep the controller workflow path and workflow_dispatch input schema on the default branch. On main pushes use a standalone job with no checkout, environment or app code and only actions: write to [dispatch the locked ref](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event) with the pushed SHA. GitHub permits [workflow dispatch with GITHUB_TOKEN](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow). Verify push delivery separately if existing merge automation uses GITHUB_TOKEN, since ordinary pushes by that token can skip workflows.
5. The controller verifies repository ID, event and full locked branch ref. Its GITHUB_SHA identifies controller code. Validate the separate 40-hex source SHA against the live main tip before building and again inside the serialized deployment before publishing. Reject stale, arbitrary or malformed inputs. Fetch that source commit only on an isolated hosted build runner with read-only checkout, no persisted credentials and no environment secrets. Bind the static artifact to this run and source SHA. The deployment runner checks out only the locked controller commit, uses pinned actions and treats the site archive as data. Verify release.txt against the source SHA.
6. Test a valid main release without a reviewer prompt. Verify direct main and tag access is denied, stale dispatches fail, and a changed main workflow cannot read deployment credentials. Confirm the authenticated private browser checks, anonymous SSH rejection, rollback and Bastion cleanup before declaring automation complete.

The independent plan agent prepared this plan. Record implementation, validation, independent review and any re-review in the PR before merge.
