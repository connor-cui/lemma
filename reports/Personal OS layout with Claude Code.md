# Build the OS at D:\os, then move in

Put the personal OS in a new, short folder, **`D:\os\`**, and move only the branches you are actively working on into it. Leave `D:\Connor's_Drive` where it is, as storage and an informal archive. Your hesitation about Connor's_Drive is justified. It is a mixed storage folder with an apostrophe in its name, and any instruction file at its top would load into every Claude session started anywhere beneath it. The main argument for using it anyway, that nothing has to move, protects very little: a check on this PC found that **only Lemma has saved Claude memory (two small files), and there are 10 past session transcripts across all eight projects combined**. Moving is cheap today, and the cost goes up every week the OS runs and collects memory, scheduled tasks and agent notes tied to folder paths. Inside `D:\os\`, each branch (Lemma, school, personal code) gets its own folder with its own instructions, agents and status file. Anything that has to work in every branch goes in your user folder (`C:\Users\cslha\.claude\`), because Claude Code does not pass most settings or agents down from a parent folder. Agent teams stay two levels deep: you, one main session per branch, and single-purpose workers. Outputs go to files, approvals are enforced by permission rules rather than polite instructions, and a daily scheduled job writes a dashboard you can check from your phone. The Instagram manager can run nearly the whole account through Meta's official API. You still approve each post, and a parent should own the Meta developer side because you are under 18.

## Claude Code reads a folder tree in three different ways

The layout follows from one fact that is easy to miss. Claude Code does not treat all its files the same way when it walks up the folder tree.

**Instruction files (`CLAUDE.md`) stack all the way up.** Claude loads `CLAUDE.md` from the folder you start in and from every folder above it, and joins them together rather than letting one replace another. The file closest to you is read last, so it effectively wins ([Memory docs](https://code.claude.com/docs/en/memory)). A session in `D:\os\10-lemma` therefore reads your user `CLAUDE.md`, then `D:\os\CLAUDE.md`, then Lemma's own. Files in subfolders *below* the start folder load only when Claude first touches a file there. A session started at the OS root sees branch rules only once it reads something inside that branch ([Memory docs](https://code.claude.com/docs/en/memory)). Anthropic's advice is to keep each file **under 200 lines**, because longer files cost tokens in every session and get followed less well ([Memory docs](https://code.claude.com/docs/en/memory)).

**Agents and skills stop at the git repository root.** Project agents are found "by walking up from the current working directory" only as far as the repository root ([Subagents docs](https://code.claude.com/docs/en/sub-agents)), and skills work the same way ([Skills docs](https://code.claude.com/docs/en/skills)). Lemma is its own git repo, so an agent you put in `D:\os\.claude\agents\` would never show up in a Lemma session. Agents that every branch needs belong in `C:\Users\cslha\.claude\agents\`, which loads everywhere.

**Settings and hooks don't inherit at all.** Project settings and hooks "load from the current working directory's `.claude/` folder with no parent-directory fallback" ([Permissions docs](https://code.claude.com/docs/en/permissions)). On Windows, the file that stores your "don't ask again" approvals (`settings.local.json`) also sits in the folder you launched from, not at the repo root ([Settings docs](https://code.claude.com/docs/en/settings)). The habit that follows: **always start branch work at the branch's top folder.** From a root session, type `/cd 10-lemma` to switch over. It keeps the conversation and loads Lemma's instructions, settings, agents and skills. `/add-dir 10-lemma` borrows Lemma's agents and skills without switching ([Permissions docs](https://code.claude.com/docs/en/permissions)).

**Memory and history are keyed by the folder's exact path.** Transcripts are saved under `~/.claude/projects/<path>/`, where the path has every non-letter, non-digit character turned into `-`. Auto memory is keyed the same way, by the git repo's path ([Sessions docs](https://code.claude.com/docs/en/sessions); [Memory docs](https://code.claude.com/docs/en/memory)). On this PC, `D:\Connor's_Drive\amc-problem-trainer` is stored as `D--Connor-s-Drive-amc-problem-trainer`. Moving or renaming a folder therefore starts a fresh, empty memory, and that is the whole migration question.

Put together, that gives this division of labour:

| Layer | Location | What lives there | Reaches |
|---|---|---|---|
| User | `C:\Users\cslha\.claude\` | `CLAUDE.md` (who you are, tone, commit style), `settings.json` (global allow/deny rules, hooks that must run everywhere), cross-branch agents and skills such as `status-reporter` and `/os-update` | Every session in every folder |
| OS root | `D:\os\` | A thin `CLAUDE.md` "kernel": branch map, routing rules, path-quoting rule; `00-hq\` dashboard | Instructions reach every branch; its settings and agents reach only root sessions |
| Middle layer | `D:\os\30-code\CLAUDE.md` | Shared coding conventions (Python venvs, how to run things) | All personal projects under it |
| Branch | `D:\os\10-lemma\`, `20-school\` | Branch `CLAUDE.md`, `.claude\settings.json`, `.claude\agents\`, `STATUS.md`, branch memory | Only that branch |

## A new D:\os wins, because the move costs two memory files

Two of the research notes disagree about this, and both arguments deserve a fair hearing.

The case for making **`D:\Connor's_Drive` itself the root** is real. Nothing moves, so Lemma's saved memory ("deploy needs CLOUDFLARE_ACCOUNT_ID") and its past sessions stay exactly where Claude expects them. VS Code already opens that folder, and every existing project would inherit a root `CLAUDE.md` the moment you write one. If moving Lemma were risky or expensive, this would be the right call.

Three things weigh against it, and they line up with your hesitation. First, **the folder is storage rather than an operating system.** It holds about 20 projects with mixed naming (`Connect4_AI`, `heart-murmur`, `ML_Class_26-27`), a folder with a space (`ml-final project`), and loose files like `bikesmart_history.csv` and `output\` (local check). A root `CLAUDE.md` there would load into every session in every one of those folders, dormant ones included. The note that favoured this option flags the same caveat, that everything beneath would inherit the root file. Second, **the apostrophe is a standing hazard.** Claude Code's shell here is Git Bash, where `'` opens a quoted string, so any generated command that forgets to quote `D:/Connor's_Drive/...` breaks. Claude's `@import` syntax has special rules for spaces and quotes and says nothing about apostrophes ([Memory docs](https://code.claude.com/docs/en/memory)). Third, the tidy middle layer (a `code\CLAUDE.md` shared by all small projects) still means moving projects into a subfolder, so this option keeps everything in place only if you give up on that layer.

The case for **`D:\os\`** is that it is short, has no apostrophe or space, sits on the same drive as the pnpm store (`D:\.pnpm-store`), and keeps the OS out of any synced user folder. Microsoft notes the 260-character `MAX_PATH` limit still applies to apps that don't opt out of it, even with long paths turned on in the registry ([Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation)). Lemma's longest `node_modules` path is about 194 characters at its current location, and `D:\os\10-lemma\` is 23 characters shorter than `D:\Connor's_Drive\amc-problem-trainer\`, so the move gains headroom even with the extra folder level. One local wrinkle: **a `D:\claude\` folder already exists** on this PC, holding cache, venvs, scratch and research folders. That is one more reason to use a different name and keep the OS separate from tool clutter.

**What moving Lemma actually costs**, spelled out:

| Item | What happens | Fix |
|---|---|---|
| Auto memory | New path `D:\os\10-lemma` gets a new, empty key `D--os-10-lemma` | Copy `C:\Users\cslha\.claude\projects\D--Connor-s-Drive-amc-problem-trainer\memory\` (two files) into `...\projects\D--os-10-lemma\memory\` |
| Session history | The two old Lemma sessions drop out of the default `/resume` list | Still reachable with `Ctrl+A` in the picker or `claude --resume <id>` ([Sessions docs](https://code.claude.com/docs/en/sessions)) |
| Folder trust | Trust is stored per path | Accept the trust prompt once in the new folder |
| `node_modules` | pnpm's internal links may not survive a move | Delete it and run `pnpm install`. Cheap, because the store stays on D: and keeps hard-linking ([pnpm FAQ](https://pnpm.io/faq)) |
| Git worktrees | Moved main worktrees lose linked worktrees until repaired ([git-worktree](https://git-scm.com/docs/git-worktree)) | None exist today (local check), so nothing to repair |
| Deploy, GitHub | Run from the CLI and the remote, not the path | Nothing. Test `deploy:preview` before the next production deploy, because the `.wrangler` cache was not checked for absolute paths |

Projects with no memory cost even less: one transcript each, plus any Python venvs, which store absolute paths and should be recreated. Move only what you are still working on, rename to lowercase-with-hyphens in the same step so you pay the path cost once, and do Lemma last after a trial run on something small like Flappy_Bird. Close every Claude session open in a folder before moving it, this one included. If you still don't want Lemma moved yet, the OS works anyway: list Lemma's current path in the root `CLAUDE.md`. You lose only the root kernel file inside Lemma sessions, which matters little because shared rules live at user scope.

Here is the recommended tree. The two-digit prefixes with gaps of ten follow a common pattern in published personal-OS setups: they keep branches in a fixed order in any file browser and leave room to add more later ([Brand USA](https://www.thebrandusa.com/insights-resources/ai-innovation/the-shape-of-a-personal-os-for-claude/); [Johnny.Decimal](https://johnnydecimal.com/10-19-concepts/11-core/11.01-introduction/)). The folders are arranged by life area, not as strict PARA project-and-archive buckets, because moving a finished repo into an archive folder changes its path and resets its memory. A `status:` line marks a project as active, paused or done ([Forte Labs](https://fortelabs.com/blog/para/)).

```
C:\Users\cslha\.claude\                 user scope: loads in every session
├── CLAUDE.md                           who you are, tone, commit style, "draft, never post" rule
├── settings.json                       global deny (.env reads), allow (git status/log), hooks
├── agents\status-reporter.md           builds the dashboard (read-only on branches)
└── skills\os-update\SKILL.md           /os-update: refresh this branch's STATUS.md

D:\os\                                  OS root (not a git repo, or a tiny one for md files)
├── CLAUDE.md                           kernel, under 60 lines: branch map + routing
├── 00-hq\
│   ├── DASHBOARD.md                    generated daily; never edited by hand
│   └── inbox.md                        quick captures to sort later
├── 10-lemma\                           = amc-problem-trainer git repo, moved and renamed
│   ├── CLAUDE.md                       build, test, deploy facts; who does what
│   ├── STATUS.md                       frontmatter: state, updated, waiting_on_me, next
│   ├── .claude\
│   │   ├── settings.json               "ask" on deploy, "deny" on the publish script
│   │   ├── agents\                     technical-qa, website-qa, visual-reviewer,
│   │   │                               visual-critic, instagram-manager (new)
│   │   └── agent-memory\               per-agent notes, committed, travels with the repo
│   ├── reports\                        YYYY-MM-DD_<agent>_<topic>.md
│   ├── decisions\                      0001-short-title.md, kept forever
│   └── social\
│       ├── plan.md                     this week's 7 planned posts
│       ├── queue\<date>-<slug>\        post.jpg, caption.txt, post.json (status: draft)
│       ├── approved.txt                hashes of approved posts (agent must ask to edit)
│       ├── published\  insights\
│       └── scripts\ig-publish.*        the only code that talks to Instagram
├── 20-school\                          own private git repo (history proves your process)
│   ├── CLAUDE.md                       honesty rules, AI level per assignment
│   ├── STATUS.md   deadlines.md
│   ├── .claude\agents\                 essay-coach, study-helper
│   ├── classes\2026-27\<course>\
│   └── essays\2026-12-<slug>\          draft-1.md, feedback-1.md, log.md
├── 30-code\
│   ├── CLAUDE.md                       shared conventions for every project below
│   └── usaco\  connect4-ai\  flappy-bird\  ...   one git repo each
├── 40-..80-                            free slots for future branches
└── 90-archive\                         CLAUDE.md here: "don't search unless asked"
```

The kernel file can be as short as this:

```markdown
# Connor's OS (root)
Branches: 10-lemma (live app, lemma.math-prep.workers.dev), 20-school, 30-code.
Each branch has its own CLAUDE.md, agents and STATUS.md.
From the root, read branches but don't edit them; run /cd <branch> first.
Dashboard: 00-hq/DASHBOARD.md, rebuilt by the status-reporter agent.
Never touch 90-archive unless asked.
```

Open `D:\os` as your VS Code workspace from now on. `D:\Connor's_Drive` stays one click away for old projects.

## Each branch runs one main session over a handful of workers

The research on multi-agent systems mostly says to keep things small. Anthropic recommends adding structure "only when it demonstrably improves outcomes" ([Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)). Its own research system found multi-agent runs used **about 15 times the tokens of a chat** and named "most coding tasks" as a poor fit ([Anthropic, multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system)). Cognition's example of two parallel agents building Flappy Bird and returning mismatched art is a good warning against parallel builders ([Cognition](https://cognition.com/blog/dont-build-multi-agents)). A Berkeley study of 1,600+ multi-agent traces traced most failures to design, agents misreading each other, and weak checking ([MAST, arXiv](https://arxiv.org/abs/2503.13657v3)). Claude Code allows three layers of nesting, but Anthropic notes that "most teams settle on a handful of well-scoped agents" ([Claude blog](https://claude.com/blog/how-and-when-to-use-subagents-in-claude-code)).

That points to **two levels**. You sit at the top and set priorities across school, Lemma and hobbies. Each branch has one main session, opened in its folder, which coordinates. Beneath it are single-purpose workers with no `Agent` tool, so they can't spawn their own helpers. A cross-branch "chief of staff" agent should only *read* status files and build the dashboard. It should never direct work.

**Lemma.** The "developer" is the main Lemma session itself, not a separate agent: it builds, then hands the diff to a fresh reviewer. Your existing QA and critic agents are already the best-supported pattern, independent read-only reviewers that each look through one lens ([Claude Code best practices](https://code.claude.com/docs/en/best-practices)). The same docs warn that "a reviewer that's asked to find problems will always find *something*," so scope each critic to issues that affect correctness or the user, and drop a critic whose reports never change a decision. Add `instagram-manager` as a fifth agent in the Lemma repo, because it needs the problem bank and the problem-of-the-day code.

**School.** Khan Academy's Writing Coach is designed so it "won't write the essay for the student". It works one feedback category at a time and keeps drafts and chat history visible to teachers ([Khan Academy](https://blog.khanacademy.org/khanmigo-ai-writing-coach)). Prompt-only rules leak under pressure. Common Sense Media found persistent prompting got fuller answers out of Khanmigo than intended ([Common Sense Media](https://www.commonsensemedia.org/ai-ratings/khanmigo)), and a 2026 tutor design added a separate checker to catch leaked solutions ([Pisan, arXiv](https://arxiv.org/abs/2608.12292)). So build the `essay-coach` to read your draft without editing it. It writes feedback to `feedback-N.md` as questions and quoted problem lines, never replacement sentences, and matches the help level to each assignment's stated AI policy (many schools use a five-level scale from "No AI" up ([AIAS](https://export.arxiv.org/pdf/2412.09029))). The `study-helper` asks for your attempt first and gives hints one step at a time, the same retry-then-reveal idea Lemma already uses. Keep a `log.md` per essay. AI detectors have shown false-positive rates **up to 50%** ([Fortune](https://fortune.com/2026/07/16/school-ai-policy-detection-tools-failing/)), and a saved trail of drafts and feedback is your best evidence that the work is yours. Submission is always done by you.

**Memory, scoped.** Auto memory belongs to each repo and loads its first 200 lines or 25 KB each session ([Memory docs](https://code.claude.com/docs/en/memory)). Give each worker `memory: project` so its notes live in `.claude\agent-memory\<agent>\` *inside* the repo ([Subagents docs](https://code.claude.com/docs/en/sub-agents)). That memory is committed, travels with the folder if you ever move it, and can't be orphaned the way path-keyed auto memory can. The Instagram manager remembers which posts did well, and the essay coach remembers your recurring writing habits.

## Files carry the work, permission rules carry the approvals

**Outputs.** Anthropic's long-running agent setup has each session read a progress file, the git log and a JSON feature list before starting, and it uses JSON because models are "less likely to overwrite it inappropriately" than Markdown ([Anthropic, Effective harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)). Its research system has workers save full results to files and pass back short references, to avoid a "game of telephone" ([Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system)). Copy both ideas. Every worker writes its full report to `reports\YYYY-MM-DD_<agent>_<topic>.md` and returns a summary of ten lines or fewer with the path. Each branch keeps a `STATUS.md` with fixed frontmatter fields, and git holds the history. The file names are a suggested convention; none of the sources sets a standard.

**Approvals.** Claude Code draws a hard line between instructions, which come with "no guarantee", and permission rules and hooks, which the program enforces. A `deny` rule holds in every permission mode, and the docs say "anything that matters belongs in a deny rule" ([Claude Code best practices](https://code.claude.com/docs/en/best-practices)). Gate only what is public or hard to undo: Lemma production deploys, Instagram posts and replies, any email or DM, anything sent to school, and spending money. Everything local and reversible, such as edits under git, tests, builds, reports and drafts, should run without prompts. Practitioners warn that over-gating turns the system into "another approval queue" ([Zoho](https://www.zoho.com/agentinbox/articles/human-approval-loops-ai-email-agents.html)). In `10-lemma\.claude\settings.json`, add an `ask` rule on the deploy command, a `deny` rule on running the Instagram publish script, and an `ask` rule on edits to `social\approved.txt`. That last rule turns each approval into a permission prompt you tap Allow on, whether at the PC or from your phone. Check the result with `/permissions`. Hooks that must fire in every branch, such as appending a line to a log when a session ends, go in your user `settings.json`, because project hooks don't inherit.

**Dashboard and phone.** Create a Desktop local scheduled task (folder `D:\os`, daily at 7:30) that runs `status-reporter` on the cheap Haiku model. It reads every branch's `STATUS.md`, `git log -1`, deadlines within seven days, and the count and *age* of pending approvals, then writes `00-hq\DASHBOARD.md` as one table. Age matters because approval queues rot quietly ([Zoho](https://www.zoho.com/agentinbox/articles/human-approval-loops-ai-email-agents.html)). These tasks run only while the desktop app is open and the PC is awake, with one catch-up run after waking for anything missed in the last seven days ([Desktop scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks)). For the phone, turn on "Connect new sessions to Remote Control" in the desktop app's settings, along with "Keep computer awake". Every local session then appears in the Claude mobile app while files stay on your PC. The transcript passes through Anthropic's servers while connected ([Remote Control docs](https://code.claude.com/docs/en/remote-control); [Desktop docs](https://code.claude.com/docs/en/desktop)). Lemma is on GitHub, so it can also use the beta Claude Projects "Overview" board, which sorts threads into Ready for review, Waiting on you and Working. That board runs in the cloud and skips your hooks and permission rules ([Claude Projects docs](https://code.claude.com/docs/en/claude-projects)), so keep publishing and deploys local.

## Running Instagram takes a Meta app, a 60-day token and a public JPEG

The account can run through the agent, using Meta's official API, which is the sanctioned way to automate posting. The path that fits Lemma is the **Instagram API with Instagram Login**. It needs a professional (Creator or Business) account, needs **no Facebook Page**, and runs at **Standard Access with no App Review** when the app only serves an account you own and have added to it ([Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform/overview/); [Business Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login)). Setup means registering as a Meta developer (this requires a Facebook account and accepting Meta's terms), creating one app with the Instagram product, and running the login once to get a token ([Register as a Meta Developer](https://developers.facebook.com/docs/development/register/)). The token lasts **60 days**. It can be refreshed once it is at least 24 hours old, and "a token not refreshed within 60 days expires and cannot be refreshed" ([Business Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login)). Schedule a monthly refresh and an alert at day 45. One clue for spotting outdated tutorials or tools: the old scope names like `business_content_publish` were retired on 27 January 2025.

Publishing has two steps: create a media container, then publish it. Feed images must be **JPEG, 4:5 to 1.91:1, at most 8 MB**, and must sit at a **publicly reachable URL** when Meta fetches them ([Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/); [IG Media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media)). Lemma's Cloudflare site or an R2 bucket covers that requirement with no new hosting. Containers expire after 24 hours. The cap is 100 posts per rolling day (one section of the same page says 50), far above one or two a day. Stories can't carry link stickers through the API. Insights (views, reach, likes, saves, shares) need an extra permission, and some account-level numbers stay empty **under 100 followers** ([Insights](https://developers.facebook.com/docs/instagram-platform/insights)).

The pipeline that lets the manager do real work without ever posting on its own works like this. Each week `instagram-manager` writes `social\plan.md`. It renders 1080x1350 JPEGs from the problem bank and writes each caption and a `post.json` (status `draft`) into `social\queue\`. You approve by allowing its edit to `approved.txt`. That file records a hash of the image and caption, so any change after approval cancels the approval. A Windows Task Scheduler job at the posting time runs the publish script, which is ordinary code with no AI in it. The script checks the hash, copies the image to the public URL, creates and publishes the container, writes the post ID back, and moves the folder to `published\`. It reads the token from Windows Credential Manager, so the token never enters git or a chat. A daily job pulls insights for the agent's weekly summary. The agent drafts comment replies for approval, and DMs stay manual. For the first one or two weeks, while the Meta app is being set up, schedule the agent's drafts by hand in Meta Business Suite, which is free.

Three cautions. Community Instagram MCP servers exist, but they are unaudited code that would hold your account token, and some use outdated scopes ([PyPI example](https://pypi.org/project/adelaidasofia-instagram-mcp)). A script you wrote is safer. Unofficial libraries that log in with your password, and automated likes, follows or DMs, are the usual route to a ban, while posting once or twice a day through the official API avoids that risk. Instagram requires users to be **13 or older**, and everyone under 18 is placed in a Teen Account, where loosening settings below 16 needs a parent ([Instagram Teen Accounts](https://about.instagram.com/community/teen-accounts)). Meta's Platform Terms expect whoever accepts them to have "the authority to bind" ([Meta Platform Terms](https://developers.facebook.com/terms/)). The clean setup is a **parent-owned Meta developer account**, with you added to the app. AMC problems belong to the MAA, so credit them in every post.

## Conclusion

The hard part of this design is knowing which pieces of Claude Code inherit from parent folders. Instructions do. Agents stop at the repo, settings and hooks don't inherit, and memory is pinned to a path. Once you know that, the folder tree mostly designs itself. Your user folder carries everything shared, the OS root stays almost empty, and each branch owns its own team. The root location turns out to be a timing question more than a design question. Today a move costs two memory files and a `pnpm install`. Six months from now it would also cost every scheduled task, approval history and agent note tied to the old path.

The same principle runs through approvals, school and Instagram. Anything that must never happen without you, such as a public post, a production deploy or ghost-written schoolwork, should be blocked by a rule the program enforces. A sentence asking the model to behave isn't enough. That gives the Instagram manager room to do nearly all the work while you keep the one tap that matters.

## First setup steps, in order

1. Close all Claude sessions and VS Code windows open in `D:\Connor's_Drive\amc-problem-trainer`, then create `D:\os\` with `00-hq`, `10-lemma`, `20-school`, `30-code` and `90-archive`.
2. Trial run: move `Flappy_Bird` to `D:\os\30-code\flappy-bird`, open it in Claude, and confirm git, the trust prompt and `/resume` (with `Ctrl+A`) behave as described.
3. Move Lemma into `D:\os\10-lemma` (the repo folder itself becomes the branch). Copy the `memory` folder from `C:\Users\cslha\.claude\projects\D--Connor-s-Drive-amc-problem-trainer\` to `...\projects\D--os-10-lemma\`. Delete `node_modules`, run `pnpm install`, and confirm `deploy:preview` works.
4. Write `C:\Users\cslha\.claude\CLAUDE.md` and `settings.json`, then the short `D:\os\CLAUDE.md` kernel and a `CLAUDE.md` plus `STATUS.md` in each branch. Run `/context all` in a branch session to check what loaded.
5. Add the `ask` and `deny` rules to `10-lemma\.claude\settings.json` and verify them with `/permissions`.
6. Create `status-reporter` in `C:\Users\cslha\.claude\agents\`, set up the daily scheduled task on `D:\os`, and press Run now once to approve its prompts.
7. Turn on Remote Control and Keep computer awake in the desktop app, then install the Claude mobile app.
8. Create `essay-coach` and `study-helper` in `20-school\.claude\agents\` and `git init` the school folder as a private repo.
9. With a parent, switch the Lemma Instagram account to Creator or Business, register the parent's Meta developer account, and create the app. Meanwhile, have `instagram-manager` draft two weeks of posts for manual scheduling in Meta Business Suite.
10. Once the token works, write the publish and refresh scripts and schedule them. Switch from manual posting to approved-only automatic posting.
