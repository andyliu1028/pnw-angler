# Private Phoenix demo

The goal is to publish the web demo from main to the existing private Always Free VM in the dedicated compartment without repeated sign-in or deployment approval. Keep existing merge automation intact and the federation trust inactive. Do not add public ingress, paid resources or project management changes.

## Implementation and acceptance

1. Run lint, type checking, tests and a production build of apps/web-demo in a job without OCI credentials. Bind the release to its commit. Keep build scripts and browser code outside the privileged job.
2. Gate the hosted deployment job on the intended repository, main branch and oci-pnw-angler environment. First verify a read-only signed OCI request, target compartment, Phoenix VM and private networking. Keep the temporary admin key out of output, artifacts and app code. Replace with restricted federation after independent workflow controls are verified.
3. In the dedicated VCN only, use a [free service gateway](https://www.oracle.com/cloud/networking/virtual-cloud-network/faq/) and route to the regional Oracle Services Network (OSN). Limit the new egress rule to TCP 443 to that service label. Preserve existing private SSH rules and keep public routing disabled. Enable only the Bastion plugin change on the target Oracle Cloud Agent and verify it is running before requesting [managed SSH](https://docs.oracle.com/en-us/iaas/Content/Bastion/Tasks/create-session-managed-ssh.htm).
4. Serialize deployments, temporarily add only the runner's individual IPv4 address to the Bastion allowlist, and use an ephemeral key pair per managed SSH session. Leave the original Cloud Shell key in place. Verify the Bastion host using the [session public host key](https://docs.oracle.com/en-us/iaas/tools/python/latest/api/bastion/models/oci.bastion.models.Session.html) and the target separately using authenticated instance host key evidence. End the session and restore the original allowlist on exit. Verify cleanup.
5. Serve static files on VM loopback with atomic release switching and retain the prior release for rollback. Forward the runner's loopback port to VM loopback over the authenticated SSH connection through Bastion. Verify the release ID, app rendering, local JS, CSS and loaded map tile images in a browser. Test denial from outside the authenticated path. Report failed checks and untested steps separately.

The independent plan agent prepared this plan. Record implementation, validation, independent review and any re-review in the PR before merge.
