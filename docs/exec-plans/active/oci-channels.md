# OCI channel migration

Keep the approved root intact and publish the [map](../../features/api-contracts/UX.md) from main. No production API or Stable promotion is included.

1. Verify the standalone root build against the currently served assets. Package Preview in the existing unprivileged build. Fail on root drift or a missing revision.
2. Check documentation, API contracts, browser flows and the assembled archive. Reject stale links, wrong revisions, missing scripts and fallback HTML. Record independent review and CI on the PR.
3. Follow the [edge cutover and recovery steps](../../runbooks/ci-cd.md). Keep this plan active until the external checks pass. Roll back the package and restore the prior edge configuration if needed.
