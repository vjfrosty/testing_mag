// Rewrites that turn pstack's Cursor wording into Claude Code wording for the single-skill bundle.
// Each rule must match at least once, so a wording change upstream fails the generator instead of leaving a Cursor
// name behind. File-specific rules run first, then the global ones, and the model-slug rules run last.
// `file` is a regex on the bundle-relative path. Strings in `from` match literally.

const SLUG_NOTE = "`<slug>` is the workspace path with each `/` and `.` turned into `-`";
const PROJECTS = "`~/.claude/projects/<slug>/`";

export const REWRITES = [
  // poteto-mode
  { file: /^skills\/poteto-mode\/SKILL\.md$/, from: ", not Cursor's built-in babysit skill", to: "" },
  {
    file: /^skills\/poteto-mode\/SKILL\.md$/,
    from: "**Defaults for every `Task` call.** `run_in_background: true`, agent mode (readonly strips MCP), file pointers",
    to: "**Defaults for every `Agent` call.** Background (the default), an agent type that can edit, not `Explore`, file pointers",
  },
  { file: /^skills\/poteto-mode\/SKILL\.md$/, from: "Copy its steps into the todolist tool first.", to: "Copy its steps into a task list first (`TaskCreate`, or `TodoWrite` when the session has that instead)." },
  { file: /^skills\/poteto-mode\/SKILL\.md$/, from: "A second opinion is the same prompt on another vendor's model.", to: "A second opinion is the same prompt on another model family (`fable`, `opus`, `sonnet`, `haiku`)." },
  { from: "Cursor's `/loop` command", to: "Claude Code's `/loop`" },
  {
    file: /^skills\/poteto-mode\/playbooks\/authoring-a-skill\.md$/,
    from: "Use the **create-skill** skill (Cursor's built-in for authoring SKILL.md files).",
    to: "Use the **skill-creator** skill when the session has it. Otherwise write the SKILL.md by hand in the Agent Skills format: a folder with `SKILL.md`, frontmatter `name` matching the folder and a `description` that says when to use it.",
  },
  { file: /^skills\/poteto-mode\/playbooks\/worktree-cleanup\.md$/, from: "`.cursor/worktrees/myrepo/x`", to: "`.claude/worktrees/x`" },
  { file: /^skills\/poteto-mode\/scripts\/worktree-audit\.sh$/, from: "# Transcripts dir: ~/.cursor/projects/<slugified-repo-path>/agent-transcripts.", to: "# Transcripts dir: ~/.claude/projects/<repo path with each / and . turned into ->." },
  { file: /^skills\/poteto-mode\/scripts\/worktree-audit\.sh$/, from: "sed 's#^/##; s#/#-#g')", to: "sed 's#[/.]#-#g')" },
  { file: /^skills\/poteto-mode\/scripts\/worktree-audit\.sh$/, from: 'transcripts="$HOME/.cursor/projects/$slug/agent-transcripts"', to: 'transcripts="$HOME/.claude/projects/$slug"' },
  { file: /^skills\/poteto-mode\/playbooks\/(shipping|autopilot-full)\.md$/, from: /\ba Cursor cloud agent\b/g, to: 'a worktree agent (`isolation: "worktree"`)' },
  { file: /^skills\/poteto-mode\/playbooks\/(shipping|autopilot-full)\.md$/, from: /\b(each|one) Cursor cloud agent\b/g, to: '$1 worktree agent (`isolation: "worktree"`)', optional: true },

  // Transcripts
  {
    file: /^skills\/recall\/SKILL\.md$/,
    from: 'Transcripts live at `~/.cursor/projects/<slug>/agent-transcripts/<uuid>/<uuid>.jsonl`, where `<slug>` is the workspace path with the leading slash dropped and each "/" turned into "-" (so `/Users/you/proj` becomes `Users-you-proj`). Every line is one chat message.',
    to: "Transcripts live at `~/.claude/projects/<slug>/<session>.jsonl`, where " + SLUG_NOTE + " (so `/Users/you/proj` becomes `-Users-you-proj`). Each session's subagent transcripts are in `<session>/subagents/`. Every line is one JSON event, and the `user` and `assistant` events are the chat.",
  },
  { file: /^skills\/recall\/SKILL\.md$/, from: "in agent mode because readonly strips MCP access", to: "as `general-purpose` agents, which keep the session's MCP tools" },
  { file: /^skills\/automate-me\/SKILL\.md$/, from: "The system prompt names the workspace's `agent-transcripts/` directory. Use only that path.", to: "They live in " + PROJECTS + ", where " + SLUG_NOTE + ". Use only that folder." },
  { from: "the active workspace's `agent-transcripts/` directory", to: PROJECTS },
  { from: /the system prompt names (?:the|this) path/g, to: SLUG_NOTE },
  { from: "`~/.cursor/projects/*/`", to: "`~/.claude/projects/*/`" },
  { file: /^skills\/poteto-mode\/playbooks\/session-pickup\.md$/, from: "a cloud-agent URL", to: "a cloud session URL" },

  // Subagents
  { file: /^skills\/how\/SKILL\.md$/, from: "Spawn one Task subagent with `subagent_type: generalPurpose` and `readonly: true` that explores", to: 'Spawn one `Agent` subagent with `subagent_type: "Explore"` that explores, read-only (tell it not to edit files),' },
  { file: /^skills\/arena\/SKILL\.md$/, from: "Spawn all N subagents in one message with `run_in_background: true`, each", to: "Spawn all N subagents in one message, each" },
  { file: /^skills\/arena\/SKILL\.md$/, from: "spawn one readonly judge", to: "spawn one read-only (`Explore`) judge" },
  {
    file: /^skills\/arena\/SKILL\.md$/,
    from: "Families go by prefix, and the longest match wins: `claude-fable-*`, `claude-*`, and `gemini-*`, after dropping a leading `cursor-`. Any other slug's family is its text before the first hyphen.",
    to: "Each `Agent` model value (`fable`, `opus`, `sonnet`, `haiku`) is its own family.",
  },
  {
    file: /^skills\/arena\/SKILL\.md$/,
    from: "The judge is never from the parent's vendor, and Fable counts as Claude for that check, so use the first entry from another vendor.",
    to: "The judge is never from the parent's model family, so use the first entry from another family.",
  },
  { file: /^skills\/arena\/SKILL\.md$/, from: "the vendor check did not run", to: "the family check did not run" },
  { file: /^skills\/show-me-your-work\/SKILL\.md$/, from: "on another vendor's model than the one that did the work", to: "on another model family than the one that did the work" },
  {
    file: /^skills\/swarm\/SKILL\.md$/,
    from: '`subagent_type: generalPurpose`, `environment: "cloud"`, `run_in_background: true`, and the step 3 model',
    to: '`subagent_type: "general-purpose"`, `isolation: "worktree"`, and the step 3 model',
  },
  { file: /^skills\/swarm\/SKILL\.md$/, from: 'Use `environment: "local"` only when the worker needs access to something on the user\'s computer.', to: "Leave out `isolation` only when the worker must see uncommitted changes in your checkout." },
  { file: /^skills\/swarm\/SKILL\.md$/, from: "When a worker must start from a non-default pushed branch, pass `cloud_base_branch`.", to: "When a worker must start from a non-default pushed branch, tell it to check out that branch in its worktree first." },
  { from: "`Task` subagent", to: "`Agent` subagent" },
  { from: /\bTask (subagent|tool)\b/g, to: "`Agent` $1" },
  { from: "`Task` call", to: "`Agent` call", optional: true },
  { from: "Spawn `Task` with", to: "Spawn an `Agent` with" },
  { from: "omit Task `model`", to: "omit the `Agent` call's `model`" },
  { from: "every Task spawn", to: "every `Agent` spawn" },
  { from: "the todo list", to: "the task list" },
  { from: "Open a todolist", to: "Open a task list (`TaskCreate`, or `TodoWrite`)" },
  { from: "to the todolist", to: "to the task list" },
  { from: "`subagent_type: generalPurpose`", to: '`subagent_type: "general-purpose"`', optional: true },
  { from: /\bgeneralPurpose\b/g, to: "general-purpose" },
  { from: /\bAskQuestion\b/g, to: "AskUserQuestion" },

  // poteto-agent
  { file: /^agents\/poteto-agent\.md$/, from: "is_background: true\n", to: "" },
  { file: /^agents\/poteto-agent\.md$/, from: "model: claude-opus-5-5-xhigh-fast", to: "model: opus\neffort: xhigh" },
  {
    file: /^agents\/poteto-agent\.md$/,
    from: "search `~/.cursor/plugins/` for a file whose path ends in `skills/poteto-mode/SKILL.md`. If more than one file matches, use the copy whose `.cursor-plugin/plugin.json` has the highest `version`.",
    to: "look for `skills/poteto-mode/SKILL.md` under `.claude/skills/pstack/`, then under `~/.claude/skills/pstack/`, and use the first that exists.",
  },

  // setup-pstack
  {
    file: /^skills\/setup-pstack\/SKILL\.md$/,
    from: "If Cursor also exposes a models API or CLI that lists the user's entitled models, prefer it for completeness.",
    to: "In Claude Code these are the `model` values the `Agent` tool lists (`fable`, `opus`, `sonnet`, `haiku`), each with an effort from its `effort` values. Write each as `<model> <effort>`, such as `opus xhigh`.",
  },
  {
    file: /^skills\/setup-pstack\/SKILL\.md$/,
    from: /Older defaults put another Gemini model[\s\S]*?Every other value is the user's choice and stays[^\n]*\n/,
    to: "A rule without the `# defaults: 3` line comes from an older setup. Keep its values, and tell the user that this run rewrites it with the current defaults for any role they accept.\n",
  },
  { file: /^skills\/setup-pstack\/SKILL\.md$/, from: "The effort token is the last token, or the one before a trailing `fast`.", to: "The effort token is the last token." },
  {
    file: /^skills\/setup-pstack\/SKILL\.md$/,
    from: /Opus 5\.5 always runs its `-fast` slug[^\n]*?`small` writes `gemini-4-neon-medium`\./,
    to: "The panel's `sonnet` seat takes its own target, `xhigh` moved by the budget, so `large` keeps `sonnet xhigh`, `medium` writes `sonnet high`, and `small` writes `sonnet medium`.",
  },
  { file: /^skills\/setup-pstack\/SKILL\.md$/, from: "It tries only values from a vendor other than the parent's, in list order, so order it by preference. Fable and the other Claude models are one vendor.", to: "It tries only values from a model family other than the parent's, in list order, so order it by preference." },
  { file: /^skills\/setup-pstack\/SKILL\.md$/, from: "with `alwaysApply: true`, the `# defaults: 3` line", to: "with no frontmatter (Claude Code loads every file in `~/.claude/rules/` into each new session), the `# defaults: 3` line" },
  { file: /^skills\/setup-pstack\/SKILL\.md$/, from: "---\ndescription: pstack per-role model choices (overrides skill defaults)\nalwaysApply: true\n---\n", to: "" },

  // poteto-help and automate-me
  {
    file: /^skills\/poteto-help\/SKILL\.md$/,
    from: /^pstack is built for Cursor, and it also installs in Claude Code[^\n]*\n\nOther tools can read the skills[^\n]*$/m,
    to: "This copy of pstack is rewritten for Claude Code and runs as one skill, so every command is `/pstack <name>`, such as `/pstack poteto-mode`. A step that needs a Cursor-only feature, such as Cursor Automations, is skipped with a one-line note.\n\nMost workflow skills, including `poteto-mode`, `how`, and `teach`, spawn subagents with the `Agent` tool, some with per-role models. claude.ai has no `Agent` tool, so there they run inline, as `docs/harness/claude-ai.md` in this skill describes.",
  },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "Cursor's docs list Custom Modes in the Agents Window and the CLI. Elsewhere, start each new task with `/poteto-mode`.", to: "Claude Code has no Custom Modes, so start each new task with `/pstack poteto-mode`." },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "[Cursor's skills docs](https://cursor.com/docs/skills)", to: "[Claude Code's skills docs](https://code.claude.com/docs/en/skills)" },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "ship in the `cursor-team-kit` plugin.", to: "come from the `cursor-team-kit` plugin and are bundled in this skill." },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "- `/loop` and `/create-skill` are Cursor built-ins.", to: "- `/loop` is a Claude Code built-in. `skill-creator` is an Anthropic skill that some sessions have." },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "can start Cursor's own skill for the same job instead", to: "can start another installed skill for the same job instead" },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "Cursor's Plan Mode works alongside it.", to: "Claude Code's plan mode works alongside it." },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "or run them as cloud agents, which each get their own machine.", to: 'or spawn them with `isolation: "worktree"`.' },
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "as cloud agents |", to: "in separate worktrees |" },
  { file: /^skills\/automate-me\/SKILL\.md$/, from: "Cursor's built-in `create-skill` (authoring)", to: "the `skill-creator` skill when the session has it (authoring)" },
  { file: /^skills\/automate-me\/SKILL\.md$/, from: "Use Cursor's built-in `create-skill` skill to author the skill.", to: "Use the `skill-creator` skill to author the skill when the session has it. Otherwise write the SKILL.md by hand." },

  // Paths
  { from: "~/.cursor/rules/pstack-models.mdc", to: "~/.claude/rules/pstack-models.md" },
  { from: "pstack-models.mdc", to: "pstack-models.md", optional: true },
  { from: /(~\/)?\.cursor\/skills\//g, to: "$1.claude/skills/" },

  // Model slugs last, so the sentences above still see the Cursor slugs they name.
  { from: /\bclaude-(opus|fable|sonnet|haiku)-\d+-\d+-(low|medium|high|xhigh|max)(?:-fast)?\b/g, to: "$1 $2" },
  { from: /\bgemini-4-neon-(low|medium|high|xhigh)\b/g, to: "sonnet $1" },
];

// What must not survive in the bundle's skills and agents.
export const LEFTOVERS = [
  /`Task`|\bTask (tool|subagent|call|spawn)\b/,
  /\bAskQuestion\b/,
  /generalPurpose/,
  /readonly: (true|false)|readonly judge|readonly strips/,
  /environment: "(cloud|local)"|cloud_base_branch|run_in_background/,
  /\.mdc\b|\.cursor\/|\.cursor-plugin/,
  /agent-transcripts/,
  /\btodo ?list\b/i,
  /\bclaude-(opus|fable|sonnet|haiku)-\d|\bgemini-\d|\bgrok-\d|\bgpt-\d/,
  /Cursor's built-in|Cursor's `\/loop`|Cursor cloud agent|(another|parent's|one|other) vendor/,
];

function pattern(from) {
  return typeof from === "string" ? new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g") : from;
}

// Applies every rule to `files` (path → text) in place. Returns the rules that matched nothing.
export function rewrite(files) {
  const missed = [];
  for (const rule of REWRITES) {
    const re = pattern(rule.from);
    let hits = 0;
    for (const [path, text] of files) {
      if (rule.file && !rule.file.test(path)) continue;
      re.lastIndex = 0;
      if (!re.test(text)) continue;
      re.lastIndex = 0;
      hits++;
      files.set(path, text.replace(re, rule.to));
    }
    if (hits === 0 && !rule.optional) missed.push(rule);
  }
  return missed;
}
