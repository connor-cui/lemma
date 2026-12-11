# Lemma's Instagram pipeline

Everything runs in the cloud. No home PC needed.

1. **Draft** (Claude, in a cloud session): renders posts into `social/queue/<date>-<slug>/` on a
   `claude/*` branch and opens a pull request. See `social/scripts/README.md`.
2. **Approve** (the owner): merge that pull request. Merging is the approval.
3. **Publish** (GitHub Actions, no Claude): `.github/workflows/instagram-publish.yml` runs every
   hour. It publishes each post on the default branch once its `scheduled` time has passed, then
   moves the folder to `social/published/`.

## The approval rule

The publisher only posts a folder in `social/queue/` on the default branch (`m1-walking-skeleton`)
when the last commit that touched that folder came from a **merged pull request from a `claude/*`
branch**. It checks this through the GitHub API on every run. A folder that was committed or edited
directly on the default branch is skipped with a warning. To approve a direct edit, make it on the
PR's branch before merging, or open a new `claude/*` PR.

Other controls:
- `"status": "hold"` in `post.json` keeps a merged post from publishing until you change it.
- `"scheduled"` in `post.json` (ISO time with offset) is the earliest it goes out. The workflow
  runs a few minutes past each hour and posts at most one post per run.
- To stop everything: GitHub > Actions > Instagram publish > `...` > **Disable workflow**.

## Approving from the GitHub mobile app

1. Open the **GitHub** app. Tap **Pull requests** (on Home), then the PR named like
   "Instagram: week of ...".
2. Tap **Files changed**. Check each post:
   - `post.jpg`, `slide-N.jpg` and `cover.jpg` show as images. Read every slide.
   - `caption.txt` and `pinned_comment.txt`: the caption must not give away the answer. The
     pinned comment holds the answer.
   - `post.json`: check the `scheduled` date and time.
   - `reel.mp4` doesn't preview in the diff. Tap the file, then `...` > **View file** to play it
     (or open the PR on github.com in a browser).
3. To change something, leave a comment on the PR and ask Claude to fix it on the same branch.
   To drop one post, ask for its folder to be removed from the PR.
4. When it all looks right, go back to the **Conversation** tab, tap **Merge pull request**, then
   **Confirm merge**.

After a post goes out, the run summary (Actions > Instagram publish > the run) links to it. It also
reminds you to **pin the answer comment by hand**: open the post in Instagram, tap the comment,
then tap **Pin**. The API can post the comment but can't pin it.

## Media is rendered inside the pull request
A plan PR can hold just the words: `post.json` (with a `"render"` spec: problem, answer letter,
hook, and steps for a carousel), `caption.txt` and `pinned_comment.txt`. When the PR opens, the
"Instagram render (PR)" workflow (`instagram-render-pr.yml`) renders each reel or carousel from the
live site (`social/scripts/render-due.mjs`) and commits it to the PR branch as "Render: <posts>".
Give it a few minutes, then open the videos in the PR's Files tab and merge to approve, as before.
If a render fails, the workflow fails and GitHub emails you; don't merge until the media is there.
To re-run it by hand: Actions > Instagram render (PR) > Run workflow, with the branch name.

## Post-time emails
When an approved post comes due, you get an email with the media, caption, pinned comment, sound
and steps, so you can post or pin from your phone.
- **Posts you make by hand** (`"status": "hold"`, and carousels until JPEG hosting is set up): the
  email arrives about an hour before the scheduled time, once (`social/notified.json` records it).
- **Reels the API posts**: an email right after, with the link and the comment to pin.

How it's delivered:
- **Default, no setup:** a GitHub issue assigned to you, which GitHub emails to your GitHub email
  address. Media are links (open them on your phone while signed in to GitHub). Close the issue
  once the post is up.
- **Real email with the video attached (optional):** turn on 2-Step Verification on the Gmail
  account, create an app password (Google Account > Security > App passwords), then add repo secrets
  `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` (and `NOTIFY_EMAIL` to send somewhere else).
- To check delivery: Actions > Instagram publish > Run workflow > tick **test_email**. It sends one
  "[TEST]" email for the next queued post and posts nothing.

## Folders

- `queue/` drafts and approved posts waiting for their time.
- `published/` posts that went out, with `media_id`, `permalink` and `published_at` in `post.json`.
- `scripts/` renderers (images, carousels, reels). `publish/` the publisher.
- `SETUP-META.md` one-time Meta app, token and GitHub secrets setup.

## Testing the publisher

```sh
DRY_RUN=1 PUBLISH_NOW=2026-12-31T00:00:00Z MAX_POSTS_PER_RUN=10 node social/publish/publish.mjs
```

This prints exactly what would be posted (files, caption, comment, API calls) and changes nothing.
`PUBLISH_NOW` pretends it is that time, so future posts count as due. In GitHub you can also run
the workflow by hand with **Dry run** ticked.
