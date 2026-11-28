#!/usr/bin/env node

// Builds pstack as one self-contained Agent Skill: vjfrosty/pstack/.
// Drop that folder into ~/.claude/skills/ or .claude/skills/, or zip it (--zip) and upload it to claude.ai.
// The bundled skills keep their folder layout, so their relative links (../<name>/SKILL.md) still resolve.

import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { CURSOR_OK, LEFTOVERS, rewrite, slashRule } from "./pstack-claude-code-rewrites.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PSTACK = join(ROOT, "pstack");
const SKILLS = join(PSTACK, "skills");
const OUT = join(ROOT, "vjfrosty");
const BUNDLE = "pstack";
const ADAPTER = "docs/harness/claude-code.md";
const CLAUDE_AI = "docs/harness/claude-ai.md";
// The bundle's skills are rewritten for Claude Code, so it ships these notes in place of the name-mapping adapter.
const NOTES = "docs/harness/claude-code-skill.md";
// pstack skills call these cursor-team-kit skills by name, so the bundle carries them.
const KIT = join(ROOT, "cursor-team-kit");
const KIT_SKILLS = ["control-ui", "control-cli", "deslop"];
const COMMAND = "node scripts/generate-pstack-skill-bundle.mjs";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;
const ENTRY = ["poteto-mode", "poteto-help", "setup-pstack"];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

function frontmatter(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const field = (key) => block.match(new RegExp(`^${key}:(.*)$`, "m"))?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  // A folded or literal scalar (`description: >-`) continues on the indented lines below it.
  const folded = block.match(/^description:\s*[>|][+-]?\s*\n((?:[ \t]+.*\n?)+)/m)?.[1];
  const description = folded ? folded.split("\n").map((line) => line.trim()).filter(Boolean).join(" ") : (field("description") ?? "");
  return { name: field("name"), description };
}

const version = JSON.parse(readFileSync(join(PSTACK, "plugin.json"), "utf8")).version;
// Skills whose Cursor version cannot be rewritten line by line. Each folder here replaces the skill's whole folder.
// make-bot-ui: the original wakes Cursor Automations webhook routines; this one starts Claude Code runs.
const OVERRIDES = join(PSTACK, "docs/harness/claude-code-overrides");
const OVERRIDDEN = readdirSync(OVERRIDES);
const skills = readdirSync(SKILLS)
  .filter((name) => existsSync(join(SKILLS, name, "SKILL.md")))
  .map((dir) => ({ dir, ...frontmatter(readFileSync(join(OVERRIDDEN.includes(dir) ? OVERRIDES : SKILLS, dir, "SKILL.md"), "utf8")) }));

const problems = skills.filter(({ dir, name }) => dir !== name).map(({ dir, name }) => `skills/${dir}/SKILL.md has name ${JSON.stringify(name)}`);
for (const name of KIT_SKILLS) {
  if (skills.some((s) => s.dir === name)) problems.push(`cursor-team-kit skill ${name} collides with a pstack skill`);
  if (frontmatter(readFileSync(join(KIT, "skills", name, "SKILL.md"), "utf8")).name !== name) problems.push(`cursor-team-kit/skills/${name} has a different name`);
}
for (const name of ENTRY) if (!skills.some((s) => s.dir === name)) problems.push(`entry skill ${name} is missing`);
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

const kit = KIT_SKILLS.map((dir) => ({ dir, ...frontmatter(readFileSync(join(KIT, "skills", dir, "SKILL.md"), "utf8")) }));
const cell = (text) => text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const row = ({ dir, description }) => `| [\`${dir}\`](skills/${dir}/SKILL.md) | ${cell(description)} |`;
const principles = skills.filter(({ dir }) => dir.startsWith("principle-"));
const workflows = skills.filter(({ dir }) => !dir.startsWith("principle-") && !ENTRY.includes(dir));

const DESCRIPTION =
  "pstack: poteto's rigorous engineering workflow. Playbooks for bug fixes, features, refactors, perf work, " +
  "investigations, PRs and overnight runs, plus engineering principles, prose unslopping, TDD, review and " +
  "verification skills. Use when the user says pstack, poteto, /poteto-mode, or names a pstack skill " +
  "(unslop, tdd, interrogate, swarm, statechart, why, how, reflect, recall, ...), or asks for rigorous, " +
  "verified, minimal-code engineering work.";

const SKILL = `---
name: ${BUNDLE}
description: ${DESCRIPTION}
---

# pstack

pstack ${version}, packed as one skill. Each pstack skill lives at \`skills/<name>/SKILL.md\` next to this file. This file only routes. Never follow a pstack skill from memory: read its SKILL.md first.

## Before anything else

1. Read [pstack in Claude Code](${ADAPTER}). The bundled skills are already rewritten for Claude Code. That file covers subagents, models, and the Cursor-only steps a rewrite cannot remove.
   - No \`Agent\` tool in this session (claude.ai chat or project) → also read [pstack on claude.ai](${CLAUDE_AI}) and run its "Detect first" checks. It says how each subagent, shell, browser, and PR step runs there, and it wins over the Claude Code notes.
2. Pick the skill from the user's request:
   - The user names one (\`/pstack <name>\`, "use <name>", "unslop this") → that skill.
   - Rigorous engineering work of any kind (bug, feature, refactor, perf, investigation, PR, overnight run) → \`poteto-mode\`. It picks a playbook and pulls in the other skills itself.
   - "Which skill?" or "how do I use pstack?" → \`poteto-help\`.
   - First use, or the user wants to choose models → \`setup-pstack\`.
3. Read \`skills/<name>/SKILL.md\` with the Read tool and follow it. Resolve the links it contains relative to that file.

## Bundle notes

| pstack says | In this bundle |
| --- | --- |
| \`/deslop\`, \`control-ui\`, or \`control-cli\` "from the \`cursor-team-kit\` plugin" | Bundled here. Read \`<pstack>/skills/<name>/SKILL.md\`. You do not need that plugin. |
| \`control-ui\` needs a browser | Use the session's Playwright or Chromium. With none, use a browser MCP tool if the session has one, else the \`run\` skill, and say which driver produced the evidence. |
| \`subagent_type: "poteto-agent"\` or \`"comment-sicko"\` | See Subagents in the Claude Code notes: use the agent type if it is installed, else \`general-purpose\` with the agent file as its first read. |

## Entry points

| skill | use it for |
| --- | --- |
${ENTRY.map((dir) => row(skills.find((s) => s.dir === dir))).join("\n")}

## Workflow skills

| skill | use it for |
| --- | --- |
${workflows.map(row).join("\n")}

## Bundled from cursor-team-kit

pstack's playbooks call these by name. They come from the \`cursor-team-kit\` plugin (MIT, \`licenses/cursor-team-kit.txt\`).

| skill | use it for |
| --- | --- |
${kit.map(row).join("\n")}

## Principles

\`poteto-mode\` cites these. Read a principle's SKILL.md before you cite it.

| skill | use it for |
| --- | --- |
${principles.map(row).join("\n")}

## Also bundled

- \`agents/\`: the \`poteto-agent\` and \`comment-sicko\` subagent definitions.
- \`docs/harness/\`: the Claude Code adapter and the claude.ai fallbacks.
- \`docs/guide/\`: the pstack guide, a walkthrough of a first real task.
- \`README.md\`: the pstack readme. \`LICENSE\`: MIT.
`;

// Relative links to pstack files the bundle leaves out point at GitHub main instead.
function resolve(from, href) {
  const target = href.replace(/[#?].*/, "");
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) return undefined;
  const path = join(dirname(from), target).replace(/\/$/, "");
  return existsSync(join(PSTACK, path)) ? path : undefined;
}

const copies = [...walk(SKILLS).filter((path) => !OVERRIDDEN.some((name) => path.startsWith(join(SKILLS, name) + "/"))), ...walk(join(PSTACK, "agents")), ...walk(join(PSTACK, "docs/guide")), join(PSTACK, CLAUDE_AI), join(PSTACK, "README.md"), join(PSTACK, "LICENSE")];
const files = new Map(copies.map((path) => [relative(PSTACK, path), file(path)]));
files.set(ADAPTER, file(join(PSTACK, NOTES)));
for (const path of walk(OVERRIDES)) files.set(join("skills", relative(OVERRIDES, path)), file(path));

// Rewrite the Cursor wording in skills and agents, then fail on any rule that matched nothing or any name left over.
const REWRITABLE = /^((skills|agents)\/.*\.(md|sh)|README\.md|docs\/guide\/.*\.md)$/;
const texts = new Map([...files].filter(([path]) => REWRITABLE.test(path)).map(([path, { bytes }]) => [path, bytes.toString("utf8")]));
const missed = rewrite(texts, [slashRule([...skills.map((s) => s.dir), ...KIT_SKILLS])]);
for (const [path, text] of texts) files.get(path).bytes = Buffer.from(text);
for (const rule of missed) console.log(`FAIL rewrite matched nothing: ${String(rule.from).slice(0, 100)}`);
const leftovers = [];
for (const [path, text] of texts) {
  text.split("\n").forEach((line, i) => {
    const named = LEFTOVERS.some((re) => re.test(line)) || (/\bcursor\b/i.test(line) && !CURSOR_OK.test(line));
    if (path.endsWith(".md") && named) leftovers.push(`${path}:${i + 1}: ${line.slice(0, 140)}`);
  });
}
for (const line of leftovers) console.log(`FAIL Cursor name left: ${line}`);
if (missed.length > 0 || leftovers.length > 0) process.exit(1);
const has = (path) => files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
for (const [path, entry] of files) {
  if (!path.endsWith(".md")) continue;
  entry.bytes = Buffer.from(
    entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const target = resolve(path, href);
      if (!target || target.startsWith("..") || has(target)) return link;
      const kind = statSync(join(PSTACK, target)).isDirectory() ? "tree" : "blob";
      return `](${GITHUB}/${kind}/main/pstack/${target}${href.slice(href.search(/[#?]|$/))})`;
    }),
  );
}
for (const name of KIT_SKILLS) {
  for (const path of walk(join(KIT, "skills", name))) files.set(join("skills", relative(join(KIT, "skills"), path)), file(path));
}
files.set("licenses/cursor-team-kit.txt", file(join(KIT, "LICENSE")));
files.set("SKILL.md", { bytes: Buffer.from(SKILL), executable: false });

const README = `# pstack as one skill

Generated by \`${COMMAND}\` from \`pstack/\`. Do not edit by hand.

\`${BUNDLE}/\` is all of pstack packed as a single Agent Skill. Its \`SKILL.md\` routes to the ${skills.length} pstack skills and the ${KIT_SKILLS.length} \`cursor-team-kit\` skills they call (${KIT_SKILLS.join(", ")}). On claude.ai it also loads \`docs/harness/claude-ai.md\`, which says how each subagent, shell, browser, and PR step runs without a coding agent.

The skills are rewritten for Claude Code, not just copied: they name the \`Agent\` tool, \`AskUserQuestion\`, \`.claude/\` paths and Claude Code model values (\`opus xhigh\`), and \`setup-pstack\` writes \`~/.claude/rules/pstack-models.md\`. The README and the guide are rewritten too. \`make-bot-ui\` is replaced by a Claude Code version from \`pstack/docs/harness/claude-code-overrides/\`: its buttons start a local \`claude -p\` run or fire a cloud scheduled task, where the original wakes a Cursor Automations webhook routine. The rules live in \`scripts/pstack-claude-code-rewrites.mjs\`, and the generator fails when one stops matching or a Cursor name is left over.

- Claude Code: copy \`${BUNDLE}/\` to \`~/.claude/skills/${BUNDLE}/\` (or \`.claude/skills/${BUNDLE}/\` in a repo), then type \`/${BUNDLE} poteto-mode <task>\`. Optionally copy \`${BUNDLE}/agents/*.md\` to \`~/.claude/agents/\` so \`poteto-agent\` and \`comment-sicko\` become real agent types.
- claude.ai: run \`${COMMAND} --zip\` and upload \`vjfrosty/${BUNDLE}.zip\` under Settings → Capabilities → Skills.

To install pstack as a plugin instead, with one slash command per skill, see \`harness/pstack/\`.
`;

const rendered = new Map([["README.md", { bytes: Buffer.from(README), executable: false }]]);
for (const [path, entry] of files) rendered.set(`${BUNDLE}/${path}`, entry);

if (process.argv.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).filter((p) => !p.endsWith(".zip")).map((p) => [relative(OUT, p), file(p)]) : []);
  const drifted = [...new Set([...rendered.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [rendered.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`vjfrosty/${path}`);
  if (drifted.length > 0) {
    console.log(`vjfrosty is out of date. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  console.log("vjfrosty is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of rendered) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  console.log(`${skills.length + KIT_SKILLS.length} skills bundled into vjfrosty/${BUNDLE}/`);
  if (process.argv.includes("--zip")) {
    execFileSync("zip", ["-qr", `${BUNDLE}.zip`, BUNDLE], { cwd: OUT });
    console.log(`wrote vjfrosty/${BUNDLE}.zip`);
  }
}
