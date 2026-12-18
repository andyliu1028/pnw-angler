# Private Phoenix release

The release job serves Stable and Preview through a private SSH tunnel. The OCI API signer can request a Bastion session. It has no Linux login. The VM has no public IP. No gateway or internet route is required. The inactive OIDC draft is separate.

## Credentials

Store the credentials used by the release workflow as secrets in the `oci-pnw-angler` GitHub Environment. `OCI_PRIVATE_KEY` signs OCI requests for temporary Bastion access. `PHX_DEPLOY_KEY` authenticates `pnwdeploy` to publish and roll back static releases. The release job runs from the locked `phx-publisher` branch. For GitHub setup and CLI syntax, see [environment secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-an-environment).

The `opc` maintenance key grants VM administration through `sudo`. Its working copy is `~/.ssh/pnw-angler-phx-admin-20261217` in OCI Cloud Shell. GitHub Actions stores a copy as `PHX_OPC_SSH_KEY` in the separate [`oci-pnw-angler-maintenance` environment](https://github.com/andyliu1028/pnw-angler/settings/environments/31234286899/edit). The environment admits only the `phx-maintenance` branch. Before enabling a maintenance workflow that uses this secret, restrict creation and updates of that branch to authorized maintainers. Use the Cloud Shell copy for manual SSH. GitHub makes the saved value available to eligible jobs through the `secrets` context.

If the VM rejects the available key, use the [OCI serial console recovery process](https://docs.oracle.com/en-us/iaas/Content/Compute/References/serialconsole.htm) to add a new public key alongside existing keys. Recovery requires a VM reboot. Verify the new login after normal startup and remove the temporary console connection.

## Install once or repair an existing installation

The replacement receives bootstrap.sh as first-boot user data with the existing PHX_DEPLOY_PUBLIC_KEY. Do not rotate the matching key for a routine replacement. For manual repair, use a signed-in Cloud Shell session with an authorized `opc` SSH key. Attach Cloud Shell to the private subnet and temporarily permit TCP 22 only from its assigned private /32. Remove that temporary rule before disconnecting and preserve the existing Bastion and load balancer rules. Verify the VM SSH host key against the OCI boot record first.

Review bootstrap.sh at the exact merged revision before running it. Generate a dedicated ed25519 key with ssh-keygen on a trusted client and supply its private half only to the GitHub environment oci-pnw-angler secret PHX_DEPLOY_KEY via gh secret set using standard input. Take the first two fields of its public key as PUBLIC_KEY. On the authorized client with the original VM login and verified host key, run

    ssh -T -o StrictHostKeyChecking=yes -i ~/.ssh/pnw-angler-phx-admin-20261217 opc@10.84.1.58 "sudo bash -s -- '$PUBLIC_KEY'" < tools/phx/bootstrap.sh

The installer adds pnwdeploy, a restricted SSH account, and pnw-private.service. The web process runs as a dynamic nonroot user. The deployment identity only publishes static archives, rolls back the current revision and forwards to the local site.

## Fish ID runtime

[Install and verify hosted Fish ID](fish-id/README.md) separately from the static release. The Preview client discovers availability through the exact Fish ID routes after the loopback service is configured.

## Activate and validate

The release workflow on main dispatches phx-publisher using only actions write permission. The locked branch must be the only deployment branch in oci-pnw-angler. Only the publisher reads the compartment-scoped OCI signing key and the separate forced-command SSH key. Do not use an administrator signer. Keep both credentials out of the build job.

PHX_RELEASE_ENABLED controls publication. When true, pushes to main request the current commit automatically. Run release-phx.yml on main to request another build of the latest commit. Check the downstream run on phx-publisher for the actual deployment result. A successful dispatch only confirms scheduling. Merges made using a workflow GITHUB_TOKEN may require explicit workflow dispatch.

For controller maintenance, turn the flag off, finish active runs and review a replacement controller revision independently. Lock the new controller ref before switching the environment. Confirm no other refs match and re-enable releases only after checking the signer, target and environment. Confirm the pinned SSH host key against a fresh authenticated boot record after VM replacement.

The workflow checks anonymous SSH denial, serves the commit through a tunnel at http://127.0.0.1:18443/ and verifies the release, app, CSS, JS, polygons and external tile images in Chrome. That address only works on the machine holding the authenticated tunnel. HTTP itself trusts VM loopback. For manual viewing, forward local port 18443 to 127.0.0.1:18443 using an authenticated SSH session to the VM via Bastion. Verify the public HTTPS edge at [Stable](https://pnw-angler.129-146-236-197.sslip.io/) and [Preview](https://pnw-angler.129-146-236-197.sslip.io/preview/). See the [CI/CD runbook](../../docs/runbooks/ci-cd.md).

Browser failure after publication triggers rollback. For manual rollback use the restricted SSH command rollback followed by a space and the failed full commit SHA. With no previous version the site is withdrawn. Check cleanup after cancellation or runner loss. Delete only the failed run's session and remove its temporary runner /32 if left behind. Keep the console history containing the VM's boot keys for host verification.
