#!/usr/bin/env node

// Builds pstack as one self-contained Agent Skill: harness/pstack-skill/pstack/.
// Drop that folder into ~/.claude/skills/ or .claude/skills/, or zip it (--zip) and upload it to claude.ai.
// The bundled skills keep their folder layout, so their relative links (../<name>/SKILL.md) still resolve.

import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PSTACK = join(ROOT, "pstack");
const SKILLS = join(PSTACK, "skills");
const OUT = join(ROOT, "harness", "pstack-skill");
const BUNDLE = "pstack";
const ADAPTER = "docs/harness/claude-code.md";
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
  return { name: field("name"), description: field("description") ?? "" };
}

const version = JSON.parse(readFileSync(join(PSTACK, "plugin.json"), "utf8")).version;
const skills = readdirSync(SKILLS)
  .filter((name) => existsSync(join(SKILLS, name, "SKILL.md")))
  .map((dir) => ({ dir, ...frontmatter(readFileSync(join(SKILLS, dir, "SKILL.md"), "utf8")) }));

const problems = skills.filter(({ dir, name }) => dir !== name).map(({ dir, name }) => `skills/${dir}/SKILL.md has name ${JSON.stringify(name)}`);
for (const name of ENTRY) if (!skills.some((s) => s.dir === name)) problems.push(`entry skill ${name} is missing`);
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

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

1. Read [the Claude Code adapter](${ADAPTER}). The bundled skills use Cursor tool and path names, and the adapter maps them. Where it disagrees with "Bundle overrides" below, the overrides win.
2. Pick the skill from the user's request:
   - The user names one (\`/pstack <name>\`, "use <name>", "unslop this") → that skill.
   - Rigorous engineering work of any kind (bug, feature, refactor, perf, investigation, PR, overnight run) → \`poteto-mode\`. It picks a playbook and pulls in the other skills itself.
   - "Which skill?" or "how do I use pstack?" → \`poteto-help\`.
   - First use, or the user wants to choose models → \`setup-pstack\`.
3. Read \`skills/<name>/SKILL.md\` with the Read tool and follow it. Resolve the links it contains relative to that file.

## Bundle overrides

This bundle is a single skill, not the pstack plugin, so these rows of the adapter change:

| Adapter says | In this bundle |
| --- | --- |
| Run another pstack skill: read \`<pstack>/skills/<name>/SKILL.md\` | \`<pstack>\` is the folder holding this file. Read the skill from there. Never call the Skill tool for a bundled skill. |
| Tell the user to type \`/pstack:<name>\` | Tell them to type \`/pstack <name>\`. |
| \`subagent_type: "pstack:poteto-agent"\` or \`"pstack:comment-sicko"\` | Those agent types do not exist here. Spawn \`general-purpose\`, and start the brief with \`Read <pstack>/agents/<agent>.md and follow it as your instructions.\` with the absolute path. Map the agent file's \`model:\` line with the adapter's Models table and pass it on the Agent call. |
| No Agent, Bash, or file tools (claude.ai chat) | Do the step yourself in this conversation, and say in one line which step you ran inline. |

## Entry points

| skill | use it for |
| --- | --- |
${ENTRY.map((dir) => row(skills.find((s) => s.dir === dir))).join("\n")}

## Workflow skills

| skill | use it for |
| --- | --- |
${workflows.map(row).join("\n")}

## Principles

\`poteto-mode\` cites these. Read a principle's SKILL.md before you cite it.

| skill | use it for |
| --- | --- |
${principles.map(row).join("\n")}

## Also bundled

- \`agents/\`: the \`poteto-agent\` and \`comment-sicko\` subagent definitions.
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

const copies = [...walk(SKILLS), ...walk(join(PSTACK, "agents")), ...walk(join(PSTACK, "docs/guide")), join(PSTACK, ADAPTER), join(PSTACK, "README.md"), join(PSTACK, "LICENSE")];
const files = new Map(copies.map((path) => [relative(PSTACK, path), file(path)]));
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
files.set("SKILL.md", { bytes: Buffer.from(SKILL), executable: false });

const README = `# pstack as one skill

Generated by \`${COMMAND}\` from \`pstack/\`. Do not edit by hand.

\`${BUNDLE}/\` is all of pstack packed as a single Agent Skill. Its \`SKILL.md\` routes to the ${skills.length} bundled skills.

- Claude Code: copy \`${BUNDLE}/\` to \`~/.claude/skills/${BUNDLE}/\` (or \`.claude/skills/${BUNDLE}/\` in a repo), then type \`/${BUNDLE} poteto-mode <task>\`.
- claude.ai: run \`${COMMAND} --zip\` and upload \`harness/pstack-skill/${BUNDLE}.zip\` under Settings → Capabilities → Skills.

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
  for (const path of drifted.slice(0, 20)) console.log(`harness/pstack-skill/${path}`);
  if (drifted.length > 0) {
    console.log(`harness/pstack-skill is out of date. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  console.log("harness/pstack-skill is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of rendered) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  console.log(`${skills.length} skills bundled into harness/pstack-skill/${BUNDLE}/`);
  if (process.argv.includes("--zip")) {
    execFileSync("zip", ["-qr", `${BUNDLE}.zip`, BUNDLE], { cwd: OUT });
    console.log(`wrote harness/pstack-skill/${BUNDLE}.zip`);
  }
}
