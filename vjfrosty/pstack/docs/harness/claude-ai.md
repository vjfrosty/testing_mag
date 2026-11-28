# pstack on claude.ai

Read this when pstack runs where the session has no `Agent` tool, such as a claude.ai chat or project. Apply it on top of [the Claude Code adapter](claude-code.md). Where the two disagree, this file wins.

pstack assumes a coding agent with subagents, a shell in your repository, a browser, and a forge CLI. claude.ai gives you a sandbox shell (code execution), the files the user uploads, and the connectors they enabled. Each section below names what is missing, what to do instead, and how to report it. Never claim a step ran in a way it did not.

## Detect first

Before the first step, check once and keep the answers for the whole task:

| Check | How | If missing |
| --- | --- | --- |
| Shell | Run `echo ok` with the code execution tool. | Tell the user to turn on **Code execution and file creation** under Settings → Capabilities. Skills need it. Until then, do the work in the reply and give every command as a block for the user to run. |
| The user's code | Look for uploaded files, a zip, a pasted diff, or a GitHub connector. | Ask once for a zip of the repository or the files in scope. Do not guess at code you cannot see. |
| Network | Run `curl -sI https://registry.npmjs.org` and `curl -sI https://github.com`. | Work offline: no clones, no installs beyond what the sandbox has. Say which step that blocked. |
| Browser | Run `python3 -c "import playwright"` or `npx --no-install playwright --version`. | Use the "Browser" fallback below. |
| GitHub | A GitHub connector with write tools, or `gh auth status`. | Use the "Forge, CI, and PRs" fallback below. |

Unpack an uploaded repository into the sandbox and work there, so the shell steps run against real files.

## Subagents

There is no `Agent` tool, so every subagent brief runs inline, one at a time, as a **lane**:

1. Write the brief in full first, exactly as you would have passed it, in a file under `lanes/<n>-<name>.md`.
2. Do the lane. Read only what the brief names. Do not use conclusions from earlier lanes unless the brief includes them.
3. Write the lane's result to the same file, then go on to the next lane.

Independence is what a lane loses, so be honest about it:

- **Verifier and reviewer lanes** (swarm verify, `comment-sicko`, an `arena` judge, a PR verdict) start from the brief, the diff, and the files alone. Re-read them from disk, do not rely on what you remember writing. Label the verdict `PASS (self-verified, no independent agent)` or the matching `FAIL`. pstack counts only a verdict from an agent that did not write the code, so this never counts as an independent check. Tell the user that the check is still owed.
- **Fan-out** (`swarm`, `arena`, parallel owners) runs serially. When the skill asks for more than three lanes, run the three that carry the most risk, list the rest as not run, and say why.
- **`poteto-agent` and `comment-sicko`**: read `agents/<agent>.md` and follow it for that lane.
- **Model choice and effort** (`model:` lines, `setup-pstack` roles, multi-model panels) do not apply. Every lane runs on the chat's model. For a panel, run each member as a lane with a distinct lens (correctness, simplicity, the user's experience), and say that it is one model.

## Shell, repository, and git

- Run builds, tests, and repros in the sandbox when the dependencies install. When they cannot, say which check did not run and give the exact command for the user.
- Commit inside the sandbox copy with `git` so the history stays reviewable. Give the user the result as files they can download:
  - `changes.patch` from `git format-patch <base>..HEAD --stdout`, applied with `git am changes.patch`;
  - or the changed files themselves when the upload had no `.git`.
- Worktrees, `worktree-cleanup`, and the user's own transcripts (`recall`, `reflect`) are not reachable. Use the sandbox copy and this conversation instead, and say so.

## Browser (`control-ui`)

1. If Playwright and Chromium work in the sandbox, follow `control-ui` against a dev server you start there.
2. Otherwise write the repro or verification as a Playwright script the user can run (`npx playwright test repro.spec.ts`), with the expected output written down before it runs, and ask them to paste the output back.
3. For a visual bug, ask for a screenshot or recording, and the steps that trigger it. Name the evidence you need. Do not settle for "it looks fixed".

A UI change is not verified until one of these produced evidence. Say which one did.

## Forge, CI, and PRs

When there is no forge with write access:

- **Opening a PR**: run the step's slop-strip and `technical-writing` passes, then give the user the branch name, the commit messages, the PR title and body, and `changes.patch`, plus the exact `git` and `gh pr create` commands.
- **CI, babysit, bot review triage**: ask the user to paste the failing log or the review comments, then triage them as the playbook says.
- **Shipping, autopilot-stack, autopilot-full, autonomous-run, pause-safely**: these need a machine that keeps running. Say one line, `Needs Claude Code: <playbook>. <reason>.`, do the parts that fit in this chat (plan, patch, PR text), and give the user the prompt to continue in Claude Code: `/pstack poteto-mode <goal>`.

## Settings that persist

`setup-pstack` cannot write `~/.claude/rules/pstack-models.md` from claude.ai. Show the rule's content and tell the user to paste it into the project's instructions, or into the Claude Code rule file on their own machine.

## The report

End with a short **Environment** list: each step that ran inline instead of as a subagent, each check that the user still owes, and each skipped step with the line above. Keep it to facts, one line each.
