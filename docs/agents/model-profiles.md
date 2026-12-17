# Agent Model Profiles

This file defines the recommended model and reasoning-effort defaults for PNW Angler agents. Treat these as defaults, not hard rules. Raise effort when the task is safety-sensitive, ambiguous, or architecture-heavy. Lower effort when the task is mechanical and well-covered by tests.

## Default Recommendation

Use a strong frontier model for all agents by default. Prefer changing reasoning effort before changing model family.

```yaml
default_model: gpt-5.5
default_verbosity: medium
```

## Profiles

### Coordinator Agent

```yaml
model: gpt-5.5
reasoning_effort: medium
verbosity: medium
temperature: 0.2
```

Use `high` reasoning when the feature spans multiple packages, changes architecture, or affects regulation-sensitive behavior.

### Research Agent

```yaml
model: gpt-5.5
reasoning_effort: high
verbosity: medium
temperature: 0.1
```

Use `xhigh` only for conflicting regulations, unclear emergency-rule precedence, or complex source reconciliation. Research output must preserve citations, effective dates, last-updated dates, and uncertainty.

### Coding Agent

```yaml
model: gpt-5.5
reasoning_effort: medium
verbosity: medium
temperature: 0.1
```

Use `high` reasoning for shared schemas, rule-engine behavior, data ingestion, offline sync, or cross-package refactors. For narrow mechanical edits with clear tests, `medium` is the default.

### Test Agent

```yaml
model: gpt-5.5
reasoning_effort: medium
verbosity: medium
temperature: 0.1
```

Use `high` reasoning for regulation fixtures, parser validation, marine boundary logic, emergency-rule override behavior, and regression analysis.

### Code Review Agent

```yaml
model: gpt-5.5
reasoning_effort: high
verbosity: medium
temperature: 0.1
```

Review should bias toward finding defects, missing tests, and safety risks. Use `xhigh` only for large diffs, architecture changes, security-sensitive changes, or regulation-sensitive behavior.

## Lower-Cost Interactive Option

For fast, low-risk local iterations, use a smaller model only when the task is mechanical and validation is strong:

```yaml
model: gpt-5.4-mini
reasoning_effort: medium
verbosity: low
```

Do not use the lower-cost profile for regulation interpretation, emergency-rule handling, source-data transformation, or final review.

## Escalation Rules

Raise reasoning effort when any of these are true:

- The change affects rule decisions, marine boundaries, emergency-rule precedence, source traceability, confidence, or last-updated metadata.
- The task has ambiguous source material or conflicting product constraints.
- The work crosses package boundaries.
- The agent is reviewing a large or behavior-changing diff.
- The validation strategy is incomplete or failing.

Lower reasoning effort only when all of these are true:

- The task is narrow and mechanical.
- Acceptance criteria are explicit.
- Tests already cover the changed behavior.
- The agent is not interpreting source regulations or product intent.

## Example Agents SDK Configuration

Python:

```python
from agents import Agent, ModelSettings
from openai.types.shared import Reasoning

research_agent = Agent(
    name="PNW Angler Research Agent",
    instructions="Read docs/agents/research-agent.md and follow it exactly.",
    model="gpt-5.5",
    model_settings=ModelSettings(
        reasoning=Reasoning(effort="high"),
        verbosity="medium",
        temperature=0.1,
    ),
)
```

JavaScript:

```ts
import { Agent } from "@openai/agents";

export const researchAgent = new Agent({
  name: "PNW Angler Research Agent",
  instructions: "Read docs/agents/research-agent.md and follow it exactly.",
  model: "gpt-5.5",
  modelSettings: {
    reasoning: { effort: "high" },
    verbosity: "medium",
    temperature: 0.1,
  },
});
```

