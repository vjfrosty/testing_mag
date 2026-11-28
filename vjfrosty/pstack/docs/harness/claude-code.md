# pstack in Claude Code

The skills in this bundle are already rewritten for Claude Code: they name the `Agent` tool, `AskUserQuestion`, `.claude/` paths, and Claude Code model values. This file covers what a rewrite cannot. `<pstack>` means the folder that holds this skill's `SKILL.md`.

## Subagents

- Spawn with the `Agent` tool. `general-purpose` can edit and keeps the session's MCP tools. `Explore` is the read-only type: its brief also says "do not edit files", and you check `git status` afterward.
- Subagents run in the background by default and notify you when they finish. Never poll or sleep for them.
- `isolation: "worktree"` gives a worker its own git worktree. Name the branch or commit it checks out.
- There is no resume. To continue a finished agent's work, spawn a new one and paste the earlier result into its brief, or use `SendMessage` while it is still addressable.
- `poteto-agent` and `comment-sicko`: if the `Agent` tool lists them (the user copied `<pstack>/agents/*.md` to `~/.claude/agents/`), use them by name. Otherwise spawn `general-purpose`, start the brief with `Read <pstack>/agents/<agent>.md and follow it as your instructions.`, and pass the `model` and `effort` from that file's frontmatter.

## Models

- A model value is `<model> <effort>`, such as `opus xhigh`: pass `model: "opus"` and `effort: "xhigh"` on the `Agent` call. `model` takes only `fable`, `opus`, `sonnet`, `haiku`.
- `inherit-parent` or `auto`: omit `model` so the agent runs on the session model.
- `~/.claude/rules/pstack-models.md` holds the user's per-role choices, written by `setup-pstack`. Claude Code loads it into every new session. If its lines are not in context, read the file. If the file or the role's line is missing, use the skill's default.
- Every model here is Claude, so where pstack wants a second opinion from another vendor, it asks for another model family. That is weaker than a cross-vendor check. Say so when a verdict rests on it.

## Running a skill

- Another pstack skill (`/name` or "the **name** skill"): `Read` `<pstack>/skills/<name>/SKILL.md` and follow it. Never call the `Skill` tool for a bundled skill. When you tell the user to type one, write `/pstack <name>`.
- A link to `https://github.com/cursor/plugins/blob/main/pstack/<path>`: read `<pstack>/<path>` when that file exists, and never fetch it.
- Transcripts: `~/.claude/projects/<slug>/<session>.jsonl`, with `<slug>` the workspace path with each `/` and `.` turned into `-`. The newest `.jsonl` directly in that folder is the current session. `<session>/subagents/` holds its subagents. Read only this workspace's folder.
- Always-applied rules: `CLAUDE.md`, or `AGENTS.md` when no `CLAUDE.md` exists.

## Cursor-only features

Claude Code has no Cursor Automations, no Cursor cloud agent dashboard, and no built-in PR tool. When a step needs one, put one line in your reply, `Skipped in Claude Code: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor feature | Claude Code |
| --- | --- |
| Cursor Automations: routines, `update_state` calls, `api2.cursor.sh/automations` webhooks, routine wakes, `SendToUser` secret requests | Skip with the line. For a timed wake in a cloud session, use `/loop` or a scheduled task instead, and say so. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the step's forge command. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| A built-in PR tool | Use the forge command the step gives, such as `gh pr create`. That is not a skip, so write no line. |
