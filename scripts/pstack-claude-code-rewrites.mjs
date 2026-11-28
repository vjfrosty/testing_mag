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

  // poteto-mode cleanup: Claude Code's own disk use, not Cursor's app data.
  {
    file: /^skills\/poteto-mode\/playbooks\/worktree-cleanup\.md$/,
    from: "`~/Library/Application Support/Cursor` (`state.vscdb.backup`, and `snapshots/roots/<root>` where a `<root>` named for a folder you opened as a workspace balloons)",
    to: "old Claude Code session transcripts in `~/.claude/projects/` (largest folders first, and never the active workspace's)",
  },

  // README
  { file: /^README\.md$/, from: /^# pstack\n\n/, to: "# pstack\n\n> this copy of pstack is rewritten for claude code and packed as one skill. the text is poteto's, adapted where cursor and claude code differ.\n\n" },
  { file: /^README\.md$/, from: "this turns cursor into a real engineering team.", to: "this turns your coding agent into a real engineering team." },
  {
    file: /^README\.md$/,
    from: "**cursor gives you the best of all worlds.** every frontier model has its strengths and weaknesses. use any model with pstack. in fact, many of my skills use multi-model workflows to take advantage of each model's unique strengths.",
    to: "**use every model you have.** fable, opus, sonnet, and haiku each have strengths and weaknesses. many of my skills use multi-model workflows to take advantage of each model's unique strengths.",
  },
  {
    file: /^README\.md$/,
    from: /## install\n[\s\S]*?(?=## get started)/,
    to: "## install\n\ncopy the `pstack` folder to `~/.claude/skills/pstack/`, or to `.claude/skills/pstack/` inside one repository, then start a new claude code session. every command is `/pstack <name>`, such as `/pstack poteto-mode`.\n\noptionally copy `pstack/agents/*.md` to `~/.claude/agents/`, so `poteto-agent` and `comment-sicko` become real agent types.\n\non claude.ai, upload `pstack.zip` under settings → capabilities → skills. there pstack has no subagents, so it runs their steps inline, as [pstack on claude.ai](./docs/harness/claude-ai.md) describes.\n\nthe skills are rewritten for claude code, so they name the `Agent` tool, `.claude/` paths, and claude code models. a step that needs a cursor-only feature, such as bugbot setup or cursor automations, is skipped with a one-line note.\n\n",
  },
  { file: /^README\.md$/, from: "pick `/poteto-mode` from the `/` menu before you type your task, so cursor attaches the skill to the message.", to: "type `/pstack poteto-mode` and then your task, so claude code loads the skill with the message." },
  {
    file: /^README\.md$/,
    from: /^to keep \[`\/poteto-mode`\][^\n]*plain enter attaches it to one message only\.$/m,
    to: "claude code has no custom modes. once loaded, the skill stays in the conversation, so say \"new task\" to switch tasks, and start a fresh chat with `/pstack poteto-mode` when a long one drifts.",
  },
  { file: /^README\.md$/, from: "works extremely well with cursor's `/loop` command. you can make cursor work for many hours", to: "works extremely well with claude code's `/loop`. you can make claude code work for many hours" },
  {
    file: /^README\.md$/,
    from: /a few things `poteto-mode` references but doesn't bundle:[\s\S]*?install `cursor-team-kit` alongside pstack if you want the full set\.\n/,
    to: "`deslop`, `control-cli` (for clis and tuis), and `control-ui` (for browser, electron, web) come from the `cursor-team-kit` plugin. this skill bundles them, so you don't need that plugin.\n\n`/loop` is a claude code built-in, and `skill-creator` is an anthropic skill that some sessions have. inside `poteto-mode`, pr-status requests go to the [babysit playbook](./skills/poteto-mode/playbooks/babysit.md).\n",
  },
  { file: /^README\.md$/, from: "cursor already has a great plan mode", to: "claude code already has a great plan mode" },
  {
    file: /^README\.md$/,
    from: /## automations\n[\s\S]*?(?=## license)/,
    to: "## automations\n\nupstream pstack also ships a dormant automation pack, benny, that triages slack issue reports and fixes confirmed bugs. it runs on cursor automations, so it is not part of this skill. in claude code, a scheduled task that starts a fresh session per run can carry the same stages.\n\n",
  },
  { file: /^README\.md$/, from: "opens a todo list", to: "opens a task list" },

  // Guide
  { file: /^docs\/guide\/01-setup\.md$/, from: "you install the plugin", to: "you install the skill" },
  {
    file: /^docs\/guide\/01-setup\.md$/,
    from: /## Install the plugin\n[\s\S]*?covers the other differences\.\n/,
    to: "## Install the skill\n\nCopy the `pstack` folder to `~/.claude/skills/pstack/`, or to `.claude/skills/pstack/` inside one repository, then start a new Claude Code session. Every command in this guide is `/pstack <name>`, such as `/pstack setup-pstack`.\n\nOn claude.ai, upload `pstack.zip` under Settings → Capabilities → Skills. There pstack has no subagents, so it runs their steps inline, as [pstack on claude.ai](../harness/claude-ai.md) describes.\n",
  },
  {
    file: /^docs\/guide\/01-setup\.md$/,
    from: /To keep `\/poteto-mode` on for the whole chat[^\n]*/,
    to: "Claude Code has no Custom Modes. Once loaded, the skill stays in the conversation, so say \"new task\" to switch tasks, and start a fresh chat with `/pstack poteto-mode` when a long one drifts.",
  },
  { file: /^docs\/guide\/02-poteto-mode\.md$/, from: "and a Custom Mode keeps `/poteto-mode` in context on every turn.", to: "and the loaded skill stays in context across turns." },
  {
    file: /^docs\/guide\/02-poteto-mode\.md$/,
    from: /The cleanest isolation is a \[cloud subagent\][^\n]*/,
    to: "The cleanest isolation is a [cloud session](https://code.claude.com/docs/en/claude-code-on-the-web). Each one gets its own container and branch, so it can install dependencies and run your app without touching your machine. Locally, ask for subagents with `isolation: \"worktree\"`, so each gets its own git worktree.",
  },
  { file: /^docs\/guide\/04-design\.md$/, from: "from a different model vendor", to: "from a different model family" },
  { file: /^docs\/guide\/04-design\.md$/, from: "When no model from another vendor can run", to: "When no model from another family can run" },
  { file: /^docs\/guide\/05-build-and-clean\.md$/, from: "`/deslop` ships in the `cursor-team-kit` plugin, not in pstack. If you don't have it, ask for the same outcome in plain words:", to: "`/deslop` comes from the `cursor-team-kit` plugin and is bundled in this skill. You can also ask for the same outcome in plain words:" },
  { file: /^docs\/guide\/07-overnight\.md$/, from: "an isolated worktree or cloud agent", to: "an isolated worktree or cloud session" },
  { file: /^docs\/guide\/07-overnight\.md$/, from: "`/loop` is Cursor's built-in wake mechanism", to: "`/loop` is Claude Code's built-in wake mechanism" },
  { file: /^docs\/guide\/07-overnight\.md$/, from: "or restart Cursor.", to: "or restart Claude Code." },
  {
    file: /^docs\/guide\/07-overnight\.md$/,
    from: /A \[Cursor Project\]\(https:\/\/cursor\.com\/blog\/projects\) gives one coordinator agent a persistent thread\. The coordinator doesn't write code\. It directs subagents, which run in the cloud by default, so the work continues when your laptop is closed\./,
    to: "A Claude Code cloud session can act as one coordinator with a persistent thread. The coordinator doesn't write code. It directs subagents in their own worktrees, and the work continues when your laptop is closed.",
  },
  { file: /^docs\/guide\/07-overnight\.md$/, from: "Give each body of work its own Project,", to: "Give each body of work its own coordinator session," },
  { file: /^docs\/guide\/07-overnight\.md$/, from: "- Drag related chats into the Project, finished ones included. They become context for every agent in it.", to: "- Point the coordinator at related past sessions with `/pstack recall`, so their context reaches every agent it starts." },
  { file: /^docs\/guide\/07-overnight\.md$/, from: "One prompt can carry a whole Project,", to: "One prompt can carry a whole body of work," },
  {
    file: /^docs\/guide\/07-overnight\.md$/,
    from: /pstack ships this as a dormant \[automation pack\][^\n]*/,
    to: "Upstream pstack ships this as a dormant automation pack for Slack issue reports, but it runs on Cursor Automations, so it is not part of this skill. In Claude Code, a scheduled task that starts a fresh session per run can carry the same stages.",
  },
  { file: /^docs\/guide\/README\.md$/, from: "and Projects and automations that scale past one agent", to: "and coordinator sessions and scheduled runs that scale past one agent" },
  { file: /^docs\/guide\/09-make-it-yours\.md$/, from: "which routes through Cursor's built-in `create-skill`", to: "which routes through the `skill-creator` skill when the session has it" },
  { file: /^docs\/guide\/10-recipes-and-pitfalls\.md$/, from: "Run them as cloud agents, or say", to: 'Give each its own worktree (`isolation: "worktree"`), or say' },
  { from: /\ba todo list\b/g, to: "a task list" },

  // make-bot-ui is replaced by a Claude Code version, so the pointers to it describe that one.
  { file: /^skills\/poteto-help\/SKILL\.md$/, from: "| Build a page whose buttons wake a Grok Bot over a webhook |", to: "| Build a page whose buttons start a Claude Code run, on this computer or in the cloud |" },
  {
    file: /^README\.md$/,
    from: "you want a page or dashboard whose buttons wake a Grok Bot over a webhook, including the sender-key handoff and Tailscale.",
    to: "you want a page or dashboard whose buttons start a claude code run, on your computer or as a cloud scheduled task, including the token handoff and tailscale.",
  },
  { file: /^docs\/guide\/09-make-it-yours\.md$/, from: "One situational skill is for Grok Bot users.", to: "One situational skill puts buttons in front of your agent." },
  { file: /^docs\/guide\/09-make-it-yours\.md$/, from: "whose buttons wake a bot over a webhook routine", to: "whose buttons start a Claude Code run, on your computer or as a cloud scheduled task" },
  { file: /^docs\/guide\/09-make-it-yours\.md$/, from: "each swipe ask the bot to act", to: "each swipe ask Claude Code to act" },
  { file: /^docs\/guide\/09-make-it-yours\.md$/, from: "holds the webhook's sender key, so the key never reaches", to: "holds the cloud task's trigger token, so the token never reaches" },
  { from: /Cursor's built-in `create-skill` flow/g, to: "the `skill-creator` skill (when the session has it)" },

  { file: /^README\.md$/, from: "the default panel is fable 5.2 / opus 5.5 / gemini 4 neon.", to: "the default panel is fable / opus / sonnet." },
  { file: /^skills\/poteto-mode\/SKILL\.md$/, from: "A Gemini seat runs at", to: "A Sonnet panel seat runs at" },

  // Paths
  { from: "~/.cursor/rules/pstack-models.mdc", to: "~/.claude/rules/pstack-models.md" },
  { from: "pstack-models.mdc", to: "pstack-models.md", optional: true },
  { from: /(~\/)?\.cursor\/skills\//g, to: "$1.claude/skills/" },

  // Model slugs last, so the sentences above still see the Cursor slugs they name.
  { from: /\bclaude-(opus|fable|sonnet|haiku)-\d+-\d+-(low|medium|high|xhigh|max)(?:-fast)?\b/g, to: "$1 $2" },
  { from: /\bgemini-4-neon-(low|medium|high|xhigh)\b/g, to: "sonnet $1" },
];

// `/name` for a bundled skill becomes `/pstack name`, because one skill takes its sub-skill as an argument.
export function slashRule(names) {
  return { from: new RegExp(`(?<=^|[\\s\`(|"'>\\[])\\/(?:pstack:)?(${names.join("|")})(?![\\w/<-])`, "gm"), to: "/pstack $1" };
}

// A line of the README or guide may name Cursor only in these contexts.
export const CURSOR_OK = /cursor-team-kit|cursor\/plugins|Netflix, and Cursor|code at Cursor|Cursor Automations|cursor automations|cursor-only|than cursor|adapted where cursor/i;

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
  /\bclaude-(opus|fable|sonnet|haiku)-\d|\bgemini\b|\bgrok\b|\bgpt-\d/i,
  /Cursor's built-in|Cursor's `\/loop`|Cursor cloud agent|(another|parent's|one|other) vendor/,
];

function pattern(from) {
  return typeof from === "string" ? new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g") : from;
}

// Applies every rule to `files` (path → text) in place. Returns the rules that matched nothing.
export function rewrite(files, extra = []) {
  const missed = [];
  for (const rule of [...REWRITES, ...extra]) {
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
