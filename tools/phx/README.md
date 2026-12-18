# Phoenix release

The release job deploys Stable and Preview through an OCI Bastion tunnel to the backend at `10.84.3.10`. The OCI API signer can request a Bastion session and has no Linux login. The backend's public subnet provides outbound HTTPS for Fish ID. Its ingress rules allow SSH from the Bastion's private endpoint and TCP 8443 from the load balancer subnet. The load balancer continues to serve both channels at the existing public hostname.

## Install once or repair an existing installation

The current replacement uses a clone of the previous boot volume, preserving the static site, edge TLS configuration, and existing deploy key. A fresh installation uses `bootstrap.sh` with the existing `PHX_DEPLOY_PUBLIC_KEY`. For manual repair, verify the VM SSH host key against the OCI boot record and use the authorized `opc` key. If Cloud Shell needs a temporary TCP 22 ingress rule, scope it to the session's assigned private /32 and remove it after the repair. The historical `prepare-phx.yml` and `inspect-phx.yml` assume the earlier private subnet. Use the publisher's deployment check for the replacement.

For a fresh installation, review bootstrap.sh at the exact merged revision before running it. Generate a dedicated ed25519 key with ssh-keygen on a trusted client and supply its private half only to the GitHub environment oci-pnw-angler secret PHX_DEPLOY_KEY via gh secret set using standard input. Take the first two fields of its public key as PUBLIC_KEY. On the authorized client with the authorized VM login and verified host key, run

    ssh -T -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519 -i ~/.ssh/pnw-angler-phx-admin-20261217 opc@10.84.3.10 "sudo bash -s -- '$PUBLIC_KEY'" < tools/phx/bootstrap.sh

The installer adds pnwdeploy, a restricted SSH account, and pnw-private.service. The web process runs as a dynamic nonroot user. The deployment identity only publishes static archives, rolls back the current revision and forwards to the local site. The existing opc key stays in Cloud Shell.

## Activate and validate

The release workflow on main dispatches phx-publisher using only actions write permission. The locked branch must be the only deployment branch in oci-pnw-angler. Only the publisher reads the compartment-scoped OCI signing key and the separate forced-command SSH key. Do not use an administrator signer. Keep both credentials out of the build job.

PHX_RELEASE_ENABLED controls publication. When true, pushes to main request the current commit automatically. Run release-phx.yml on main to request another build of the latest commit. Check the downstream run on phx-publisher for the actual deployment result. A successful dispatch only confirms scheduling. Merges made using a workflow GITHUB_TOKEN may require explicit workflow dispatch.

For controller maintenance, turn the flag off, finish active runs and review a replacement controller revision independently. Lock the new controller ref before switching the environment. Confirm no other refs match and re-enable releases only after checking the signer, target and environment. Confirm the pinned SSH host key against a fresh authenticated boot record after VM replacement.

The workflow checks anonymous SSH denial, serves the commit through a tunnel at http://127.0.0.1:18443/ and verifies the release, app, CSS, JS, polygons and external tile images in Chrome. That address is available on the machine holding the authenticated tunnel. For a backend cutover, verify the deployment through Bastion before switching the load balancer. After the switch, check [Stable](https://pnw-angler.129-146-236-197.sslip.io/) and [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/) and confirm SSH and web ports are unreachable directly on the backend's public IP.

Browser failure after publication triggers rollback. For manual rollback use the restricted SSH command rollback followed by a space and the failed full commit SHA. With no previous version the site is withdrawn. Check cleanup after cancellation or runner loss. Delete only the failed run's session and remove its temporary runner /32 if left behind. Keep the console history containing the VM's boot keys for host verification.
