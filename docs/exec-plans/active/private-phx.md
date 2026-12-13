# Private Phoenix demo

The goal is to publish the web demo from main to the replacement private Always Free VM in the dedicated compartment without repeated sign-in or deployment approval. Keep existing merge automation intact and the federation trust inactive. Do not add public ingress, paid resources or project management changes.

## Implementation and acceptance

1. Run lint, type checking, tests and a production build of apps/web-demo in a job without OCI credentials. Bind the release to its commit. Keep build scripts and browser code outside the privileged job.
2. Gate the hosted deployment job on the intended repository, main branch and oci-pnw-angler environment. First verify a read-only signed OCI request, target compartment, Phoenix VM and private networking. Keep the temporary admin key out of output, artifacts and app code. Replace with restricted federation after independent workflow controls are verified.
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

The independent plan agent prepared this plan. Record implementation, validation, independent review and any re-review in the PR before merge.
