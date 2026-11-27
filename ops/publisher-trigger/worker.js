// Lemma publisher trigger: a tiny Cloudflare Worker with a cron trigger that starts the
// "Instagram publish" GitHub workflow every hour. GitHub's own `schedule:` runs only every
// 7-10 hours on this quiet repo, so posts and post-time emails were going out late.
//
// It does one thing: POST .../actions/workflows/instagram-publish.yml/dispatches. It has no
// URL anyone can call (no fetch handler) and holds one secret, GH_DISPATCH_TOKEN: a fine-grained
// GitHub token limited to connor-cui/lemma with "Actions: read and write". Approval rules are
// unchanged: the workflow still posts only folders merged through a claude/* pull request.

const REPO = 'connor-cui/lemma';
const WORKFLOW = 'instagram-publish.yml';
const BRANCH = 'm1-walking-skeleton';

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(dispatch(env));
  },
};

async function dispatch(env) {
  const token = env.GH_DISPATCH_TOKEN;
  if (!token) {
    console.error('GH_DISPATCH_TOKEN is not set; run: wrangler secret put GH_DISPATCH_TOKEN');
    return;
  }
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'lemma-publisher-trigger',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ref: BRANCH }),
  });
  if (res.status === 204) console.log('Started the Instagram publish workflow.');
  else console.error(`Dispatch failed: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
}
