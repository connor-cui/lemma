# Runbook: takedown (content and links)

Blueprint §5.7, risks R-L2 and R-L7. **Target: under 4 hours from notice to removal.** Before R1 this runbook must be dry-run end to end, timed, and the result logged at the bottom of this file.

The M1 build has no production deployment yet. The steps below use `pnpm deploy:preview`. When production exists, use its deploy command in step 5 and keep everything else the same.

## 0. When a notice arrives

1. Write down the time the notice arrived (the 4-hour clock starts then), who sent it, and exactly what they want removed: a problem, a diagram, a solution, an exam page, or links to a site.
2. Don't argue the merits first. Remove, then discuss. Removing something we had the right to show costs little; leaving up something we didn't have the right to show is the risk this runbook exists for.
3. If the notice is a DMCA notice or comes from a lawyer, forward it to counsel at the same time (decision D3). Still remove within the target.

## 1. Pick the switch

| What they object to | Switch | Where |
|---|---|---|
| One of our original problems (Tier O): its text, figure, hint or solution | Withdraw the problem | `content/problems/o-NNNN.yaml` |
| Everything covered by one rights grant (for example a future MAA grant, Tier M) | Revoke the grant, and withdraw every problem that uses it | `content/rights/grants.yaml`, then the problems |
| Links to AoPS pages | Link kill switch: `aops_enabled: false` | `content/links.yaml` |
| Links to LIVE pages | Link kill switch: `live_enabled: false` | `content/links.yaml` |
| One exam's links only | `links.enabled: false` on that exam | `content/exams/<exam_id>.yaml` |
| An exam's metadata page (Tier B: title, key, our tags) | Escalate: decide with counsel. The page holds facts only, so the default is to keep it and remove any wording they point to. | `content/exams/<exam_id>.yaml` |

`content/` is the private content repo (`CONTENT_DIR`). In this repo the same files live under `fixtures/content/` and are for testing only.

## 2. Make the change

**Withdraw an original.** In the problem's YAML set both fields:

```yaml
status: withdrawn
published: false
```

Don't delete the file and don't renumber anything: the problem's `problem_idx` stays reserved so students' saved history still lines up (append-only IDs, §12.1). The publish gate skips the problem, its page `/p/o-NNNN` is no longer built, its key and solution leave the Worker bundle, and the build clears `public/d/` and rewrites it, so its diagram file goes too.

**Revoke a grant.** In `rights/grants.yaml`, set `revoked_at` to today's date (`YYYY-MM-DD`). Then withdraw every problem that names that grant, as above. Any problem left `published: true` under a revoked grant fails check C12 and **the build stops**. That is deliberate: the build fails closed, so nothing goes out under a revoked grant. (From Phase 8, Tier M problems will fall back to Tier B automatically; in M1 you withdraw them by hand.)

**Kill links.** In `links.yaml` set `aops_enabled: false` or `live_enabled: false`. The next build removes those links from every exam page, every solution-link list and the generated data. Nothing else changes.

## 3. Build and check

```bash
pnpm build
```

The build must finish with `content:build OK` and the AT-M1-03 static scan clean. Then confirm the item is gone from the build output, for example:

```bash
grep -rl "o-0004" apps/web/dist/client
```

```bash
grep -rl "artofproblemsolving.com" apps/web/dist/client
```

The first should print nothing for a withdrawn problem. The second should print nothing after the AoPS kill switch (do the same with LIVE's host for `live_enabled`).

## 4. Run the tests that guard this

```bash
pnpm test
```

```bash
pnpm e2e
```

If a test fails only because it expected the removed item, deploy anyway (step 5) and fix the test afterwards. The removal comes first.

## 5. Deploy

```bash
pnpm deploy:preview
```

## 6. Confirm on the live site

1. Open the removed page's URL: it should be a 404. For links, open the exam page and check the links are gone.
2. Note the time. If more than 4 hours have passed since step 0, note why.
3. Reply to the sender: what was removed, and when.

## 7. What stays cached, and for how long

- **HTML pages:** `max-age=300, stale-while-revalidate=86400` (`apps/web/public/_headers`). A browser that already has the page may show the old copy once more, then fetches the new one. Within about 5 minutes, every new visit gets the updated page.
- **Diagrams (`/d/<sha256>.svg`) and the bank index (`/idx/v<hash>/`)** are `immutable`. After the deploy the server no longer has them (404), but a device that already downloaded one keeps its own copy. We can't reach into a student's device cache; that copy isn't served by us.
- **Service worker:** HTML is network-first, so an online visit gets the new page. Each cache is named after the release, and a new release deletes the old caches when its service worker activates. When a page answers 404 or 410 online, the service worker also drops its cached copy. A device that stays offline the whole time keeps its old copy until it next comes online; that is the one gap, and it closes on the student's next online visit to any page (the new release's worker clears the old cache). Diagrams cached on first use go with the old release's cache in the same way.
- **Check after deploy:** in a browser that had visited the removed page, go online, reload any page, then go offline and open the removed URL. It should show the offline page, not the problem. (Round-B finding GRD-B-04; covered by `e2e/round-b.spec.ts`, "takedown and offline".)
- **Answer keys and solutions** live only in the Worker bundle and change at deploy, with no cache.

## 8. Afterwards

- Commit the content change to the content repo with the notice reference in the message.
- Log the case in the dry-run log below (or a private notices log, if it names people).
- If the takedown came from a rights holder, review whether other items rely on the same basis.

## Dry-run log

| Date | Who | Switch tested | Notice → live removal | Notes |
|---|---|---|---|---|
| | | | | |
