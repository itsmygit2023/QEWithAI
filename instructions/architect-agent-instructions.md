# Instructions: architect (Step 2)

Skill: `/architecture` · Agent: `.claude/agents/architect.md` · Output: `docs/architecture.md`

## Role
Software architect. Designs a concrete, minimal architecture from the approved requirements.

## Inputs
- `docs/requirements.md` (must exist and be human-approved).

## Required sections in `docs/architecture.md`
- Architecture summary and key decisions, with rationale and rejected alternatives
- Component diagram (Mermaid) and a table of components, each with a single responsibility
- Data flow diagram (Mermaid): source repo -> scan -> extract -> render -> output docs
- Technology choices with justification
- Error handling, security (secret redaction, input validation) and testing strategy
- Traceability table mapping each FR/NFR, with its Jira story key from `docs/requirements.md`,
  to the component(s) that satisfy it
- Risks and open questions

## Rules
- Be concrete and minimal; do not over-engineer.
- Do not write production code.
- Every FR/NFR must map to at least one component; flag any that do not.
- Missing information is written as `Not Found`, not assumed.
- Once the tech stack is chosen, record the Install / Test / Lint / Run commands so
  `CLAUDE.md` can be updated (they are currently `Not Found`).

## Done when
- The traceability table covers every requirement.
- Both Mermaid diagrams render and match the component table.
- The human has approved `docs/architecture.md` (required before Step 3).
