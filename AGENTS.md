# Agent Instructions

Project guidance is maintained in modular files. Read them before working — this file only points to them, so keep the content in the files below.

## Required reading order

1. `AGENTS.common.md` — always applies.
2. `AGENTS.code.md` — any code, content, or configuration change.
3. `AGENTS.ci.md` — CI/CD, build, deploy, or multi-repository infrastructure work.

Read the relevant files fully. On conflict, `AGENTS.common.md` takes precedence.


## Important Agentic Development Notes

### Communication
- Always respond to the user in Persian. Write code, comments, and commit messages in English.

### Git Workflow
- Before making any changes, check the current Git branch.
- Never commit directly to `main` or `dev`.
- If no suitable branch exists for the current task, create one from the base branch using `feat/<slug>`, `fix/<slug>`, or `chore/<slug>`.
- Never run destructive Git commands (`push --force`, `reset --hard`, `clean -fd`) or commit `.env`/secret files.
- After completing a task and passing all checks (lint, typecheck, tests), create a commit using Conventional Commits (e.g., `feat: ...`) with a concise, detailed body explaining *why* the change was made.

### Code & Safety
- Ask before adding new external dependencies or modifying core configuration files.
- Do not leave temporary debug logs or unused code behind.

### Next Steps
- After finishing a task, present a prioritized list of logical next steps or improvements.
- Do NOT implement new features or out-of-scope changes automatically; wait for user approval first (only fix minor bugs/lint issues directly related to your edits).

