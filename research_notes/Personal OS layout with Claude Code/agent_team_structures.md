# Agent Team Structures for a Personal Multi-Project OS

Scope: how to organize AI agents per branch (Lemma app, school, personal coding) of a one-person Claude Code "OS" on a Windows PC: roles, hierarchy depth, who checks whom, hand-offs and storage, approval queues, dashboards, and the school-branch coaching design. Research date: 2026-11-25. Dates are given for each key source; anything from 2024 to mid-2025 is marked older.

## 1. Which multi-agent organization patterns are documented, and which work well vs add cost and noise?

### Takeaway
The documented patterns are prompt chaining, routing, parallelization (sectioning and voting), orchestrator-workers, evaluator-optimizer, and autonomous agents. They are well established. The consistent advice from Anthropic, OpenAI and Cognition is to start with one agent and add structure only when it measurably helps. Parallel workers suit independent, read-heavy work such as research, review and QA. They do badly on tightly coupled building work, where parallel agents make clashing assumptions. Independent read-only critic panels (the user's current QA and visual-critic setup) are one of the best-supported uses. Too many specialist agents, and reviewers told to "find problems", are the main sources of noise.

### Cited Findings
- **Older (Dec 2024), still the canonical taxonomy.** Anthropic separates *workflows* (LLMs and tools on predefined code paths) from *agents* (LLMs direct their own process). It lists five workflow patterns (prompt chaining, routing, parallelization with sectioning or voting, orchestrator-workers, evaluator-optimizer) plus autonomous agents. The post now carries a note that the tooling landscape has changed. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- The same post recommends the simplest working solution, adding complexity "only when it demonstrably improves outcomes". It warns that agentic systems "trade latency and cost for better task performance" and risk compounding errors. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- When to use each pattern (same source). Routing suits distinct input categories, for example easy queries to cheaper models. Voting runs the same task several times, for example multiple prompts reviewing code for vulnerabilities. Orchestrator-workers suits work whose subtasks can't be predefined. Evaluator-optimizer suits tasks with clear evaluation criteria. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- **Older (June 2025).** Anthropic's multi-agent research system is orchestrator-worker: an Opus 4 lead plus parallel Sonnet 4 subagents. It beat a single Opus 4 agent by 90.2% on an internal research eval. Agents use about 4x the tokens of chat and multi-agent systems about 15x. Token usage explained about 80% of performance variance on BrowseComp. — [Anthropic, How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- That post names the poor fits for multi-agent: tasks that need shared context or have many dependencies, "most coding tasks", and real-time close coordination. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- **Older (June 2025), a counterpoint.** Cognition's "Don't Build Multi-Agents" argues that parallel subagents are fragile because "actions carry implicit decisions". Its example: a Flappy Bird task split between two subagents came back with a Mario-style background and a mismatched bird. Cognition recommends a single-threaded agent, or narrow subagents that only answer well-defined questions. — [Cognition, Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents)
- **Current (Apr 2026).** Anthropic's guidance on when to use Claude Code subagents: reading many files, independent parallel tasks, verification or review "with a clean perspective", and staged pipelines. Rough threshold: about 10+ files, or 3+ independent pieces of work. Avoid subagents for dependent sequential work, edits to the same file, and small tasks. Avoid "too many specialist agents" too: "Most teams settle on a handful of well-scoped agents." — [Claude blog, How and when to use subagents in Claude Code](https://claude.com/blog/how-and-when-to-use-subagents-in-claude-code)
- **Current docs.** Subagents cost mostly tokens, and they can be *slower* because they must rebuild context the main session already had. A subagent is the same model (or a smaller one) on the same task: "You get parallelism or a fresh pair of eyes out of it, but not a smarter answer." — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)
- **Current docs, the noise warning.** "A reviewer that's asked to find problems will always find *something*." The docs recommend scoping review prompts, for example "report gaps that affect correctness and skip style", so you don't end up adding needless abstraction. — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)
- OpenAI's Agents SDK names two LLM-driven shapes. *Agents as tools*: a manager keeps control and calls specialists; use it when one agent should own the final answer or enforce shared guardrails. *Handoffs*: a triage agent routes and the specialist owns the rest of the turn. It also lists code-driven patterns (routing via structured outputs, chaining, evaluator loops, parallel runs) for more predictable cost. — [OpenAI Agents SDK, Multi-agent orchestration](https://openai.github.io/openai-agents-python/multi_agent/)
- CrewAI has *sequential* (the default) and *hierarchical* processes. Hierarchical needs a `manager_llm` or a custom `manager_agent` that delegates and reviews. Delegation is off by default. Agents are defined by role, goal and backstory. — [CrewAI docs, Hierarchical process](https://docs.crewai.com/en/learn/hierarchical-process)
- **Academic evidence on failure.** The MAST study (UC Berkeley, NeurIPS 2025) analysed 1,600+ traces across 7 multi-agent frameworks. It found 14 failure modes in 3 groups: system design issues, inter-agent misalignment, and task verification. ChatDev reached only 33.33% correctness on the authors' ProgramDev benchmark. Fixes need structural redesign, not just prompt tweaks. — [Cemri et al., Why Do Multi-Agent LLM Systems Fail? (arXiv 2503.13657)](https://arxiv.org/abs/2503.13657v3)

### Inferences
- Patterns that fit this user:
  - **Lemma QA and critique:** parallel "sectioning" panels of read-only critics, each with one lens. This is what they already have.
  - **Development:** a single main session that builds, then one fresh read-only reviewer (evaluator-optimizer) checks the diff against a spec.
  - **Cross-branch requests:** simple routing.
- Patterns to avoid: parallel *builders* on the same feature, and long chains of agents passing summaries to each other.
- Measuring cost: "noise" is a measurable cost. Every critic report is something the human must read. A panel earns its place only if its findings change decisions. `/usage` shows which subagent types are worth their tokens ([Best practices](https://code.claude.com/docs/en/best-practices)).

### Gaps
- I found no controlled study comparing a critic panel with a single reviewer on design or QA work specifically. The evidence for panels is indirect: Anthropic's "voting" pattern, and the fresh-perspective review advice.

## 2. How deep should agent hierarchies go? When is a "manager" agent useful vs a human or a single coordinator?

### Takeaway
Keep it to two levels: the human (or one main Claude session acting as coordinator) over single-purpose worker agents. Claude Code allows nesting up to three layers. Anthropic's own documented systems still use one lead and flat workers, and Claude Code subagents cannot talk to each other. A "manager" agent is justified only when it does real decomposition and synthesis over many parallel workers, as in the research system. For a one-person OS, the human should be the cross-branch manager, and one coordinator session per branch is enough.

### Cited Findings
- Claude Code subagents can spawn their own subagents up to three layers deep by default, set by `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`. Omitting `Agent` from a subagent's `tools` stops it spawning. The default concurrency limit is 20. — [Claude Code docs, Subagents](https://code.claude.com/docs/en/sub-agents)
- Subagents "can't talk to one another". When coordination between workers is needed, the docs point to *agent teams* instead. — [Claude blog, subagents](https://claude.com/blog/how-and-when-to-use-subagents-in-claude-code)
- *Agent teams* are experimental and disabled by default (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`). A lead session assigns work via a shared task list; teammates are separate sessions that can message each other. The docs list known limits around resumption, task coordination and shutdown, and describe teams as heavier and more expensive than subagents. — [Claude Code docs, Agent teams](https://code.claude.com/docs/en/agent-teams); [Claude blog, subagents](https://claude.com/blog/how-and-when-to-use-subagents-in-claude-code)
- In Anthropic's research system the manager (lead) adds value through explicit scaling rules: about 1 agent with 3–10 tool calls for simple fact-finding, 2–4 subagents for comparisons, 10+ for complex research. Early versions spawned 50 subagents for simple queries, so an unchecked manager over-delegates. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- Vague delegation caused duplicated work. Each subagent needs an objective, an output format, tool and source guidance, and clear boundaries. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- Community guides converge on "orchestrator only plans, delegates and merges; subagents don't talk to each other; each subagent has a single clear objective". These are anecdotal, not settled doctrine. — e.g. [PubNub, best practices for Claude Code subagents](https://www.pubnub.com/blog/best-practices-claude-code-sub-agents/)
- OpenAI frames the manager as "agents as tools": use one when a single agent must own the final answer, combine specialist outputs, or enforce shared guardrails in one place. — [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/multi_agent/)
- MAST lists "inter-agent misalignment" as one of three failure categories. Each extra hand-off layer is another place for it to happen. — [MAST, arXiv 2503.13657](https://arxiv.org/abs/2503.13657v3)

### Inferences
- Recommended shape:
  - Level 0 is the human.
  - Level 1 is one coordinator per branch: the main Claude Code session opened in that branch's folder, guided by its CLAUDE.md.
  - Level 2 is the workers (developer, QA, critics, Instagram drafter, essay coach). Give them no `Agent` tool, so they cannot nest.
- A cross-branch "chief of staff" agent is optional. If one exists, it should only *read* branch status files and compile the dashboard. It should not direct work, because the human already decides priorities across school, app and hobby projects.
- A team manager is not justified for Lemma's QA panel. The main session can spawn the critics in parallel and merge their reports.

### Gaps
- I found no source that measures quality against hierarchy depth for personal-scale systems. The two-level recommendation rests on documented Anthropic architectures and on failure analysis, not on a benchmark.

## 3. How should agent outputs be stored so other agents and the human can find them?

### Takeaway
Use the filesystem as the shared bus. Workers write full outputs to files and return a short summary plus the path. Each project keeps a progress log and a machine-readable status/task file that fresh sessions read first. Git history is the audit trail. Outward-facing items go into a pending, approved and rejected folder structure. Anthropic documents this "artifacts plus lightweight references" approach to avoid a "game of telephone". Its long-running-agent harness uses a progress text file plus a JSON feature list. The sources do not standardize naming or retention, so those conventions below are inferred.

### Cited Findings
- Subagents can write outputs to external storage and pass lightweight references back, which avoids a "game of telephone" that loses fidelity. The lead saves its plan to memory because context beyond 200k tokens is truncated. — [Anthropic, multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)
- **Nov 2025.** In Anthropic's long-running agent harness, an initializer session creates `init.sh`, a `claude-progress.txt` log and a JSON feature list of more than 200 features, all initially failing, with a `passes` field. Later sessions read the progress file, the git log and the feature list, pick one unfinished feature, run a smoke test, work, commit, and update progress. JSON was chosen because models are "less likely to overwrite it inappropriately" than Markdown. Agents may only change the `passes` field. — [Anthropic, Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- The same harness addresses agents declaring victory early (fixed by a feature list and one feature at a time) and environments left undocumented (fixed by git commits, progress notes and a start-of-session test). — [Anthropic, Effective harnesses](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Claude Code reads agent definitions from `.claude/agents/` (project, kept in version control) and `~/.claude/agents/` (all projects). The optional `memory` field (`user`, `project`, `local`) gives a subagent a persistent memory directory, and `project` is the recommended default. Subagent history is resumable by ID or name via `SendMessage`. — [Claude Code docs, Subagents](https://code.claude.com/docs/en/sub-agents)
- Keep CLAUDE.md short. It loads every session, so it should hold only what Claude can't work out from the repo: commands, decisions and deploy steps. Put long procedures in skills, which load only when needed. Write a `SPEC.md`, then build from a fresh session and point reviewers at that spec. — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)
- Approval-queue implementations: the agent writes each draft as a JSON file to `pending/`. Nothing goes out until a reviewer approves it, and rejected drafts move to `rejected/` for audit. — [Nylas CLI guide, build a human-in-the-loop email agent](https://cli.nylas.com/guides/build-human-in-loop-email-agent) (vendor guide; pattern described across several dev.to posts in the same search)
- Personal Claude Code plus Obsidian "life OS" repos use a root `CLAUDE.md`, an inbox capture file or folder, PARA folders (Projects, Areas, Resources, Archive), and agent definitions in a hidden folder. LifeOS-OSS defines 14 specialized agents. The conventions vary by author and aren't standardized. — [LifeOS-OSS (GitHub)](https://github.com/kcwoodfield/LifeOS-OSS); [Claudesidian README](https://cdn.jsdelivr.net/gh/heyitsnoah/claudesidian@main/README.md); [MindStudio, AI second brain with Claude Code and Obsidian](https://www.mindstudio.ai/blog/build-ai-second-brain-claude-code-obsidian)
- An Obsidian dashboard guide warns that frontmatter-driven tables work "only if frontmatter is consistent". — [Blueprint AI-first company, Dataview and dashboards](https://saurav-yirifi.github.io/blueprint-ai-first-company/ai-writing-process/06-obsidian-vault/dataview-and-dashboards)

### Inferences
- Suggested per-branch layout. This is inferred from the sources above; it isn't a documented standard.
  - `STATUS.md`, with fixed YAML frontmatter: `branch`, `state`, `updated`, `waiting_on_me` count, `next`. Alternatively `status.json`.
  - `progress.log`: append-only, one dated line per session.
  - `reports/YYYY-MM-DD_<agent>_<topic>.md`: one file per run, matching the existing "writes one report" agents.
  - `decisions/NNNN-title.md`: short ADR-style records, so they are never re-litigated.
  - `outbox/pending|approved|rejected/`: for anything outward-facing.
- Retention:
  - Keep reports for the latest run plus a monthly `reports/archive/`.
  - Keep `decisions/` forever.
  - Keep rejected outbox items for audit.
  - Let git hold the history rather than duplicating it.
- Every worker prompt should end with "write the full report to path X; return a ≤10-line summary with the path." That is the documented reference-passing approach.
- Use JSON (or strict YAML frontmatter) for anything a script or dashboard parses, and Markdown for prose meant for the human.

### Gaps
- I found no authoritative naming or retention convention for agent reports. The specific file names above are inferences.
- ADR (architecture decision record) practice was not fetched in this session.

## 4. Human-in-the-loop: approval queues for outward-facing actions, checklists, what to auto-approve

### Takeaway
Gate actions that are outward-facing and hard to reverse: posting to Instagram, deploying Lemma to production, emailing, submitting schoolwork. Do it with a draft-then-approve queue that the agent *cannot* bypass. The gate should be enforced by tools, hooks or deny rules rather than a prompt instruction. Everything local and reversible (edits in git, reports, drafts, tests, local builds) can run without approval. Watch queue age so items don't rot, and allow editing, not just approve or reject.

### Cited Findings
- Agents "pause for human feedback at checkpoints or when encountering blockers". Stopping conditions such as maximum iterations keep control, and agents should get ground truth from the environment at each step. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (Dec 2024)
- Claude Code separates *non-deterministic* controls (prompt, CLAUDE.md, skills: "no guarantee") from *deterministic* ones (hooks, deny rules, managed settings: the harness "has to execute this"). Anything that must happen every time belongs in a hook or deny rule. `deny` rules hold in every permission mode, including auto and bypassPermissions. — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)
- Auto mode is "a classifier model judging each action rather than a hard rule". Saying "don't push until I've reviewed" in chat is treated as a block signal but can be lost when the conversation compacts. "Anything that matters belongs in a deny rule." Auto mode's built-in `soft_deny` list includes blocks on force pushes and production deploys. — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)
- A `PreToolUse` hook that exits with code 2 blocks an action, for example edits to a protected folder. A `Stop` hook can refuse to end the turn until a check passes. Keep the enforced set small: "If you ever find yourself at forty of them, most are probably preferences." — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)
- Practitioner email-agent pattern: "A rule that lives in the agent's instructions is a request. A send tool that can only queue for human approval is a control." Drafts folders work as approval queues. — [Nylas CLI guide](https://cli.nylas.com/guides/build-human-in-loop-email-agent); [dev.to, drafts as a human approval gate](https://dev.to/qasim157/drafts-as-a-human-approval-gate-for-agent-email-308k)
- Risks named in the same practitioner set: queue rot (alert on queue *age*, not just depth), approve/reject-only interfaces being too blunt (reviewers need to edit tone or details), and over-gating, which turns the system into "another approval queue". Reserve gates for sensitive or hard-to-reverse actions. — [Zoho AgentInbox, human approval loops](https://www.zoho.com/agentinbox/articles/human-approval-loops-ai-email-agents.html); [AgentMail, human in the loop](https://www.agentmail.to/docs/knowledge-base/human-in-the-loop) (vendor sources)
- Subagent permission prompts from background agents surface in the main session. Plugin subagents ignore `permissionMode` and `hooks` in their frontmatter. — [Claude Code docs, Subagents](https://code.claude.com/docs/en/sub-agents)
- **Verification before "done".** Without a check to run, "looks done" is all Claude has to go on, "that makes you the test suite". The docs recommend tests, a Stop hook, `/code-review` (a fresh subagent that never saw the conversation) and `/verify` (run the app and look). — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)

### Inferences
- Suggested gating table for this user:
  - **Gate (human approves):**
    - Lemma production deploy (`wrangler deploy` to lemma.math-prep.workers.dev).
    - Instagram posts, captions and replies.
    - Any email or DM.
    - Anything submitted to a teacher or school platform.
    - Git push to a shared remote, if one is ever used.
    - Spending money or creating accounts.
  - **Auto-approve:**
    - File edits inside the branch folder (git makes them reversible).
    - Running tests and builds, local preview servers, and QA/critic report writing.
    - Drafting into `outbox/pending/`.
- Enforce the gates with deny rules or `PreToolUse` hooks, for example blocking `wrangler deploy` and Instagram-posting tools in the agent's own settings, so only the human runs them. Don't rely on CLAUDE.md wording alone.
- Each pending item should carry a one-screen checklist: what it is, where it goes, the preview, which reviewer agents passed it, and whether it is reversible. The dashboard then counts pending items and their age.

### Gaps
- I found no source specific to Instagram-management agents. Instagram's API and automation rules weren't researched here; they are out of scope.

## 5. Dashboards: generated status page, Obsidian or Notion, GitHub Projects, kanban, for one person including on a phone

### Takeaway
Practitioners running Claude Code personal OSes mostly use plain-text dashboards: an index or status file Claude reads at session start, a slash command that reports activity and open tasks, or Obsidian views built from consistent frontmatter. For one person on one Windows PC, the lowest-maintenance option is a script or agent that compiles every branch's `STATUS.md` frontmatter and `outbox/pending/` counts into one generated page. That page can be viewed on desktop and, if published or synced, on a phone. Obsidian Dataview or plugin dashboards are a good option if the user already lives in Obsidian, but mobile query support has had reported problems.

### Cited Findings
- In community Claude Code plus Obsidian systems:
  - One project's dashboard is a slash command that reports recent activity and open tasks.
  - Another keeps a live index file that Claude reads first each session, alongside a session-start hook.
  - Obsidian Bases views can be queried for context.
  - These are not standardized; they come from a search summary of READMEs and blogs. — [LifeOS-OSS](https://github.com/kcwoodfield/LifeOS-OSS); [work-buddy (GitHub)](https://github.com/KadenMc/work-buddy); [Claudesidian](https://cdn.jsdelivr.net/gh/heyitsnoah/claudesidian@main/README.md)
- With the Dataview pattern, every Markdown file with YAML frontmatter becomes a row and every field a column, but it works only if frontmatter is consistent. — [Blueprint AI-first company, Dataview and dashboards](https://saurav-yirifi.github.io/blueprint-ai-first-company/ai-writing-process/06-obsidian-vault/dataview-and-dashboards)
- Obsidian plugins offer frontmatter-backed status dashboards with editable status chips. Status Pilot is listed for desktop and mobile; Project Tracker offers kanban and table views and is compatible with Obsidian Sync. — [Status Pilot](https://community.obsidian.md/plugins/status-pilot); [Project Milestone GPT Tracker](https://community.obsidian.md/plugins/project-milestone-gpt-tracker); [Project Tracker](https://community.obsidian.md/plugins/project-tracker)
- **Older (2022).** A forum thread reports Dataview and Tasks queries not populating on mobile, while others said it worked. Treat this as possibly outdated. — [Obsidian forum](https://forum.obsidian.md/t/dataview-and-tasks-queries-dont-work-on-mobile-app/39776)
- A host-side tool can pull GitHub issues into Obsidian as notes plus a Dataview summary and kanban. It isn't a mobile plugin. — [Dashboard Sync (GitHub to Obsidian)](https://peleke.github.io/openclaw-sandbox/configuration/dashboard-sync)
- Claude Code can work with external trackers through their CLIs, for example `gh` for pull requests and review comments. — [Claude Code docs, Best practices](https://code.claude.com/docs/en/best-practices)

### Inferences
- Recommended approach: one generated `DASHBOARD.md` or HTML page at the OS root, rebuilt by a script or a `/status` skill. For each branch it shows:
  - branch state and the last update date;
  - the count and age of items in `outbox/pending/`;
  - the latest report per agent, with links;
  - the next action.
- The page has no server and lives on one PC. The user already deploys to Cloudflare Workers, so a private or authenticated page could serve phone viewing. Syncing the folder to a phone-readable Markdown app is another option.
- Two possible add-ons:
  - **GitHub Projects or Issues:** worth adding only for code branches that already live on GitHub. It brings a mobile app, but splits status across two places.
  - **Notion:** it would add a second system to keep in sync. I found no evidence that it beats plain files for a single Claude Code user.
- Whatever the view, the source of truth should be the per-branch status files, so any dashboard is disposable and regenerable.

### Gaps
- I did not fetch first-party docs for GitHub Projects mobile, Notion, or Obsidian Sync pricing and features, so those comparisons are unsourced here.
- I found no practitioner survey of what single-person agent-OS users choose for phone dashboards. The evidence is anecdotal READMEs.

## 6. School branch: coaching rather than writing (Khanmigo-style design) and academic-integrity expectations

### Takeaway
Khan Academy's tutor and Writing Coach are designed never to do the work for the student. The Writing Coach gives feedback one category at a time and asks guiding questions. Teachers and parents can see drafts, the AI feedback, the chat history and revision data. Research and reviews show that prompt-only "don't give the answer" rules leak under pressure. Robust designs add a separate check (a supervisor or judge) and visible logs. Schools increasingly label permitted AI use per assignment with scales like the AI Assessment Scale (AIAS), and AI detectors are unreliable. A student-built essay coach should therefore keep a transparent log and match each assignment's stated AI level.

### Cited Findings
- **Khan Academy's 7-step prompt-engineering approach** (Oct 2023, updated Mar 2025):
  1. Define the ideal tutor relationship.
  2. Ground prompts in learning science (meet students where they are, immediate feedback, self-explanation).
  3. Use course and learner data.
  4. Craft the interaction (redirect off-topic, stop inappropriate chats and alert parents and teachers).
  5. Test with personas.
  6. Prioritize safety.
  7. Iterate on feedback.

  The page itself does not name a "Socratic" or answer-withholding policy. — [Khan Academy blog, 7-step approach](https://blog.khanacademy.org/khan-academys-7-step-approach-to-prompt-engineering-for-khanmigo)
- Writing Coach "won't write the essay for the student" and won't tell students exactly what to write. It guides revisions one feedback category at a time; category lists differ across help pages and were redesigned to match standard rubrics. Teachers or parents can view the initial draft, the AI feedback, the chat history and the final draft. The teacher dashboard shows time spent, word count, revision data and originality flags. — [Khan Academy support/blog via search](https://blog.khanacademy.org/khanmigo-ai-writing-coach); [Making essay practice easier with Writing Coach](https://blog.khanacademy.org/making-essay-practice-easier-and-feedback-better-with-writing-coach); [Introducing the Academic Essay Feedback tool](https://blog.khanacademy.org/new-essay-feedback-tool/) (Khan Academy's own materials, not independently verified)
- Kristen DiCerbo (Khan Academy) reports that a simple "Socratic tutor, don't give answers" instruction changed model behaviour, but outputs varied run to run, so the team built evaluation systems. Common Sense Media found persistent prompting often got Khanmigo to give fuller answers than intended. — [Edutopia, AI tutors that work with guardrails](https://www.edutopia.org/article/ai-tutors-work-guardrails/); [Common Sense Media, Khanmigo rating](https://www.commonsensemedia.org/ai-ratings/khanmigo)
- **Aug 2026.** A supervisor architecture for a Socratic tutor uses several layers:
  - a non-LLM policy core that caps help per turn on an 8-step "help ladder";
  - a deterministic detector that strips solution code;
  - a separate LLM judge that checks risky replies against an answer-withholding contract;
  - tuning with scripted student personas.

  Fixes exposed an "over-help ladder" of failures: blatant leaks, then naming the exact bug, then over-citing facts. The system reached full compliance on its four acceptance criteria. This is a single-author preprint. — [Pisan, arXiv 2608.12292](https://arxiv.org/abs/2608.12292)
- Outcomes are contested. A large study of Khan's math program found modest gains with no added benefit from the AI, and low engagement. Sal Khan responded that the tutor behaved as designed for students who engaged. — [KQED MindShift](https://www.kqed.org/mindshift/66662/students-didnt-get-answers-from-khanmigo-they-didnt-want-its-questions-either); [Sal Khan note](https://blog.khanacademy.org/khanmigos-first-chapter-changed-how-i-think-about-ai-a-note-from-sal-khan/)
- The AI Assessment Scale runs five levels from "No AI" to "AI Exploration". The updated version dropped the original traffic-light colours for a neutral palette to avoid implied hierarchies. It is not meant as a punitive "catching" tool. A school-focused article proposes a simpler three-level model for younger students. — [Perkins/Furze et al., AIAS update (arXiv 2412.09029)](https://export.arxiv.org/pdf/2412.09029); [TIE Online, responsible generative AI use in schools](https://www.tieonline.com/article/7594/promoting-responsible-generative-ai-use-in-schools); [CU Boulder, AI Assessment Scale](https://www.colorado.edu/center/teaching-learning/teaching-technology-ai/teaching-ai/ai-assessment/ai-assessment-scale)
- **July 2026.** Many schools are still deciding whether and how to allow AI. One study of 14 AI-detection tools found false-positive rates up to 50% and false-negative rates up to 100%, depending on the tool. — [Fortune, school AI policy and detection tools](https://fortune.com/2026/07/16/school-ai-policy-detection-tools-failing/)

### Inferences
- **Essay coach design:**
  - Read-only on the student's draft. It writes feedback to a separate file and never edits the essay.
  - Feedback goes one rubric category at a time, as questions and observations, never replacement sentences.
  - A help-level cap per assignment, taken from the teacher's stated AI level (e.g. AIAS 1–5).
  - Optionally, a second "integrity checker" agent that flags any coach reply containing ready-to-paste prose. This mirrors the supervisor/judge layer.
- **Study helper design:** hint-ladder behaviour, where it asks for the student's attempt first and reveals more only step by step. Lemma's existing retry-then-reveal flow fits this naturally.
- **Logging:** keep a session log per assignment (draft versions plus coach feedback). The student can then show their process if asked, the same visibility Khanmigo gives teachers. This matters because detectors are unreliable.
- **Gating:** the school branch's only outward-facing action, submission, should always be done by the human. It needs no automation.

### Gaps
- The user's own school's AI policy is unknown. The coach should be configured from that policy or the teacher's per-assignment instructions, not from general norms.
- I didn't find independent evaluations of Khanmigo Writing Coach's "no ghostwriting" behaviour; the sources are Khan Academy's own.
- I didn't fetch OpenAI's "study mode" or Anthropic's "learning mode" docs, so the comparison with other vendors' coaching designs is missing.
- Self-preference bias is a related point for "who checks whom". LLM judges rate their own outputs higher: [NeurIPS 2024](https://neurips.cc/virtual/2024/oral/97998). Newer 2026 work argues much of this is measurement artifact or uncertainty: [EMNLP 2026 Findings](https://aclanthology.org/2026.findings-emnlp.1571.pdf). Safeguards are fresh-context reviewers, a different model where possible, and human spot checks. How large the effect is remains contested.
