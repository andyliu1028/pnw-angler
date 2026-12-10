# Coding standard

Apply these conventions when adding or changing code. Keep unrelated formatting out of feature diffs. The nearest package's TypeScript and ESLint configuration governs executable checks. The repository EditorConfig supplies text-file defaults.

## TypeScript and React

- Use descriptive camelCase names for values and functions, PascalCase for types and React components, and a `use` prefix for hooks. Include units or time zones in names when callers could confuse them.
- Keep strict types. Accept external JSON and platform inputs as `unknown` and narrow or validate them at the boundary. Document a specific reason for any type assertion or lint suppression.
- Put deterministic domain decisions and map calculations in ordinary TypeScript functions. Keep components focused on presentation and interactions. Keep effects at I/O boundaries and clean up listeners and subscriptions.
- Derive display state from its source where possible. Model mutually exclusive outcomes with discriminated unions when callers must handle each outcome.
- Follow the package's existing module and test naming. Extract helpers when they clarify a responsibility or remove meaningful duplication. Comments should explain constraints, provenance, or a surprising decision.

## Compatibility and regression evidence

- Preserve supported caller behavior and persisted formats. When changing a format, cover an existing fixture and specify migration or fallback behavior. Handle partial failures and retries when a write spans multiple steps.
- For bug fixes, add a focused test of the externally visible failure. Use fixed clocks, data, and network fixtures for deterministic checks. Exercise the normal entry point for changes that cross package or UI boundaries.
- Keep synthetic regulations visibly labeled throughout the user journey. Production rule decisions must retain the applicable official WDFW source and effective period. Missing or conflicting evidence must yield an explicit unknown outcome.
- Run the applicable package and root checks. Record commands, results, and any unexecuted checks in the PR. Reviewers inspect readability, boundaries, and regression evidence as well as tool output.
