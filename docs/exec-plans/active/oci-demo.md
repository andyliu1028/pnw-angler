# Verify GitHub access to OCI for PNW Angler

The first run checks identity only. The demo uses mock regulations. A separate reviewed change must select an approved private deployment target and grant only its required permissions.

## Before enabling

1. Use the existing PR review process. Before enabling credentials for unattended runs, verify that direct unreviewed changes to the privileged workflow are blocked. A main-only environment rule alone does not enforce code review.
2. Reuse the existing oci-pnw-angler environment and allow deployments only from the main branch. Leave Required reviewers unchecked. Reviewed releases may deploy without a separate deployment approval.
3. In the private OCI identity domain, configure a dedicated confidential OAuth client without admin roles. Use separate setup authority for the identity propagation trust. Authorize only the runtime client ID. Use issuer https://token.actions.githubusercontent.com and public key endpoint https://token.actions.githubusercontent.com/.well-known/jwks, type JWT, subjectType Resource, allowImpersonation true and impersonatingResource githubactions. Check for existing trusts and policies covering this type before enabling. Avoid expanding an existing shared trust.
4. Require these exact claim validations. Verify the actual subject before activation if GitHub has customized its format.

| Claim | Value |
| --- | --- |
| aud | urn:pnw-angler:oci-demo |
| repository_id | 1250772452 |
| ref | refs/heads/main |
| environment | oci-pnw-angler |
| workflow_ref | andyliu1028/pnw-angler/.github/workflows/oci-demo.yml@refs/heads/main |

5. In oci-pnw-angler, set environment variables OCI_DOMAIN_HOST (commercial identity domain hostname only), OCI_REGION (us-phoenix-1, the verified home region) and OCI_CLIENT_ID. The audience urn:pnw-angler:oci-demo and workflow filename remain unchanged. After verifying the workflow is protected, transfer OCI_CLIENT_SECRET directly to the environment secret. Keep admin credentials out of GitHub.

## Verify and revoke

After review and merge, select Actions → Verify OCI demo access → Run workflow → main. Expect OCI authentication succeeded. A branch run should skip before requesting credentials. GetNamespace without compartment requires no added storage policy. Check OCI audit for the expected principal. Revoke by disabling the dedicated trust and client and removing the environment secret. Allow issued 20-minute tokens to expire.

For releases, build the reviewed SHA with a reviewed lockfile in a separate unprivileged job. Test the authenticated site at phone width, verify map and asset loading, and confirm anonymous access is blocked.

Planning by plan, implementation by Codex, independent workflow review by review. Local build and four tests passed with temporary dependencies. A simulated exchange verified request signing. Live verification is pending.

[Oracle exchange](https://docs.oracle.com/en-us/iaas/Content/Identity/api-getstarted/token_exchange_grant_type_workload_id-federation.htm) · [GitHub environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
