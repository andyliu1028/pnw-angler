# Private Phoenix release

The release job serves apps/web-demo through a private SSH tunnel. The OCI API signer can request a Bastion session. It has no Linux login. The VM has no public IP. No gateway or internet route is required. The inactive OIDC draft is separate.

## Install once or repair an existing installation

The replacement receives bootstrap.sh as first-boot user data with the existing PHX_DEPLOY_PUBLIC_KEY. Do not rotate the matching key for a routine replacement. For manual repair, use a signed-in Cloud Shell session with the original opc SSH key. Attach Cloud Shell to the private subnet and temporarily permit TCP 22 only from its assigned private /32. Preserve the Bastion rule and restore it as the sole rule before disconnecting. Verify the VM SSH host key against the OCI boot record first.

Review bootstrap.sh at the exact merged revision before running it. Generate a dedicated ed25519 key with ssh-keygen on a trusted client and supply its private half only to the GitHub environment oci-pnw-angler secret PHX_DEPLOY_KEY via gh secret set using standard input. Take the first two fields of its public key as PUBLIC_KEY. On the authorized client with the original VM login and verified host key, run

    ssh -T -o StrictHostKeyChecking=yes -i ~/.ssh/pnw-angler-phx opc@10.84.1.58 "sudo bash -s -- '$PUBLIC_KEY'" < tools/phx/bootstrap.sh

The installer adds pnwdeploy, a restricted SSH account, and pnw-private.service. The web process runs as a dynamic nonroot user. The deployment identity only publishes static archives, rolls back the current revision and forwards to the local site. The existing opc key stays in Cloud Shell.

## Activate and validate

Select a restricted OCI identity for ongoing releases. The temporary admin signer is for supervised setup only. Protect the workflow and tools before enabling unattended use. For a supervised manual release only, set the repository variable PHX_SUPERVISED_SHA to the reviewed main commit and clear it after dispatch. For automatic publishing set PHX_RELEASE_ENABLED to true after restricting the signer and protecting workflow changes. Dispatch release-phx.yml from main for the first release. Subsequent web changes on main run automatically. A skipped deploy means only the build was tested.

The workflow checks anonymous SSH denial, serves the commit through a tunnel at http://127.0.0.1:18443/ and verifies the release, app, CSS, JS, polygons and external tile images in Chrome. That address only works on the machine holding the authenticated tunnel. HTTP itself trusts VM loopback. For manual viewing, forward local port 18443 to 127.0.0.1:18443 using an authenticated SSH session to the VM via Bastion. No public URL exists.

Browser failure after publication triggers rollback. For manual rollback use the restricted SSH command rollback followed by a space and the failed full commit SHA. With no previous version the site is withdrawn. Check cleanup after cancellation or runner loss. Delete only the failed run's session and remove its temporary runner /32 if left behind. Keep the console history containing the VM's boot keys for host verification.
