# Claude Code configuration and context hierarchy, and how to run a multi-branch personal "OS" from one root folder

Research date: 2026-11-25. All official-doc citations are to code.claude.com/docs/en/* pages fetched on that date. Claude Code ships weekly; many behaviours below are tagged with a minimum version (v2.1.2xx-v2.1.3xx) in the docs, which tells you how recently they changed. Re-check before relying on anything marked with a version.

Local observations (from the user's machine, not from docs) are marked **[local]**.

---

## 1. How does CLAUDE.md loading work (user, project, parents, nested subdirectories, CLAUDE.local.md, @imports, size), and what changes when a session starts at the OS root vs inside a branch?

### Takeaway
CLAUDE.md files are concatenated, never overridden: managed policy, then `~/.claude/CLAUDE.md`, then every CLAUDE.md/CLAUDE.local.md from the filesystem root down to the launch directory (all loaded at launch), while CLAUDE.md files in subdirectories *below* the launch directory load lazily, the first time Claude reads or edits a file in that subdirectory. So a session started at the OS root sees the root instructions immediately and a branch's instructions only once it touches that branch. A session started inside a branch sees both the branch's file and the root's file, because the root is an ancestor.

### Cited Findings
- Load order and locations, from broadest to most specific: Managed policy (Windows: `C:\Program Files\ClaudeCode\CLAUDE.md`), User (`~/.claude/CLAUDE.md`), Project (`./CLAUDE.md` or `./.claude/CLAUDE.md`), Local (`./CLAUDE.local.md`). "a project instruction appears in context after a user instruction." — [Memory docs](https://code.claude.com/docs/en/memory)
- "Claude Code loads `CLAUDE.md` and `CLAUDE.local.md` from your current working directory and every directory above it. Run Claude Code in `foo/bar/` and it loads instructions from `foo/bar/CLAUDE.md`, `foo/CLAUDE.md`..." — [Memory docs](https://code.claude.com/docs/en/memory)
- "All discovered files are concatenated into context rather than overriding each other. Across the directory tree, content is ordered from the filesystem root down to your working directory... instructions closer to where you launched Claude are read last. Within each directory, `CLAUDE.local.md` is appended after `CLAUDE.md`." — [Memory docs](https://code.claude.com/docs/en/memory)
- Subdirectories below the launch directory: "Instead of loading them at launch, Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory. Reading includes viewing the file with a Bash command that counts as a read, such as `cat` or `head` on a single file." — [Memory docs](https://code.claude.com/docs/en/memory)
- On-demand files (subdirectory CLAUDE.md, their imports, subdirectory rules, path-scoped rules) have a per-file cap: 40,000 characters on a 200K context window; 150,000 characters on 1M context for models after Opus/Sonnet 4.6. Past the cap Claude gets only the start plus a note to Read the rest. Applied to on-demand files since v2.1.309. — [Memory docs, troubleshooting](https://code.claude.com/docs/en/memory)
- Launch-time CLAUDE.md files load whole up to 4 MiB; a file over 4 MiB is skipped entirely. — [Memory docs](https://code.claude.com/docs/en/memory)
- Size guidance: "target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence." Imports "help you organize a long file but don't reduce its context cost." — [Memory docs](https://code.claude.com/docs/en/memory)
- Content guidance: keep CLAUDE.md to "facts Claude should hold in every session: build commands, conventions, project layout, 'always do X' rules. If an entry is a multi-step procedure or only matters for one part of the codebase, move it to a skill or a path-scoped rule." — [Memory docs](https://code.claude.com/docs/en/memory)
- `CLAUDE.local.md`: "For private per-project preferences that shouldn't be checked into version control, create a `CLAUDE.local.md` at the project root. It loads alongside `CLAUDE.md` and is treated the same way. Add `CLAUDE.local.md` to your `.gitignore`." It exists only in the worktree where you created it; to share across worktrees, import a file from home, e.g. `@~/.claude/my-project-instructions.md`. — [Memory docs](https://code.claude.com/docs/en/memory)
- `@imports`: "Both relative and absolute paths are allowed. Relative paths resolve relative to the file containing the import... Imported files can recursively import other files, with a maximum depth of four hops." Spaces in paths need a backslash before each space (`@Design\ Docs/api-conventions.md`); "A path wrapped in quotes isn't imported at all." Imports inside backticks/code blocks are not parsed. — [Memory docs](https://code.claude.com/docs/en/memory)
- External imports (resolving outside the working directory) in a project file trigger a one-time approval dialog per project; user-scope files (`~/.claude/CLAUDE.md`, `~/.claude/rules/`) load their imports without the dialog (except in Cowork sessions). — [Memory docs](https://code.claude.com/docs/en/memory)
- `.claude/rules/*.md`: discovered recursively; rules without `paths:` frontmatter load at launch "with the same priority as `.claude/CLAUDE.md`"; rules with `paths:` load only when Claude works with matching files. `paths` is the only frontmatter field read. User-level rules in `~/.claude/rules/` load before project rules. — [Memory docs](https://code.claude.com/docs/en/memory)
- Symlinked rules pointing outside the working directory are treated like external imports; symlinks to UNC network paths (`\\server\share`) don't load. — [Memory docs](https://code.claude.com/docs/en/memory)
- `claudeMdExcludes` (any settings layer, arrays merge) skips specific ancestor CLAUDE.md or rules files by absolute-path glob, e.g. `"**/monorepo/CLAUDE.md"`. Managed CLAUDE.md can't be excluded. — [Memory docs](https://code.claude.com/docs/en/memory)
- `--add-dir` directories do not load CLAUDE.md by default; set `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1` (e.g. in the `env` block of `~/.claude/settings.json`) to load their `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` and non-path-scoped `.claude/rules/*.md`. — [Memory docs](https://code.claude.com/docs/en/memory)
- Block-level HTML comments (`<!-- ... -->`) in CLAUDE.md are stripped before injection (free notes for humans). — [Memory docs](https://code.claude.com/docs/en/memory)
- After `/compact`, the project-root CLAUDE.md is re-read from disk and re-injected; nested CLAUDE.md files and path-scoped rules only come back on demand. — [Memory docs](https://code.claude.com/docs/en/memory)
- `/context all` lists loaded "Memory files"; `/doctor prompt-audit` (v2.1.283+) audits CLAUDE.md/rules/skills/agents for stale or conflicting instructions. — [Memory docs](https://code.claude.com/docs/en/memory)
- `/cd <path>` moves a running session to another primary directory: "Claude Code keeps the conversation, loads the new directory's `CLAUDE.md`", plus its settings, hooks, MCP servers, plugins, skills and subagents (full behaviour since v2.1.246). — [Permissions docs](https://code.claude.com/docs/en/permissions)
- AGENTS.md: Claude Code can read a repo's `AGENTS.md` in place of or alongside CLAUDE.md. — [Memory docs](https://code.claude.com/docs/en/memory)

### Inferences
- **Session at OS root** (e.g. `D:\Connor's_Drive\OS`): loads `~/.claude/CLAUDE.md`, any `D:\CLAUDE.md`, `D:\Connor's_Drive\CLAUDE.md` (if they exist), and `OS\CLAUDE.md`. `OS\lemma\CLAUDE.md`, `OS\school\CLAUDE.md` etc. stay unloaded until Claude reads a file under that branch. A root session that only reads `OS\_dashboard\STATUS.md` will never see branch rules. That is fine for a dashboard or router session, and risky for doing real branch work from the root.
- **Session inside a branch** (e.g. `OS\lemma`): loads user, then `OS\CLAUDE.md` (an ancestor), then `lemma\CLAUDE.md`, read last so it wins in practice. So the root CLAUDE.md works as a "kernel" every branch inherits. Keep it short and branch-neutral, because it costs tokens in every branch session.
- If the user instead uses `D:\Connor's_Drive` itself as the OS root, every existing project already under it inherits `D:\Connor's_Drive\CLAUDE.md` without moving anything.
- The apostrophe in `Connor's_Drive` is not called out in the import rules. Only spaces and quotes are. Relative imports (`@../_shared/style.md`) avoid typing the apostrophe at all and are the safer choice.

### Gaps
- Whether nested-subdirectory CLAUDE.md files load identically in the desktop app's Code tab is not stated explicitly on the desktop page excerpt I read. The settings page says the terminal, IDE extensions and desktop app "all read the same settings files", and the docs treat CLAUDE.md as core, so they probably do.
- Docs don't say whether an apostrophe in an absolute `@` import path needs escaping.

---

## 2. Agents (.claude/agents) and skills (.claude/skills): user vs project scope; does a root session see agents defined in a subfolder's .claude/? How do plugins fit?

### Takeaway
Agents and skills are discovered by walking up from the launch directory only as far as the git repository root, unlike CLAUDE.md, which walks to the filesystem root. A session inside the Lemma repo therefore does not see agents or skills in a parent OS folder's `.claude/`. Cross-branch agents belong in `~/.claude/agents/` or a personal plugin. Going the other way, a root session doesn't see a branch's agents at startup. Skills below the launch directory load lazily when Claude touches files there. For agents the docs are silent. `/add-dir <subdir>` (v2.1.257+) is the documented way to pull a branch's skills, commands and agents into a root session.

### Cited Findings
- Subagent priority (same `name`): 1 Managed settings, 2 `--agents` CLI flag, 3 `.claude/agents/` (project), 4 `~/.claude/agents/` (user), 5 plugin `agents/`. "When multiple subagents share the same name, Claude Code uses the one from the higher-priority location." — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- "Project subagents are discovered by walking up from the current working directory, so every `.claude/agents/` between there and the repository root is scanned. When more than one of these nested directories defines the same `name`, Claude Code uses the definition closest to the working directory." — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- `--add-dir`/`/add-dir` "also loads its `.claude/agents/` folder" (no live reload; restart after edits). — [Subagents docs](https://code.claude.com/docs/en/sub-agents); [Skills docs](https://code.claude.com/docs/en/skills)
- `.claude/agents/` is scanned recursively, and subfolders don't change identity: "identity comes only from the `name` frontmatter field". Plugin subfolders do namespace (`my-plugin:review:security`). — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- Agent frontmatter: required `name`, `description`; optional `tools`, `disallowedTools`, `model` (`sonnet`/`opus`/`haiku`/`fable`/full ID/`inherit`), `permissionMode`, `maxTurns`, `skills` (preloaded), `mcpServers`, `hooks`, `memory` (`user`/`project`/`local`), `background`, `effort`, `isolation: worktree`, `color`, `initialPrompt`, `omitClaudeMd`. Unknown fields are silently ignored. — [Subagents docs](https://code.claude.com/docs/en/sub-agents); [.claude directory docs](https://code.claude.com/docs/en/claude-directory)
- What a (non-fork) subagent starts with: its own prompt plus environment details (not the Claude Code system prompt), the delegation message, "every level of the CLAUDE.md hierarchy the main conversation loads", a git status snapshot, and preloaded skills. The main conversation's auto memory "isn't loaded". — [Subagents docs](https://code.claude.com/docs/en/sub-agents); [Memory docs](https://code.claude.com/docs/en/memory)
- Subagent persistent memory: `user` → `~/.claude/agent-memory/<agent>/`; `project` → `.claude/agent-memory/<agent>/` (committable; "recommended default"); `local` → `.claude/agent-memory-local/<agent>/`. First 200 lines / 25KB of its `MEMORY.md` load into its system prompt. — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- Nesting: "a subagent can spawn subagents of its own, up to three layers below the main conversation" (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`). — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- Make the main thread itself an agent: `claude --agent <name>`, or `{ "agent": "code-reviewer" }` in `.claude/settings.json` "to make a subagent the default for sessions in a project". — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- Skill locations: Enterprise; Personal `~/.claude/skills/<name>/SKILL.md`; Project `.claude/skills/`; Nested `<subdir>/.claude/skills/` ("Sessions started in or below `<subdir>`"); `--add-dir` directory; Plugin (`/plugin-name:skill-name`). Precedence: "Enterprise over personal, and personal over project"; plugin skills never clash because they're namespaced. — [Skills docs](https://code.claude.com/docs/en/skills)
- "Claude Code loads project skills from `.claude/skills/` in the directory where you start it and in every parent directory up to the repository root." Skills in a subdirectory below the start point "don't load at startup. They load the first time Claude reads or edits a file in that subdirectory and stay available for the rest of the session." Run `/add-dir <subdir>` to load them sooner (v2.1.257+). Clashing nested skill is addressable as `/apps/web:deploy`. — [Skills docs](https://code.claude.com/docs/en/skills)
- "To load the skills, commands, and subagents from a subdirectory of your primary working directory mid-session, run `/add-dir` with that subdirectory's path. Claude Code loads them for the rest of the session without adding a working directory." (v2.1.257+) — [Permissions docs](https://code.claude.com/docs/en/permissions)
- Skill frontmatter includes `description` (recommended), `when_to_use`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `context: fork`, `agent`, `paths`, `model`, `effort`. "Keep `SKILL.md` under 500 lines." Description+when_to_use truncated at 1,536 chars in the listing. Commands are merged into skills (`.claude/commands/x.md` still works). — [Skills docs](https://code.claude.com/docs/en/skills)
- Plugins: "Use a plugin when you want several skills, subagents, hooks, or MCP servers packaged as one unit." Manifest at `.claude-plugin/plugin.json`; components in `skills/`, `agents/`, `hooks/hooks.json`, `.mcp.json`. Install scopes: user (every project), project (committed `.claude/settings.json`), local. A marketplace is just a repo/directory with `.claude-plugin/marketplace.json`; `--plugin-dir` loads a plugin straight from a folder during development. Each enabled plugin's skill/agent names and descriptions sit in context on every turn. — [Plugins overview](https://code.claude.com/docs/en/plugins)
- Plugins installed locally aren't available in cloud sessions. — [Desktop docs](https://code.claude.com/docs/en/desktop); [Plugins overview](https://code.claude.com/docs/en/plugins)
- **[local]** The four Lemma agents (`technical-qa`, `website-qa`, `visual-reviewer`, `visual-critic`) live in `D:\Connor's_Drive\amc-problem-trainer\.claude\agents\` and appear as available agent types in a desktop-app Code-tab session started in that folder, which confirms that project agents load in the desktop app. There is currently no `~/.claude/CLAUDE.md`, `~/.claude/settings.json`, `~/.claude/agents/` or `~/.claude/skills/` on this machine.

### Inferences
- **Placement rule for the OS:**
  - Agents and skills used by only one branch go in that branch's `.claude/agents/` or `.claude/skills/`. Examples: Lemma's QA crew and the new `instagram-manager`; school's `essay-coach` and `study-helper`.
  - Agents and skills used by every branch (a dashboard/status reporter, a "start-of-day" router, commit-message conventions) go in `~/.claude/agents/` and `~/.claude/skills/`. Or put them in a personal plugin kept in `OS\_shared\os-plugin\` and loaded from a local marketplace at user scope. Either way they load in every branch session.
  - Don't rely on `OS\.claude\agents\` reaching branch sessions. The walk-up stops at the branch's git root (Lemma is its own repo). For non-git branches the bound is undocumented (see Gaps).
- A root "OS" session that needs to call `instagram-manager` should either `/cd` into `lemma` (which loads Lemma's agents, settings and CLAUDE.md) or run `/add-dir lemma` (loads its agents, skills and commands).
- For school, a `.claude/settings.json` with `"agent": "essay-coach"` would make every school session *be* the essay coach. This is an option, but a normal session that delegates to two subagents is more flexible.

### Gaps
- Docs don't state whether `.claude/agents/` in a subdirectory *below* the launch directory loads on demand (as skills do) or never. Treat it as "not loaded" unless you use `/add-dir` or `/cd`.
- Docs define the agent/skill walk-up boundary as "the repository root" and give no rule for a launch directory that isn't inside any git repo (e.g. a non-git OS root or a non-git school folder). Possibly it falls back to the launch directory only, as auto memory does ("Outside a git repo, the project root is used instead"), but this is unverified.

---

## 3. settings.json hierarchy (user, project, local, managed), permissions, hooks, additionalDirectories / --add-dir; does Claude Code treat a nested git repo differently?

### Takeaway
Settings precedence is Managed > `--settings` CLI > `.claude/settings.local.json` > `.claude/settings.json` > `~/.claude/settings.json`. Scalars take the highest value; list keys like `permissions.allow` merge across files. Shared project settings and hooks load only from the launch directory's `.claude/`, with no parent fallback. So an OS-root `.claude/settings.json` does not apply inside branches, and a branch's settings don't apply to a root session. `--add-dir` grants file access plus a few config types (skills, commands, agents, plugin enablement). `permissions.additionalDirectories` grants file access only. Git repo roots matter for `settings.local.json`, memory, worktrees and the agent/skill walk-up, so a nested repo acts as its own boundary.

### Cited Findings
- Scopes: User `~/.claude/settings.json` (Windows `%USERPROFILE%\.claude`), Shared project `.claude/settings.json`, Project local `.claude/settings.local.json`, Managed (`managed-settings.json`, MDM, server-managed, or an embedding host such as Claude Desktop). — [Settings docs](https://code.claude.com/docs/en/settings)
- Precedence highest first: "managed settings, command line, project local, shared project, user." "When you set the same list key, such as `permissions.allow`, in more than one file, Claude Code combines the lists instead of picking one." — [Settings docs](https://code.claude.com/docs/en/settings)
- The terminal, VS Code/JetBrains and the desktop app "all read the same settings files"; `/config` isn't available in the desktop app, so you edit the files directly. Settings are strict JSON (no comments or trailing commas). `/status` shows "Setting sources"; `claude doctor` lists rejected entries. — [Settings docs](https://code.claude.com/docs/en/settings)
- "Claude Code reads the shared `.claude/settings.json` from the session's primary working directory, so to use a file committed at the repository root, start Claude Code there." — [Settings docs](https://code.claude.com/docs/en/settings)
- "Hooks and other `.claude/settings.json` keys load from the current working directory's `.claude/` folder with no parent-directory fallback, alongside your user `~/.claude/settings.json` and managed settings." — [Permissions docs](https://code.claude.com/docs/en/permissions)
- `settings.local.json` normally lives at the git repo root even when you start in a subdirectory, but it "stays with `.claude/settings.json` instead: outside a git repository, when the repository root is your home directory, **on Windows**, or when the repository root... isn't owned by your user." — [Settings docs](https://code.claude.com/docs/en/settings)
- "Yes, and don't ask again" on a Bash prompt writes an `allow` rule to `.claude/settings.local.json`, and Claude Code adds `**/.claude/settings.local.json` to your global git excludes. Bash approvals are "Permanently per repository and command". — [Settings docs](https://code.claude.com/docs/en/settings); [Permissions docs](https://code.claude.com/docs/en/permissions)
- Committed `permissions.allow`, `permissions.additionalDirectories`, `extraKnownMarketplaces` and most `env` wait until you trust the folder; `deny`/`ask` apply immediately. `permissions.defaultMode` values `auto` and `bypassPermissions` don't take effect from project/local files. — [Settings docs](https://code.claude.com/docs/en/settings)
- Working directories: launch dir is primary; extend with `--add-dir`, `/add-dir`, or `additionalDirectories` in settings. Files there are readable without prompts; edits follow permission mode. UNC paths can't be added (map a drive letter on Windows). — [Permissions docs](https://code.claude.com/docs/en/permissions)
- "Additional directories grant file access, not configuration." From `--add-dir`, Claude Code loads skills (live reload), commands, subagents (no live reload), only `enabledPlugins`/`extraKnownMarketplaces` from settings, and CLAUDE.md/rules only with `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1`. "Directories listed in `permissions.additionalDirectories` in a settings file grant file access only." — [Permissions docs](https://code.claude.com/docs/en/permissions)
- `--add-dir` must be passed again on `--continue`/`--resume`; it isn't restored. — [Sessions docs](https://code.claude.com/docs/en/sessions)
- `permissions.blockReadsOutsideWorkingDirectories` / `blockWritesOutsideWorkingDirectories` can fence Claude's file tools to the working directories (writes block doesn't cover shell commands). — [Permissions docs](https://code.claude.com/docs/en/permissions)
- `/cd` applies the new directory's project settings, hooks, `.mcp.json`, plugins, skills, subagents and `env`, and keeps `--add-dir` dirs. Hooks still get `${CLAUDE_PROJECT_DIR}` set to where the session started. — [Permissions docs](https://code.claude.com/docs/en/permissions)
- Desktop: "A mode you pick in a local session is remembered per folder and outranks a `defaultMode` in the project's `.claude/` settings." Desktop doesn't read PowerShell profiles, so set `PATH` in Windows environment variables. — [Desktop docs](https://code.claude.com/docs/en/desktop)
- Cloud sessions read the committed `.claude/settings.json` (single repo) but not user or local settings. Claude Projects cloud threads apply no repo permission rules, hooks or env. — [Settings docs](https://code.claude.com/docs/en/settings); [Projects docs](https://code.claude.com/docs/en/claude-projects)
- MCP: project servers in `.mcp.json` (committed); personal servers in `~/.claude.json`, which also holds per-project trust decisions. — [.claude directory docs](https://code.claude.com/docs/en/claude-directory)

### Inferences
- **Nested git repos:** the docs never name "nested repo" as a case. But everything keyed to "the git repository" resolves to the nearest enclosing repo: auto memory, the agent/skill walk-up bound, worktrees, the session picker's worktree grouping. So `OS\lemma` (its own `.git`) is a self-contained project even if `OS\` is also a git repo. If `OS\` *is* a git repo, add the branch folders to its `.gitignore` (or use submodules). Otherwise the outer repo tracks Lemma's files and its `git status` is noisy. The simplest choice is to leave the OS root un-versioned, or version only `CLAUDE.md`, `_dashboard/` and `_shared/`.
- **Hooks that must run in every branch** (e.g. a `SessionEnd` hook that appends a line to the dashboard log) belong in `~/.claude/settings.json`, because there is no parent fallback for project hooks.
- On Windows, `settings.local.json` sits beside `.claude/settings.json` in the launch directory, not at the repo root. Starting Lemma sessions from a subfolder would therefore scatter approvals. Always start branch sessions at the branch root.

### Gaps
- No doc statement on how a git submodule (as opposed to an independent nested repo) is treated.

---

## 4. Auto memory: per-project folder, how project identity follows the folder path, and what moving a folder does

### Takeaway
Transcripts live at `~/.claude/projects/<encoded-launch-path>/`, and auto memory at `~/.claude/projects/<encoded-repo-path>/memory/`, where the path is the absolute path with every non-alphanumeric character replaced by `-`. Identity is the path string. Moving or renaming a project folder therefore gives it a new, empty project directory: old sessions drop out of the default `/resume` list and the old auto memory stops loading until you copy it across.

### Cited Findings
- "Each project gets its own memory directory at `~/.claude/projects/<project>/memory/`. The `<project>` path is derived from the git repository, so all worktrees and subdirectories within the same repo share one auto memory directory. Outside a git repo, the project root is used instead." — [Memory docs](https://code.claude.com/docs/en/memory)
- Transcripts: "`~/.claude/projects/<project>/<session-id>.jsonl`, where `<project>` is your working directory path with non-alphanumeric characters replaced by `-`." Names over 200 chars are truncated plus a hash. — [Sessions docs](https://code.claude.com/docs/en/sessions)
- `MEMORY.md` is an index; "the first 200 lines or 25KB of `MEMORY.md`, whichever comes first, load at session start." Topic files are read on demand. Memory types: `user`, `feedback`, `project`, `reference`. Memory is "machine-local... not shared across machines or cloud environments". Memory files are exempt from the 30-day transcript cleanup (`cleanupPeriodDays`). — [Memory docs](https://code.claude.com/docs/en/memory); [.claude directory docs](https://code.claude.com/docs/en/claude-directory)
- `autoMemoryDirectory` (any settings scope, absolute or `~/` path) relocates memory; `autoMemoryEnabled: false` per project; `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`. `CLAUDE_CODE_PROJECT_DIR_NAME` (only with `CLAUDE_CONFIG_DIR`, v2.1.234+) pins the project directory name. — [Memory docs](https://code.claude.com/docs/en/memory); [Sessions docs](https://code.claude.com/docs/en/sessions)
- Session picker shows the current worktree by default; `Ctrl+W` widens to all worktrees, `Ctrl+A` to every project. Selecting a session from an unrelated project copies a `cd`+resume command; if the old directory no longer exists, it resumes in the current directory. `claude --resume <session-id>` works from any directory. `/cd` "relocates [the session] to the new directory's project storage". — [Sessions docs](https://code.claude.com/docs/en/sessions)
- `claude purge <path>` deletes a project's transcripts, auto memory, history lines and its `~/.claude.json` entry (trust, MCP). — [.claude directory docs](https://code.claude.com/docs/en/claude-directory)
- Claude Projects (cloud) keep a separate "project memory" in claude.ai, distinct from local auto memory. — [Projects docs](https://code.claude.com/docs/en/claude-projects)
- **[local]** Encoding confirmed on this machine: `D:\Connor's_Drive\amc-problem-trainer` → `C:\Users\cslha\.claude\projects\D--Connor-s-Drive-amc-problem-trainer\` (colon, backslash, apostrophe and underscore all become `-`). That folder holds `memory\MEMORY.md` (one entry: "Lemma deploy"). Other existing keys include `D--Connor-s-Drive-Connect4-AI`, `D--Connor-s-Drive-Flappy-Bird`, and `D--Connor-s-Drive-Reinforced-Learning-Treasure-Finder`. The last one shows a session that was launched in a subfolder of `Reinforced_Learning`.

### Inferences
- **Moving Lemma** from `D:\Connor's_Drive\amc-problem-trainer` to e.g. `D:\Connor's_Drive\OS\lemma` would:
  - start a new memory key `D--Connor-s-Drive-OS-lemma`, so copy `...\D--Connor-s-Drive-amc-problem-trainer\memory\` into it;
  - hide old transcripts from the default picker (reachable with `Ctrl+A` or `--resume <id>`);
  - require re-trusting the folder (trust lives per path in `~/.claude.json`);
  - lose desktop worktrees under the old `.claude\worktrees\`, and orphan any desktop scheduled task or Remote Control folder pointing at the old path.

  The memory file also says "deploy needs CLOUDFLARE_ACCOUNT_ID", and moving doesn't affect that. Worth avoiding the move entirely (see section 7, Option A).
- Because the separators all collapse to `-`, `D:\Connor's_Drive\OS\school` and a hypothetical `D:\Connor-s-Drive\OS-school` would collide. That is unlikely here, but it's a reason to keep branch names simple.

### Gaps
- No official doc on a "move project" or "migrate memory" command; copying the folder is an inference from the storage layout.

---

## 5. Running work across branches: subagents, parallel sessions, worktrees, scheduled/cloud tasks, headless `claude -p`, Remote Control and phone access

### Takeaway
Within one session, use subagents (up to 3 levels deep). For parallel independent work, run separate sessions per branch (desktop sidebar, split view), optionally each in a git worktree. For recurring status collection on local files, use Desktop local scheduled tasks (they need the app open and the PC awake). For phone access, turn on Remote Control in the desktop app's settings: every local session then shows up in the Claude mobile app and at claude.ai/code. The new Claude Projects (beta) adds a built-in phone-visible "Overview" board, but its threads are cloud clones of GitHub repos, which suits Lemma and less so local school folders.

### Cited Findings
- Subagents run in their own context window within one session; agent teams are "a coordinated team of sessions Claude spawns and supervises"; subagents can spawn sub-subagents up to 3 levels. — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- Desktop: each session has "its own chat history and project folder... The sidebar lists your sessions and lets you run several in parallel." Alt+click opens split view on Windows; Ctrl+click opens a separate window; "Group and sort" in the session list. Add more folders mid-session with **+ → Add folder**. — [Desktop docs](https://code.claude.com/docs/en/desktop)
- Desktop worktrees: toggle **Worktree** before starting a session in a git project; default location `<project-root>/.claude/worktrees/`; `.worktreeinclude` copies gitignored files such as `.env`; worktrees are removed ~30 days after archive. "Session isolation requires Git." — [Desktop docs](https://code.claude.com/docs/en/desktop); [.claude directory docs](https://code.claude.com/docs/en/claude-directory)
- Subagent `isolation: worktree` runs it "in a temporary git worktree... By default, the copy branches from your default branch rather than the parent session's HEAD." — [Subagents docs](https://code.claude.com/docs/en/sub-agents)
- Three schedulers: **Cloud** (runs with machine off; fresh clone, no local files; min interval 1h; can trigger on API/GitHub events), **Desktop** local tasks (machine on, app open, local files, min 1h in forms / 1 min via Claude), **`/loop`** (session must be open; tasks expire after 30 days). — [Scheduled tasks docs](https://code.claude.com/docs/en/scheduled-tasks)
- Desktop local tasks: pick a **Local folder**, schedule (Hourly/Daily/Weekdays/Weekly/Manual/Custom cron), and a per-task permission mode and model. A **Worktree** option is available for git folders. The prompt is stored at `~/.claude/scheduled-tasks/<task-name>/SKILL.md`. "Tasks only run while the desktop app is running and your computer is awake"; on wake Desktop runs one catch-up for the latest missed time within 7 days. "Keep computer awake" setting exists. Allow rules from `~/.claude/settings.json` apply. — [Desktop scheduled tasks docs](https://code.claude.com/docs/en/desktop-scheduled-tasks)
- Headless: `claude -p` with `--output-format json`/`stream-json` captures result, session ID and cost; `claude -p --resume <id> "summarize..."` queries an existing session; `-p` sessions are excluded from the picker. Broken settings files are skipped silently in `-p` runs (warnings on stderr). — [Sessions docs](https://code.claude.com/docs/en/sessions); [Settings docs](https://code.claude.com/docs/en/settings)
- Remote Control "connects claude.ai/code or the Claude app for iOS and Android to a Claude Code session running on your machine"; execution and files stay local; works on Pro/Max/Ultra/Team/Enterprise (not API keys). The transcript is stored on Anthropic servers while connected. — [Remote Control docs](https://code.claude.com/docs/en/remote-control)
- Desktop Remote Control: per-session switch or `/remote-control`; or "new sessions connect automatically while **Connect new sessions to Remote Control** is on" in Settings; `disableRemoteControl: true` turns it off. — [Desktop docs](https://code.claude.com/docs/en/desktop)
- CLI server mode: `claude remote-control` with `--spawn same-dir|worktree|session`, `--capacity` (default 32), press space for a QR code; outbound HTTPS only, no inbound ports. "If you close the terminal, quit the Desktop app... the session goes offline". Server mode gives up after ~10 min without network. — [Remote Control docs](https://code.claude.com/docs/en/remote-control)
- Trusted Devices (optional) requires an enrolled device and a sign-in at most 18h old, refreshed with Windows Hello, Face ID or a passkey. — [Remote Control docs](https://code.claude.com/docs/en/remote-control)
- Dispatch (Cowork) can spawn Code sessions and push notifications to the phone, but "Dispatch isn't available to new users." — [Desktop docs](https://code.claude.com/docs/en/desktop)
- **Claude Projects** (public beta, Pro/Max/Ultra, rolling out): "one ongoing conversation where Claude coordinates a stream of related work"; each task becomes a thread, usually a cloud session; available at claude.ai/code, the desktop Code tab and the mobile app (not the CLI). The **Overview** pane groups threads into Ready for review / Waiting on you / Working / Landing / Idle / Resolved. Ask "Give me a status update on every thread". Project instructions up to 16,000 chars plus separate project memory. Cloud threads load each repo's root CLAUDE.md, rules, skills, agents and commands, but not `.mcp.json`, hooks, permission rules or env. A thread can run "on your own computer" via Remote Control: in the desktop app, enable **Use this computer from your phone and claude.ai** and add the folder to the list. Needs v2.1.280+, and runs only while that computer is awake. — [Projects docs](https://code.claude.com/docs/en/claude-projects)

### Inferences
- **Phone access, simplest path:** Desktop Settings → turn on "Connect new sessions to Remote Control" (or "Use this computer from your phone and claude.ai" and list the branch folders). Install the Claude mobile app. Keep the PC awake ("Keep computer awake"). Any branch session is then reachable and steerable from the phone, and new sessions can be started in listed folders.
- **Dashboard, three tiers:**
  1. Built-in: a Claude Project per branch (or one "OS" project) gives an Overview board on the phone. Best for Lemma, which is on GitHub. Cloud threads won't see local-only folders unless run via Remote Control.
  2. Local and robust: a Desktop local scheduled task (daily, folder = OS root, mode Accept edits) runs a `status-reporter` agent/skill. The skill reads each branch's `git log -1`, open TODO files and deploy state, then writes `OS\_dashboard\STATUS.md`. View it from the phone by opening that session via Remote Control, or publish the file somewhere viewable.
  3. Community "mission control" pattern: a CLAUDE.md with a session-start protocol that renders the dashboard in-chat (see section 6).
- Use worktrees for Lemma only when two sessions edit Lemma at once. School and the small projects rarely need them.

### Gaps
- I did not fetch the dedicated worktrees, headless and agent-teams pages, so flag-level detail (`claude --worktree`, `--bare`, agent-team enablement) is summarized from cross-references only.
- Whether a desktop local scheduled task can read multiple branch folders under the OS root without extra `additionalDirectories` is implied (the root is the working directory, branches are subfolders) but not stated.

---

## 6. Documented and community examples of a Claude Code "personal OS" / "life OS" across many projects

### Takeaway
Community setups converge on three layers: a short global `~/.claude/CLAUDE.md` for identity and workflow, a per-project CLAUDE.md for tribal knowledge and "don't do X" rules, and shared specialist agents in `~/.claude/agents/`. Several add a root "kernel" folder whose CLAUDE.md routes tasks and renders a status dashboard from per-project notes. Hooks enforce what instructions alone can't. Most of these are blog posts and personal repos, so they are anecdotal.

### Cited Findings
- "The 3-Layer Claude Code Configuration That Runs 10 Projects" (Mar 1, 2026):
  - Layer 1, `~/.claude/CLAUDE.md`: identity, request triage (plan multi-file changes, just-do single-file fixes) and an agent delegation table.
  - Layer 2, `<project>/CLAUDE.md`: architecture, key learnings and "What NOT to Do" lists drawn from real failures.
  - Layer 3, `~/.claude/agents/*.md`: implementer (Sonnet), researcher and test-runner agents.
  - The author moved a typecheck from instructions to a PostToolUse hook "so it can't be bypassed" and advises starting small.
  
  — [Doneyli De Jesus, Signal Over Noise](https://doneyli.substack.com/p/the-3-layer-claude-code-configuration)
- "Mission Control dashboard... to manage 20 projects" (Mar 2, 2026):
  - A `mission-control` folder whose only required file is `CLAUDE.md`; it "doesn't need to be a git repo".
  - One Obsidian note per project with YAML frontmatter (name, path, updated, status, category).
  - A "Session Start Protocol" in CLAUDE.md scans the notes and prints an ASCII dashboard; an `/update` command at the end of each project session refreshes that project's note.
  - Per-category check frequency (blogs daily, games weekly). The dashboard is read-only and advisory.
  
  — [DavidAI311, DEV Community](https://dev.to/minatoplanb/i-built-a-mission-control-dashboard-with-claude-code-to-manage-20-projects-1p93)
- ECC "agentic-os" skill: a root CLAUDE.md as "kernel" that routes to specialist agents in an `agents/` directory. — [affaan-m/ECC agentic-os SKILL.md](https://raw.githubusercontent.com/affaan-m/ECC/main/skills/agentic-os/SKILL.md) (search snippet; not opened in full)
- nateherkai/ais-os: one canonical root CLAUDE.md, with scoped CLAUDE.md files allowed in sub-folders. — [ais-os](https://docsearch.algolia.com/mcp/docs/repo/nateherkai/ais-os) (search snippet)
- A "Personal_OS" folder whose root CLAUDE.md loads each session, and whose project subfolders carry their own CLAUDE.md. — [The Brand USA](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/) (search snippet)
- czottmann/claude-code-stuff builds a global AGENTS.md from rule files and symlinks agents into `~/.claude/agents/`. — [GitHub](https://github.com/czottmann/claude-code-stuff) (search snippet)
- seandavi/lifeos-template: a markdown vault (journal, decisions, projects, people) with daily/weekly/quarterly review skills. — [README](https://raw.githubusercontent.com/seandavi/lifeos-template/main/README.md) (search snippet)
- Other multi-project write-ups:
  - [tobySolutions personal OS](https://dev.to/tobysolutions/i-built-a-personal-operating-system-on-claude-code-and-open-sourced-it-2bg3)
  - [7 projects memory system](https://dev.to/awrshift/i-run-7-projects-in-claude-code-simultaneously-heres-the-memory-system-that-makes-it-possible-ocg)
  - [dotclaude profiles](https://blackwell-systems.github.io/blog/posts/managing-claude-code-contexts)
  
  These are search snippets only.

### Inferences
- The community pattern matches the official mechanics: an ancestor CLAUDE.md is inherited by everything below it, and user-scope agents work everywhere. The "kernel routes to agents" idea works best when the routed agents live at user scope (or the kernel session `/cd`s into the branch). Root-folder agents aren't visible from inside a git-repo branch.
- The mission-control "notes per project + session-end update" approach maps directly onto a skill (`/os-update`) at user scope plus a desktop scheduled task.

### Gaps
- Most community items were seen only as search snippets. The two posts fetched in full are dated March 2026, so they predate features like `/cd` config switching, Claude Projects and `/add-dir` for subdirectories.
- Anthropic's own best-practices post was not fetched this round.

---

## 7. Recommended layout for this user's OS (branches: Lemma, school, ~20 coding projects; dashboard; phone)

### Takeaway
Either make `D:\Connor's_Drive` itself the OS root (Option A: nothing moves, so existing memory and transcripts stay valid), or create `D:\Connor's_Drive\OS\` with branch folders and migrate memory (Option B). In both cases:
- put cross-branch rules, agents, skills and hooks at user scope (`~/.claude/`);
- keep a thin root CLAUDE.md as the kernel;
- give each branch its own CLAUDE.md and `.claude/agents/`;
- start branch work in the branch folder (or `/cd` there);
- use a scheduled status task and Remote Control for the dashboard and phone.

### Cited Findings
- Ancestor CLAUDE.md files load into every descendant session; branch-level files load last. — [Memory docs](https://code.claude.com/docs/en/memory)
- Project settings and hooks come only from the launch directory's `.claude/`. — [Permissions docs](https://code.claude.com/docs/en/permissions)
- Agents and skills walk up only to the repo root; user-scope `~/.claude/agents|skills` load everywhere. — [Subagents docs](https://code.claude.com/docs/en/sub-agents); [Skills docs](https://code.claude.com/docs/en/skills)
- Memory and transcripts are keyed by path. — [Memory docs](https://code.claude.com/docs/en/memory); [Sessions docs](https://code.claude.com/docs/en/sessions)

### Inferences

**Option A (recommended): adopt the existing drive folder as the root, no moves.** Optionally group with sibling folders later, accepting the memory migration then.
```
C:\Users\cslha\.claude\                 (user scope: applies in every branch)
├── CLAUDE.md                           # identity, tone, commit style, "drafts not posts" rule
├── settings.json                       # global allow/deny, SessionEnd status hook, env
├── rules\windows-paths.md              # quoting rules for Connor's_Drive
├── agents\
│   └── status-reporter.md              # cross-branch dashboard agent
└── skills\
    └── os-update\SKILL.md              # /os-update: refresh this branch's status note

D:\Connor's_Drive\                      (OS root; not a git repo)
├── CLAUDE.md                           # kernel: branch map + routing, <60 lines
├── .claude\settings.json               # root-session-only permissions (read-only on branches)
├── _os\
│   ├── STATUS.md                       # generated dashboard
│   └── notes\<branch>.md               # one status note per branch/project
├── amc-problem-trainer\                # Lemma (git repo, unchanged path)
│   ├── CLAUDE.md
│   └── .claude\
│       ├── settings.json
│       └── agents\ technical-qa.md website-qa.md visual-reviewer.md visual-critic.md
│                   instagram-manager.md   (new)
├── School\                             # new; e.g. moves ML_Class_26-27 here only if no memory to lose
│   ├── CLAUDE.md
│   └── .claude\agents\ essay-coach.md study-helper.md
├── Connect4_AI\ Flappy_Bird\ USACO\ ... (≈20 projects, each optional CLAUDE.md)
```
Caveat: everything under `D:\Connor's_Drive` will inherit the root CLAUDE.md, including scratch folders, so keep it short and branch-neutral.

**Option B: a dedicated `OS` folder** (tidier, but each moved repo needs its memory folder copied from `~/.claude/projects/D--Connor-s-Drive-<old>/memory/` to `.../D--Connor-s-Drive-OS-<branch>-.../memory/`, plus re-trust):
```
D:\Connor's_Drive\OS\
├── CLAUDE.md
├── _dashboard\STATUS.md
├── lemma\            (git repo)
├── school\           (git repo optional; essays benefit from history)
└── code\
    ├── CLAUDE.md     # shared rules for small projects (loads for all of them as an ancestor)
    └── <20 projects>
```
The `code\CLAUDE.md` middle layer is a real advantage of Option B: shared coding conventions reach the 20 small projects without going into the root or user scope.

**Example root kernel `D:\Connor's_Drive\CLAUDE.md`:**
```markdown
# Connor's OS (root)
This folder holds separate branches. Each branch has its own CLAUDE.md and agents.

## Branches
- Lemma: `amc-problem-trainer/` - live web app at lemma.math-prep.workers.dev. Agents: technical-qa, website-qa, visual-reviewer, visual-critic, instagram-manager.
- School: `School/` - essays and studying. Agents: essay-coach, study-helper.
- Code: every other top-level folder is a personal coding project.

## Rules for root sessions
- From the root, read branches but don't edit them. To work in a branch, run `/cd <branch>` first so its settings and agents load.
- Status lives in `_os/STATUS.md`; per-branch notes in `_os/notes/`. Update with /os-update.
- Paths contain an apostrophe (Connor's_Drive): always double-quote paths in shell commands.
```

**Example branch `School/CLAUDE.md`:**
```markdown
# School
- Coursework lives in `courses/<course>/`; drafts in `essays/<assignment>/draft-N.md`.
- Never write graded work for me. Coach: question, outline feedback, line edits I accept.
- Due dates: `deadlines.md` (keep sorted). Mention anything due within 3 days at session start.
```

**Example `School/.claude/agents/essay-coach.md`:**
```markdown
---
name: essay-coach
description: Coaches essay drafts - thesis, structure, evidence, clarity. Use when the user shares or asks about an essay draft. Gives feedback; does not write the essay.
tools: Read, Grep, Glob, Write
model: opus
memory: project
---
You are an essay coach. Read the draft and the assignment prompt. Return: (1) the thesis in one sentence as you understand it, (2) the three highest-impact problems with quoted lines, (3) questions that push the argument. Save recurring feedback patterns to your memory so later drafts are checked against them. Write feedback to `essays/<assignment>/feedback-N.md`; never edit the draft itself.
```

**Example `amc-problem-trainer/.claude/agents/instagram-manager.md`:**
```markdown
---
name: instagram-manager
description: Plans and drafts Lemma's Instagram posts (problem-of-the-day cards, captions, hashtags, schedule). Use for social content about Lemma. Drafts only; never publishes.
tools: Read, Grep, Glob, Write, Bash
model: sonnet
memory: project
---
You manage Lemma's Instagram presence. Source material: the problem bank and the problem-of-the-day feature in this repo.
Produce drafts in `marketing/instagram/YYYY-MM-DD-<slug>/` (caption.md, alt-text, image spec or rendered PNG). Keep a content calendar in `marketing/instagram/calendar.md`.
Never post, log in, or send anything; the user publishes. Record what performed well (when told) in memory.
```

**Example cross-branch `~/.claude/agents/status-reporter.md`:**
```markdown
---
name: status-reporter
description: Builds the OS dashboard. Reads each branch's status note, latest git commit and open TODOs, and writes STATUS.md. Read-only on branch code.
tools: Read, Grep, Glob, Bash, Write
model: haiku
---
For each folder listed in the root CLAUDE.md: run `git -C "<path>" log -1 --format="%cr %s"` if it is a repo, read `_os/notes/<branch>.md`, and note deadlines within 7 days. Write `_os/STATUS.md` as a table: branch | last activity | next action | blocked?. Change no other file.
```

**Example `~/.claude/settings.json`** (strict JSON):
```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": ["Bash(git status *)", "Bash(git log *)", "Bash(git -C *)"],
    "deny": ["Read(./.env)", "Read(./.env.*)"]
  },
  "env": { "CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD": "1" }
}
```

**Operating it:**
- Daily dashboard: Desktop → Scheduled → New task → "Only on this computer", folder `D:\Connor's_Drive`, Daily 7:30, Accept edits, prompt "Use the status-reporter agent to rebuild _os/STATUS.md". Click Run now once to approve prompts.
- Phone: Desktop Settings → "Connect new sessions to Remote Control" (or "Use this computer from your phone and claude.ai" with the root and branch folders listed). Turn on "Keep computer awake". Use the Claude mobile app.
- Lemma alternative: a Claude Project with the GitHub repo gives the Overview board natively.
- Working: open a desktop session in the branch folder. From a root session, `/cd amc-problem-trainer` before doing Lemma work, or `/add-dir amc-problem-trainer` to borrow its agents without moving.

### Gaps
- None of these layouts has been tested on this machine. In particular, check whether a session at the non-git root loads only the root `.claude/agents/` (see section 2 gaps). Run `/agents` or `/context all` in a root session once it's set up.
- The Instagram agent needs a way to render images and, if posting were ever automated, an Instagram connector. Neither was researched here. Publishing on the user's behalf would need explicit per-post approval in any case.
