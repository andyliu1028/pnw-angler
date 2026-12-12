# Verify GitHub access to OCI for PNW Angler

The first run checks identity only. The demo uses mock regulations. A separate reviewed change must select an approved private deployment target and grant only its required permissions.

## Before enabling

1. Verify main enforces review. This check skips unprotected refs. Coordinate any branch rule changes with the existing review and merge automation.
2. Under repository Settings → Environments, create oci-demo. Select the main branch only, require an independent reviewer, prevent self-review and disable bypass. Review the triggering SHA and workflow before approval.
3. In the private OCI identity domain, configure a dedicated confidential OAuth client without admin roles. Use separate setup authority for the identity propagation trust. Authorize only the runtime client ID. Use issuer https://token.actions.githubusercontent.com, type JWT, subjectType Resource, allowImpersonation true and impersonatingResource githubactions. Check for existing trusts and policies covering this type before enabling. Avoid expanding an existing shared trust.
4. Require these exact claim validations. Verify the actual subject before activation if GitHub has customized its format.

| Claim | Value |
| --- | --- |
| aud | urn:pnw-angler:oci-demo |
| repository_id | 1250772452 |
| ref | refs/heads/main |
| environment | oci-demo |
| workflow_ref | andyliu1028/pnw-angler/.github/workflows/oci-demo.yml@refs/heads/main |

5. Set environment variables OCI_DOMAIN_HOST (commercial identity domain hostname only), OCI_REGION and OCI_CLIENT_ID. Transfer OCI_CLIENT_SECRET directly to the environment secret. Keep admin credentials out of GitHub.

## Verify and revoke

After review and merge, select Actions → Verify OCI demo access → Run workflow → main. Expect OCI authentication succeeded after environment approval. A branch run should skip before requesting credentials. GetNamespace without compartment requires no added storage policy. Check OCI audit for the expected principal. Revoke by disabling the dedicated trust and client and removing the environment secret. Allow issued 20-minute tokens to expire.

For releases, build the reviewed SHA with a reviewed lockfile in a separate unprivileged job. Test the authenticated site at phone width, verify map and asset loading, and confirm anonymous access is blocked.

Planning by plan, implementation by Codex, independent workflow review by review. Local build and four tests passed with temporary dependencies. A simulated exchange verified request signing. Live verification is pending.

[Oracle exchange](https://docs.oracle.com/en-us/iaas/Content/Identity/api-getstarted/token_exchange_grant_type_workload_id-federation.htm) · [GitHub environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
