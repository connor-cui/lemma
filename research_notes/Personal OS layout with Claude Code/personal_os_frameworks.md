# Personal OS folder frameworks and Windows placement (for a Claude Code-driven home folder)

Scope note: the web research ran on 2026-11-25. Some findings come from checks run on this PC that day; those are labelled "Local check (this PC, 2026-11-25)" in place of a URL.

## 1. What do established frameworks recommend, and how deep should the hierarchy go?

### Takeaway
PARA (four top-level buckets sorted by how actionable they are) and Johnny.Decimal (a fixed area > category > ID numbering, at most three levels) are the two best-documented folder frameworks. The Claude Code "personal OS" templates published in 2026 are mostly PARA with numeric prefixes, a root CLAUDE.md, and a README or CLAUDE.md in each branch. All of them keep the tree shallow, about 2-3 levels above the real content. Code repos are usually kept in their own top-level "Apps"/"code" branch, not inside the PARA buckets.

### Cited Findings
**PARA (Tiago Forte)**
- PARA has four categories. Projects are "short-term efforts" with a goal and an endpoint. Areas are ongoing responsibilities (examples: Health, Finances, Marketing). Resources are topics of interest. Archives are inactive items from the other three. Source page published 2023-02-24, updated 2026-04-15. — [Forte Labs, The PARA Method](https://fortelabs.com/blog/para/)
- Forte says PARA works for "any type of digital information across any platform", including computer file systems. The organizing rule is "organize by actionability", not by subject. — [Forte Labs](https://fortelabs.com/blog/para/)
- Each top-level folder holds "a small number of subfolders". The article gives no deeper nesting rules. — [Forte Labs](https://fortelabs.com/blog/para/)
- Projects end and areas continue indefinitely. An area can be broken into projects. Completed or paused projects, inactive areas and stale resources move to Archives. — [Forte Labs](https://fortelabs.com/blog/para/)

**Johnny.Decimal (Johnny Noble)**
- Structure: areas (e.g. 10-19 Life Admin), categories within an area (e.g. 11, 12), and IDs within a category (e.g. 15.22), each ID being one folder. Limits: no more than 10 areas, 10 categories per area, and 100 IDs per category. Folder titles carry the number, e.g. "15.22 Travel insurance", so folders keep their place as the system grows. — [johnnydecimal.com, Introduction](https://johnnydecimal.com/10-19-concepts/11-core/11.01-introduction/)
- This implies a fixed three-level hierarchy (area / category / ID) in place of arbitrarily nested subfolders. — [johnnydecimal.com](https://johnnydecimal.com/10-19-concepts/11-core/11.01-introduction/)
- JD has no official guidance on git repos. On the JD forum, users ask how to fit code in. One commenter keeps code in a plain `~/dev` folder with no numbering, and the thread notes that code shouldn't live in a synced documents folder. — [Johnny.Decimal forum: code repositories as part of the system](https://forum.johnnydecimal.com/t/code-respositories-as-part-of-the-system/734)
- One blogger gave code its own "10-19 Code" area. They found the per-ID scheme awkward for projects, so they tracked each project's git remote and an optional symlink in metadata. — [sqrtminusone.xyz, Declarative filesystem management](https://sqrtminusone.xyz/posts/2023-11-11-index/)
- Many developers skip numbering for code and use `~/Code/<username>/<project>`. — [Bryan Braun, How I organize the code folder](https://www.bryanbraun.com/2017/08/29/how-i-organize-the-code-folder-on-my-computer/)

**Claude Code / AI-agent "personal OS" templates (2026)**
- Brand USA guide (Janette Roush, undated) tree: `Personal_OS/` holding `00_Inbox/`, `10_Projects/`, `20_Areas/` (with `Calls/`, `People/`, `Companies/`), `30_Resources/`, `40_Archives/`, `50_Personal/`, `99_System/` (with `Context_Library/` and `Scripts/`), `Apps/`, and a root `CLAUDE.md`. The guide says "Numbers keep things in a stable order regardless of which file browser you use". Inbox sits first and system files last. — [The shape of a personal OS for Claude](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/)
- In the same guide, software projects go in a top-level `Apps/` beside the PARA folders, because the PARA folders assume markdown notes and code shouldn't be buried in Resources. — [Brand USA](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/)
- Its root CLAUDE.md tells Claude never to search or modify `40_Archives/` unless asked. Daily workflows scan only `10_Projects/` and `00_Inbox/`. It recommends archiving aggressively, keeping an index file for each accumulated set (people, companies), and loading spec files on demand. — [Brand USA](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/)
- Personal OS (Jordan Carlisle) uses `00-cockpit/` (dashboard.md, inbox.md), `01-projects/`, `02-areas/`, `03-resources/`, `04-archives/` and `05-habits/`, all governed by `CLAUDE.md`. It is plain markdown aimed at Claude Code, Gemini CLI, Codex and Cursor. It gives no specific guidance for code repos. — [Personal OS: what is this](https://jordantcarlisle.github.io/personal-os/getting-started/what-is-this)
- Life.MD uses topic folders (`Work/README.md`, `Health/README.md`, `Finance/`, `Relationships/`, `Goals/`, `memory/MEMORY.md`, `Archive/Sessions/`). In its words, "The tree does the routing". Each new area needs a folder, a context file, and a routing entry in CLAUDE.md. — [GitHub hamza-menay/Life.MD](https://github.com/hamza-menay/Life.MD)
- Community setups vary (Brand USA uses 00_Inbox..99_System, Life.MD uses unnumbered topic folders). There is no canonical Anthropic standard. These are individual setups. — [search summary of the above; see Carl Vellotti setup](https://amankhan1.substack.com/p/how-carl-set-up-his-personal-os-in)

**Monorepo vs polyrepo**
- Monorepos optimize for atomic changes and shared tooling. Polyrepos suit independent projects with different stacks or deploy cycles. A hybrid (monorepo for related work, separate repos for unrelated work) is common. — [Vercel Academy, monorepos vs polyrepos](https://vercel.com/academy/production-monorepos/monorepos-vs-polyrepos); [Nx, monorepo vs polyrepo](https://nx.dev/docs/concepts/decisions/monorepo-vs-polyrepo)
- One solo developer merged 8 repos for parts of one product (website, API, jobs, bot) into a single monorepo. The case for merging was that the parts belonged to one product. — [Indie Hackers](https://www.indiehackers.com/post/multi-vs-mono-repo-pros-cons-380cb63ae6)

### Inferences
- For this user, combining the frameworks gives a PARA-shaped top level with numeric prefixes. Lemma, school and personal coding are each a branch with its own CLAUDE.md. Lemma, the existing pnpm/Cloudflare repo, stays its own git repo; nesting it in a monorepo with 20 unrelated projects would mix stacks and deploy cycles.
- Strict PARA buckets fit AI agents poorly. When a project finishes, PARA says to move its folder to Archives, which changes its path. For a git repo, a path change resets Claude Code's auto memory (see Q3) and can break absolute paths in configs. A practical hybrid: arrange folders by life branch (stable paths), mark status with a field in each branch's README/CLAUDE.md or a root manifest, and physically move only truly dead items to the archive.
- Example tree combining these (illustrative, not taken from any one source):
```
D:\os\                          (home base; short, no spaces or apostrophes)
├── CLAUDE.md                   global rules, routing table: "Lemma -> 10-lemma\", etc.
├── 00-inbox\                   loose downloads and captures; agents triage
├── 10-lemma\                   AREA: the live product (ongoing)
│   ├── CLAUDE.md               team roster, which agent does what, links to repo
│   ├── app\                    = the existing amc-problem-trainer git repo
│   ├── marketing\              Instagram manager's area: calendar.md, posts\, analytics\
│   └── ops\                    deploy notes, incident log
├── 20-school\
│   ├── CLAUDE.md               essay-helper rules, academic honesty limits
│   ├── classes\2026-27\<course>\
│   └── essays\<yyyy-mm>-<slug>\
├── 30-code\                    personal projects, one git repo per folder
│   ├── CLAUDE.md               shared conventions (python envs, how to run)
│   ├── usaco\  connect4-ai\  ml-class-26-27\  wine-quality-predictor\ ...
├── 80-resources\               reference: notes, datasets, templates, shared prompts
├── 90-archive\                 finished/abandoned; CLAUDE.md says do not search unless asked
└── 99-system\                  scripts, manifest (projects.yaml), agent definitions, backups config
```
- Depth guidance from the sources: two structural levels (branch > project) above the actual project contents. JD caps at three. None of the templates go deeper than one subfolder level under a PARA bucket.

### Gaps
- No primary Johnny.Decimal page specifically on code repos or AI agents was found. The forum thread content was seen only through a search summary.
- Brand USA guide has no publication date. The Carl Vellotti setup was not fetched in full.
- No controlled evidence was found that numeric prefixes help LLM agents navigate (as opposed to humans). The benefit for agents is inferred: stable sort order and short, unambiguous names to put in a routing table.

## 2. How do people separate active project, ongoing area, reference and archive?

### Takeaway
Everyone uses the PARA split: projects have an end, areas have a standard to maintain, resources are reference, and archives are inactive. Agent-oriented setups also add an inbox, a system/config folder, and a rule in CLAUDE.md that keeps the archive out of searches. An Instagram account is a textbook PARA "Area" (ongoing, no end date). A specific campaign inside it is a "Project".

### Cited Findings
- Areas are "important parts of your work and life that require ongoing attention", with Marketing given as an example. Projects are short-term with a goal. Any area can be broken down into projects. — [Forte Labs](https://fortelabs.com/blog/para/)
- Personal OS (Carlisle) defines areas as ongoing responsibilities that carry "a standard rather than an endpoint". The agent decides whether a new goal is a project with milestones or a tracked habit. — [Personal OS](https://jordantcarlisle.github.io/personal-os/getting-started/what-is-this)
- Brand USA puts archives at `40_Archives/`, excluded from agent search by a CLAUDE.md rule. Routines scan only Projects and Inbox. Finished projects are archived aggressively so `10_Projects/` stays scannable. — [Brand USA](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/)
- Claude Code itself can exclude instruction files: `claudeMdExcludes` skips CLAUDE.md/rules files matching glob patterns, and is meant for monorepos where irrelevant ancestor files get picked up. — [Claude Code docs, memory](https://code.claude.com/docs/en/memory)

### Inferences
- For Lemma, the "Area vs Project" split maps onto subfolders: `10-lemma\marketing\` is an area (standing calendar, brand voice, analytics log), and `10-lemma\marketing\campaigns\2026-12-amc10-countdown\` is a project that later moves to an archive subfolder.
- Agents need the status written down. A one-line `status:` (active / paused / done) in each project's README or a root manifest lets an agent filter without moving folders. That matters for git repos, whose paths should stay fixed.
- Resources shared across branches (prompt templates, agent persona files, brand assets) belong in one place (`80-resources\` or `99-system\`) that branch CLAUDE.md files import with `@path`, rather than in copies.

### Gaps
- No source compared "move to archive" with "status flag" for agent workflows. The recommendation above is inference.

## 3. Where should the home base sit relative to existing git repos? What breaks when a repo moves?

### Takeaway
Claude Code's instruction loading makes a single parent folder attractive. CLAUDE.md files in every directory above the launch directory load at startup, and subfolder CLAUDE.md files load on demand. Putting repos physically inside the home base therefore gives agents layered context for free. The alternatives behave worse. Directories added with `--add-dir` don't load their CLAUDE.md unless an env var is set, and links and imports that point outside the working directory need approval. Moving a repo is mostly safe for git itself, but it resets Claude Code's per-path auto memory, breaks linked worktrees until `git worktree repair` runs, and can cost pnpm its hard links if the move crosses drives.

### Cited Findings
**How Claude Code reads a folder hierarchy**
- Claude Code "loads CLAUDE.md and CLAUDE.local.md from your current working directory and every directory above it". All files are concatenated from the filesystem root down, so the instructions closest to the launch directory are read last. — [Claude Code docs, memory](https://code.claude.com/docs/en/memory)
- CLAUDE.md files in subdirectories below the working directory load on demand, once Claude reads, writes or edits a file in that subdirectory. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- Size target: "under 200 lines per CLAUDE.md file". Longer files reduce adherence. Path-scoped `.claude/rules/` files load only when matching files are touched. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- `@path` imports work with relative or absolute paths, recursing at most four hops. Paths with spaces need a backslash before each space, and a quoted path isn't imported at all. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- An import or symlink that resolves outside the working directory counts as "external". The first time, Claude Code shows an approval dialog, and if declined the imports stay disabled. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- `--add-dir` grants access to other directories, but "By default, CLAUDE.md files from these directories are not loaded". Setting `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1` changes that. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- Auto memory lives at `~/.claude/projects/<project>/memory/`, where `<project>` is derived from the git repository (outside git, from the project root). It is machine-local, and the first 200 lines or 25KB of MEMORY.md load each session. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- Local check (this PC, 2026-11-25): the auto-memory folders are named from the absolute path, e.g. `C:\Users\cslha\.claude\projects\D--Connor-s-Drive-amc-problem-trainer`, with `:`, `\`, `'` and `_` all turned into `-`. Eight projects under `D:\Connor's_Drive` already have such folders (Codex-Editing, Connect4-AI, Flappy-Bird, Furniture-Pixel-Game, Reinforced-Learning-Treasure-Finder, amc-problem-trainer, heart-murmur, squallnet-live). Moving a repo to a new path will very likely start a new, empty memory folder. The old one (holding e.g. the Lemma deploy memory) would have to be copied or renamed by hand.
- On Windows, the docs advise using an `@AGENTS.md` import instead of a symlink for shared instruction files. Creating a symlink needs Administrator or Developer Mode, and git checks a committed symlink out as a plain text file unless `core.symlinks` is enabled. Claude's Edit/Write tools refuse to write through a symlink. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- `.claude/rules/` supports symlinks to share rules across projects. A target outside the working directory needs external-import approval, and symlinks to UNC network paths are not followed. — [Claude Code docs](https://code.claude.com/docs/en/memory)

**Git**
- A main worktree can't be moved with `git worktree move`. If the main worktree is moved manually, linked worktrees "will be unable to locate it" until `git worktree repair` runs in the main worktree. Worktree links use absolute paths by default. `worktree.useRelativePaths=true` makes them relocatable but breaks compatibility with older Git. — [git-worktree docs](https://git-scm.com/docs/git-worktree)
- Local check (this PC, 2026-11-25): `git worktree list` for amc-problem-trainer shows only the main worktree, so there are no linked worktrees to repair today. Claude Code may create worktrees under `.claude/worktrees/` in future sessions, and those would need repair after a move.

**pnpm**
- The pnpm store should be on the same drive and filesystem as projects. Otherwise "packages will be copied, not linked". Without a configured store path, pnpm creates one store per drive. — [pnpm FAQ](https://pnpm.io/faq)
- When pnpm can't create symlinks (no Developer Mode or admin rights), it falls back to junctions. — [pnpm FAQ](https://pnpm.io/faq)
- Local check (this PC, 2026-11-25): `pnpm store path` is `D:\.pnpm-store\v10`. A move within D: keeps hard-linking. A move to C: or another volume would copy packages into the project.

**Windows links**
- Hard links: files only, same volume only. Junctions: directories only, can span local volumes on the same machine, cannot point at mapped network drives. — [Microsoft Learn, Hard links and junctions (2025-07-08)](https://learn.microsoft.com/en-us/windows/win32/fileio/hard-links-and-junctions)
- Symlinks need Administrator rights or Developer Mode on Windows. — [Claude Code docs](https://code.claude.com/docs/en/memory); [pnpm FAQ](https://pnpm.io/faq)

### Inferences
- Option A, move repos inside the home base (e.g. `D:\os\10-lemma\app\`). This gives the best agent context: a session launched in the repo inherits `D:\os\CLAUDE.md` and `D:\os\10-lemma\CLAUDE.md` automatically. Costs: (1) Claude auto memory for each moved repo has to be migrated by hand; (2) `node_modules` is safest deleted and reinstalled with `pnpm install` rather than moved (pnpm's `.pnpm` folder holds links, and reinstalling is cheap because the store stays on D:); (3) any absolute paths in `.vscode`, launch.json, scripts or `.claude/settings*.json` must be updated; (4) GitHub Actions and Cloudflare deploys are unaffected, since they run from the remote.
- Option B, keep repos where they are and link them. A junction such as `D:\os\30-code\usaco -> D:\Connor's_Drive\USACO` needs no admin rights and works within D:. But the real path still contains the apostrophe, tools may resolve to the target path, and Claude's path-keyed memory and permission rules may see two different paths for one project. Less predictable for agents.
- Option C, keep repos separate with a manifest (`99-system\projects.yaml` listing name, path, status, remote, owner agent) that the root CLAUDE.md imports. It moves nothing, but agents launched inside a repo don't inherit home-base CLAUDE.md, because the repo isn't under the home base. The home-base rules would have to be copied into `~/.claude/CLAUDE.md` (user scope, loads everywhere) or imported per repo, which triggers the external-import approval.
- A reasonable migration path: move one low-risk repo first (e.g. Flappy_Bird), check that git, pnpm/pip, VS Code and Claude memory all still work, then move Lemma last.

### Gaps
- Not verified: whether Wrangler/Cloudflare local state (`.wrangler/`, `.cloudflare-account`) stores absolute paths. The local grep for `D:\`/`Connor's` across the repo (excluding node_modules) found no hits, which suggests no hardcoded absolute paths in tracked source. The `.wrangler` cache was not inspected separately.
- No official Claude Code doc confirms what happens to auto memory when a repo is moved. The "new empty folder" conclusion comes from the path-derived naming seen locally.
- Python venvs (likely in the ML projects) hardcode absolute paths in activate scripts and pyvenv.cfg. This is widely known, but no source was fetched this session. Recreating venvs after a move is the safe assumption.

## 4. Windows-specific practicalities: path length, special characters, cloud sync, drive placement, antivirus, backups

### Takeaway
The biggest practical risks on this PC are: (1) the apostrophe in `D:\Connor's_Drive`, which breaks POSIX-shell quoting (Claude Code's Bash tool runs Git Bash) and gets mangled in tool-generated names; (2) cloud-sync clients (OneDrive and similar) in the same tree as git repos and `node_modules`; and (3) pnpm's deep `node_modules` paths approaching MAX_PATH. Long-path support is already enabled in the registry here. Microsoft's Dev Drive (ReFS plus Defender performance mode) is the official recommendation for repos and package caches on a data drive, but only on a new or resized volume, never by converting D: in place.

### Cited Findings
**Path length**
- MAX_PATH is 260 characters, including drive, colon, backslashes and the terminating null. Microsoft's own example is cloning a git repo with long file names into a folder with a long name. — [Microsoft Learn, Maximum path length limitation](https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation)
- Since Windows 10 1607, the limit can be lifted with `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled = 1`. This only helps apps whose manifest declares `longPathAware`, so it "isn't a change that will affect all applications". Relative paths are always limited to MAX_PATH. "The shell and the file system have different requirements", meaning Explorer may not handle paths that the API can create. — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation)
- Local check (this PC, 2026-11-25): `LongPathsEnabled` is `0x1`. Git's `core.longpaths` is not set in the Lemma repo. Inside `node_modules` (only 6 levels deep) the longest relative path was 156 characters (`node_modules/.pnpm/@rolldown+binding-linux-arm-gnueabihf@1.2.19/...`). Adding the 38-character prefix `D:\Connor's_Drive\amc-problem-trainer\` gives about 194, and deeper levels go further. Each extra parent folder level (e.g. `D:\os\10-lemma\app\`) adds to every one of those paths.

**Spaces, apostrophes, special characters**
- On Windows, npm runs scripts through cmd.exe. An issue reports that npm fails to see dependencies when the working-directory path contains `&` or `^`. — [npm/cli issue #4225 (via search)](https://github.com/npm/cli/issues/4225)
- npx globally failed when the user folder path contained a space. The workaround was the 8.3 short name. — [zkat/npx issue #146](https://github.com/zkat/npx/issues/146)
- nvm-windows installs fail when the user-folder path contains special characters. — [nvm-windows issue #887](https://www.github.com/coreybutler/nvm-windows/issues/887)
- Claude Code `@path` imports stop at the first space unless each space is backslash-escaped. A quoted path isn't imported at all. — [Claude Code docs](https://code.claude.com/docs/en/memory)
- Local check (this PC, 2026-11-25): `D:\Connor's_Drive` already contains a folder with a space (`ml-final project`), mixed naming styles (`Connect4_AI`, `heart-murmur`, `ML_Class_26-27`), and loose files (`bikesmart_history.csv`, `output\`). Claude Code's session environment uses Git Bash, where `'` opens a quoted string, so any unquoted `D:/Connor's_Drive/...` in a generated shell command breaks.

**Cloud sync**
- Microsoft Community threads report OneDrive corrupting `.git` folders after syncing. Microsoft staff in those threads have said source control inside OneDrive has never been well supported. These are forum reports and anecdotal. — [Microsoft Tech Community, OneDrive is corrupting my git repositories](https://techcommunity.microsoft.com/discussions/onedriveforbusiness/onedrive-is-corrupting-my-git-repositories/3898283)
- MathWorks advises keeping git repositories in a local directory outside the OneDrive sync folder. — [MathWorks Answers 2056649](https://www.mathworks.com/matlabcentral/answers/2056649-projects-git-and-onedrive-repository-corruption)
- `node_modules` holds tens of thousands of files and can be regenerated, so syncing it wastes bandwidth and causes phantom conflicts. OneDrive can't exclude the folder itself, so the workaround is to keep it outside the sync root. — [DEV, 5 local files you should never let cloud sync touch](https://dev.to/tom_herbin_79c8dce30832bc/5-local-files-you-should-never-let-cloud-sync-touch-3ncd); [Microsoft Tech Community, block specific folders](https://techcommunity.microsoft.com/discussions/onedriveforbusiness/blockprevent-specific-folders-from-being-synced/4463656)

**Dev Drive, antivirus, drive placement (Microsoft Learn, updated 2026-11-12)**
- Dev Drive is a ReFS volume meant for "Source code repositories and project files", "Package caches" and "Build output". Microsoft does not recommend installing applications on it. Developer tools (Visual Studio, SDKs) should stay on C:. — [Microsoft Learn, Set up a Dev Drive](https://learn.microsoft.com/en-us/windows/dev-drive/)
- "Existing storage volumes cannot be converted" to a Dev Drive. Reformatting destroys contents. The options are a new VHD/VHDX (min 50 GB, dynamically expanding recommended), resizing an existing volume to free up space, or using unallocated space. It requires Windows 11 22621.2338+, 8 GB RAM minimum (16 GB recommended) and local admin. — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/dev-drive/)
- A trusted Dev Drive runs Microsoft Defender in "performance mode" (asynchronous scanning). Microsoft calls this a secure alternative to folder exclusions and warns strongly against detaching antivirus filters. — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/dev-drive/)
- Microsoft suggests moving package caches to the Dev Drive with env vars, e.g. `npm_config_cache`, `PIP_CACHE_DIR`, `CARGO_HOME`. — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/dev-drive/)
- Block cloning is supported on Dev Drive from Windows 11 24H2, which makes file copies cheap. — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/dev-drive/)
- The C: drive cannot be a Dev Drive. Removable/USB disks are not supported. — [Microsoft Learn](https://learn.microsoft.com/en-us/windows/dev-drive/)

**Backups**
- For a partition-based Dev Drive, Microsoft suggests File History or robocopy. A VHD-based one can be backed up by copying the .vhdx, though the Dev Drive designation is per-machine. Package caches can be regenerated and don't need backing up. — [Microsoft Learn, Dev Drive FAQ](https://learn.microsoft.com/en-us/windows/dev-drive/)
- Developers suggest relying on a git remote for history and backup rather than a sync client. — [MathWorks Answers](https://www.mathworks.com/matlabcentral/answers/2056649-projects-git-and-onedrive-repository-corruption)

### Inferences
- Placement: a short root on D: such as `D:\os\` (or `D:\home\`) keeps every path short, has no apostrophe or space, and sits outside any OneDrive folder. It also sits under the existing pnpm store's drive (`D:\.pnpm-store`), so hard links keep working. Keeping it at the D: root rather than under `C:\Users\<name>\` avoids user-profile sync and Known-Folder redirection.
- The D: drive root itself shouldn't be the home base, because Claude would then load a root `D:\CLAUDE.md` in every session on D:, including unrelated folders. A dedicated subfolder scopes it.
- Dev Drive is optional, and the user should approve it explicitly. It needs a new volume or VHDX (repartitioning or admin actions), so it's a bigger step than a folder move. A VHDX Dev Drive mounted as e.g. `E:` for the `code` branch only, with non-code areas (school, marketing assets) staying on NTFS D:, is one possible split. But this spreads the home base across two drive letters and puts the pnpm store on a different drive from the projects unless it is moved too.
- Backups: git remotes cover code. Non-git branches (school essays, marketing assets, CLAUDE.md files at the home-base root) need a separate backup, e.g. File History or robocopy to external storage, or a private git repo for the markdown-only parts of the home base.

### Gaps
- No source specifically on apostrophes in Windows paths breaking npm or other tools was found. The Git Bash quoting problem is a property of POSIX shells, and the `Connor-s-Drive` mangling was seen locally, but no published bug report about `'` was found.
- Not checked whether OneDrive is installed or syncing on this PC, or whether D: is inside any sync root.
- No benchmark numbers for Dev Drive were fetched (Microsoft links a VS blog post with measurements).
- The pnpm `virtualStoreDirMaxLength` setting (which shortens `.pnpm` folder names on Windows) was not checked against the docs this session.

## 5. Naming conventions that keep folders sortable and machine-friendly

### Takeaway
The sources agree on numeric prefixes for top-level ordering and on short names with no spaces. Lowercase kebab-case is the most shell-safe choice for folder names agents type into commands. JD-style two-digit prefixes with gaps (10, 20, 30...) leave room for future branches.

### Cited Findings
- Numeric prefixes keep a stable order "regardless of which file browser you use". The examples use underscores for folders (`10_Projects`), hyphens in file names (`Jane-Smith.md`), and ISO dates (`YYYY-MM-DD_Agenda.md`). — [Brand USA](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/)
- Personal OS uses lowercase kebab-case with two-digit prefixes (`00-cockpit`, `01-projects`). — [Personal OS](https://jordantcarlisle.github.io/personal-os/getting-started/what-is-this)
- Johnny.Decimal puts numbers in folder titles (e.g. "15.22 Travel insurance") so items stay in place and can be referred to by ID. JD's own examples use spaces in names. — [johnnydecimal.com](https://johnnydecimal.com/10-19-concepts/11-core/11.01-introduction/)
- Spaces in paths need escaping in Claude Code `@` imports, and spaces and special characters have caused failures in npm, npx and nvm-windows. — [Claude Code docs](https://code.claude.com/docs/en/memory); [zkat/npx #146](https://github.com/zkat/npx/issues/146); [npm/cli #4225](https://github.com/npm/cli/issues/4225)

### Inferences
- Suggested convention for this home base:
  - Top-level branches: `NN-name` with gaps of 10 (`00-inbox`, `10-lemma`, `20-school`, `30-code`, ... `80-resources`, `90-archive`, `99-system`), leaving 40-70 for future branches (sports, college applications, etc.).
  - Folders below that: lowercase kebab-case, ASCII only, no spaces, apostrophes, `&` or `^` (e.g. `connect4-ai`, `ml-class-26-27`, `ml-final-project`).
  - Dated items: ISO prefix `yyyy-mm-dd-slug` (essays, posts, campaigns) so they sort by date.
  - Fixed file names agents can rely on: `CLAUDE.md` (instructions, under 200 lines), `README.md` (human summary plus `status:` line), `index.md` for any folder that collects many items.
- Renaming git repo folders (e.g. `Connect4_AI` to `connect4-ai`) doesn't affect the GitHub remote, but it changes the local path, with the same Claude memory and absolute-path effects as a move (Q3). Rename and move in one step to pay that cost once.
- Folder names are not the place for JD's decimal IDs (`15.22`) on the code side. Dots in folder names can confuse some tooling and glob patterns. JD's own community also leaves code unnumbered (Q1).

### Gaps
- No source tested whether agents follow kebab-case vs underscore names more reliably. The recommendation rests on shell-safety, not agent benchmarks.
