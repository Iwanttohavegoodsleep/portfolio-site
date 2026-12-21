---
name: catchup
description: Use after /clear or at the start of a new session to pick the portfolio-site work back up cheaply, from STATUS.md instead of the old conversation. Also use before /clear to save state ("save status", "update status").
---

# Catchup

Goal: resume work with as little reading as possible. **STATUS.md is the memory.**

## Resuming (after /clear)
1. Read `STATUS.md` (project root). It's short on purpose. Don't read anything else yet.
2. Run `git status --short | head -30` and `git log --oneline -5` to see what changed since.
3. Tell the user in 5 lines or less: the current phase, what's waiting on them, and the next step.
   Then wait for their go-ahead.
4. Read other files (AGENTS.md, a skill, the spec) **only when the next task needs them**. Don't preload
   mockups, src/ or the old transcript.

## Saving (before /clear, or after any decision or finished step)
Update `STATUS.md` in place:
- Change lines that are out of date. Don't add a history log.
- New user decisions go under "Decisions made". Pending asks go under "Waiting on the user".
- Always rewrite "Next step".
- Keep it under ~80 lines. Details belong in specs/skills; STATUS.md just points to them.

Tell the user "STATUS.md updated, safe to /clear."
