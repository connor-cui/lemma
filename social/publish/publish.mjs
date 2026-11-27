// Publishes approved, due posts from social/queue/ to Instagram (Instagram API with Instagram Login,
// graph.instagram.com). Runs in GitHub Actions (.github/workflows/instagram-publish.yml); no Claude,
// no npm dependencies (Node 24 built-ins only).
//
// A post is published when all of these hold:
//   - its folder is social/queue/<name>/ on the default branch (the script refuses any other branch);
//   - the last commit that touched the folder came from a merged pull request from a claude/* branch
//     into the default branch (merging that PR is the owner's approval; see social/README.md);
//   - post.json "scheduled" is in the past and "status" is not "published" or "hold".
// After publishing it comments pinned_comment.txt from the account (pin it by hand: no API), writes
// media id, permalink and time into post.json with status "published", moves the folder to
// social/published/ and commits that back (GITHUB_TOKEN, contents: write).
//
// Env:
//   IG_ACCESS_TOKEN, IG_USER_ID     required to publish; when absent the run exits green with a notice
//   IG_API_VERSION                  Graph API version (default v24.0)
//   IG_API_HOST                     force graph.instagram.com or graph.facebook.com (default: detect)
//   CHECK_TOKEN=1                   only check the token with one read-only call, then exit
//   MEDIA_BASE_URL                  public base URL for JPEGs (images, carousels, reel covers)
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
//                                   when all set, JPEGs are uploaded to R2 at ig/<name>/<file> first,
//                                   served as MEDIA_BASE_URL/ig/<name>/<file>
//   DRY_RUN=1                       print exactly what would be published; call nothing, change nothing
//   PUBLISH_NOW=<ISO time>          pretend it is this time (for dry runs against future posts)
//   MAX_POSTS_PER_RUN               default 1 (the workflow runs hourly)
//   ONLY=<folder name>              consider only this post
//   REQUIRE_PR=0                    skip the merged-PR check (never set this in the workflow)
//
// Post-time email (owner's rule): when an approved post comes due, the owner gets everything needed
// to post it: media, caption, pinned comment, sound and steps.
//   - Posts the API can't publish (status "hold", or images/carousels with no JPEG hosting) are
//     "manual": the email goes out up to NOTIFY_LEAD_MINUTES (default 60) before the scheduled time,
//     once; social/notified.json records it.
//   - Posts the API publishes get an email right after, with the link and the comment to pin.
//   Delivery: with GMAIL_ADDRESS + GMAIL_APP_PASSWORD, a real email (media attached) via Gmail SMTP to
//   NOTIFY_EMAIL (default GMAIL_ADDRESS). Without them, a GitHub issue assigned to the repo owner,
//   which GitHub emails to them (media as links).
//   TEST_EMAIL=1                    send one "[TEST]" email for the next queued post, then exit

import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE = join(ROOT, 'social', 'queue');
const PUBLISHED = join(ROOT, 'social', 'published');
const E = process.env;
const DRY = E.DRY_RUN === '1' || E.DRY_RUN === 'true';
const CI = E.GITHUB_ACTIONS === 'true';
const NOW = E.PUBLISH_NOW ? new Date(E.PUBLISH_NOW) : new Date();
const MAX = Number(E.MAX_POSTS_PER_RUN || 1);
// Host depends on the token: Instagram-Login tokens (IG...) use graph.instagram.com; Unified-login /
// Facebook Login for Business tokens (EAA..., incl. system-user tokens that never expire) use
// graph.facebook.com. pickHost() checks which one accepts the token; IG_API_HOST forces one.
const VER = E.IG_API_VERSION || 'v24.0';
let API = `https://graph.instagram.com/${VER}`;
const CHECK = E.CHECK_TOKEN === '1' || E.CHECK_TOKEN === 'true';
const PREFIX = E.APPROVAL_BRANCH_PREFIX || 'claude/';
const TOKEN = E.IG_ACCESS_TOKEN;
const IG_USER = E.IG_USER_ID;
const BASE = (E.MEDIA_BASE_URL || '').replace(/\/$/, '');
const R2 = E.R2_ACCOUNT_ID && E.R2_ACCESS_KEY_ID && E.R2_SECRET_ACCESS_KEY && E.R2_BUCKET;
const TEST_EMAIL = E.TEST_EMAIL === '1' || E.TEST_EMAIL === 'true';
const LEAD_MS = Number(E.NOTIFY_LEAD_MINUTES ?? 60) * 60_000;
const NOTIFIED = join(ROOT, 'social', 'notified.json');
const summary = [];

const log = (...a) => console.log(...a);
const notice = (m) => {
  log(CI ? `::notice::${m}` : `NOTICE: ${m}`);
  summary.push(`- ${m}`);
};
const warn = (m) => {
  log(CI ? `::warning::${m}` : `WARNING: ${m}`);
  summary.push(`- **Warning:** ${m}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const kb = (f) => Math.round(statSync(f).size / 1024);

function writeSummary() {
  if (E.GITHUB_STEP_SUMMARY && summary.length)
    appendFileSync(E.GITHUB_STEP_SUMMARY, `## Instagram publish\n\n${summary.join('\n')}\n`);
}

// ---------- Graph API ----------

async function graph(method, path, params = {}) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const u = method === 'GET' ? `${API}${path}?${body}` : `${API}${path}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(u, method === 'GET' ? {} : { method, body });
    const j = await res.json().catch(() => ({}));
    if (res.ok && !j.error) return j;
    const err = j.error || {};
    // Rate limits / transient errors: back off and retry a few times.
    const transient =
      res.status >= 500 ||
      res.status === 429 ||
      [1, 2, 4, 17, 32, 613].includes(err.code) ||
      err.is_transient;
    if (transient && attempt < 4) {
      log(`  ${method} ${path}: ${err.message || res.status}; retrying in ${30 * attempt}s`);
      await sleep(30_000 * attempt);
      continue;
    }
    throw new Error(
      `${method} ${path}: HTTP ${res.status} ${err.code ?? ''} ${err.error_user_msg || err.message || JSON.stringify(j)}`,
    );
  }
}

/** Finds the Graph host that accepts TOKEN for IG_USER (read-only GET); sets API; returns the username. */
async function pickHost() {
  const preferred = TOKEN.startsWith('IG') ? 'graph.instagram.com' : 'graph.facebook.com';
  const hosts = E.IG_API_HOST
    ? [E.IG_API_HOST]
    : [preferred, preferred === 'graph.facebook.com' ? 'graph.instagram.com' : 'graph.facebook.com'];
  const errors = [];
  for (const h of hosts) {
    const q = new URLSearchParams({ fields: 'username', access_token: TOKEN });
    const res = await fetch(`https://${h}/${VER}/${IG_USER}?${q}`);
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.username) {
      API = `https://${h}/${VER}`;
      log(`Token accepted by ${h} for @${j.username}.`);
      return j.username;
    }
    errors.push(`${h}: HTTP ${res.status} ${j.error?.message || ''}`.trim());
  }
  throw new Error(`no Graph host accepted the token for IG_USER_ID: ${errors.join(' | ')}`);
}

async function waitFinished(id, label) {
  // Videos can take minutes; images are usually ready at once. Poll gently (each poll is one call
  // against the ~200 calls/hour budget).
  for (let i = 0; i < 60; i++) {
    const s = await graph('GET', `/${id}`, { fields: 'status_code,status' });
    if (s.status_code === 'FINISHED') return;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED')
      throw new Error(`${label} container ${id}: ${s.status_code} ${s.status || ''}`);
    await sleep(i < 6 ? 5_000 : 15_000);
  }
  throw new Error(`${label} container ${id} not FINISHED after ~14 minutes`);
}

async function createContainer(params, label) {
  try {
    return await graph('POST', `/${IG_USER}/media`, params);
  } catch (e) {
    if (params.alt_text && /alt_text/i.test(e.message)) {
      warn(`${label}: alt_text refused by the API (${e.message}); retrying without it`);
      const { alt_text, ...rest } = params;
      return graph('POST', `/${IG_USER}/media`, rest);
    }
    throw e;
  }
}

// ---------- public JPEG URLs (R2 upload, or files already hosted at MEDIA_BASE_URL) ----------

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const hmac = (k, s) => createHmac('sha256', k).update(s).digest();

async function r2Put(key, file, type) {
  const host = `${E.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const path = `/${E.R2_BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const body = readFileSync(file);
  const amzDate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = amzDate.slice(0, 8);
  const hash = sha256(body);
  const headers = { host, 'content-type': type, 'x-amz-content-sha256': hash, 'x-amz-date': amzDate };
  const names = Object.keys(headers).sort();
  const canon = ['PUT', path, '', ...names.map((h) => `${h}:${headers[h]}`), '', names.join(';'), hash].join(
    '\n',
  );
  const scope = `${day}/auto/s3/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canon)].join('\n');
  let k = hmac(`AWS4${E.R2_SECRET_ACCESS_KEY}`, day);
  for (const p of ['auto', 's3', 'aws4_request']) k = hmac(k, p);
  const sig = createHmac('sha256', k).update(toSign).digest('hex');
  const auth = `AWS4-HMAC-SHA256 Credential=${E.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}`;
  const { host: _h, ...send } = headers;
  const res = await fetch(`https://${host}${path}`, {
    method: 'PUT',
    headers: { ...send, Authorization: auth },
    body,
  });
  if (!res.ok) throw new Error(`R2 upload ${key}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
}

// Returns public URLs for the files, or null when there is no way to host them.
async function publicUrls(name, dir, files) {
  if (!BASE) return null;
  const urls = files.map((f) => `${BASE}/ig/${name}/${f}`);
  if (DRY) return urls;
  if (R2) for (const f of files) await r2Put(`ig/${name}/${f}`, join(dir, f), 'image/jpeg');
  for (const u of urls) {
    const res = await fetch(u, { method: 'HEAD' });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.startsWith('image/jpeg'))
      throw new Error(`${u} is not a public JPEG (HTTP ${res.status}, ${type || 'no type'})`);
  }
  return urls;
}

// ---------- approval: merged PR from a claude/* branch ----------

let defaultBranch;
async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${E.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${path}: HTTP ${res.status}`);
  return res.json();
}
async function ghPost(path, data) {
  const res = await fetch(`https://api.github.com${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${E.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`GitHub API POST ${path}: HTTP ${res.status} ${j.message || ''}`);
  return j;
}

async function approval(name) {
  if (E.REQUIRE_PR === '0') return { ok: true, why: 'REQUIRE_PR=0 (check skipped)' };
  let sha = '';
  try {
    sha = git('log', '-1', '--format=%H', '--', `social/queue/${name}`);
  } catch {}
  if (!sha) return { ok: false, why: 'folder is not committed' };
  if (!E.GITHUB_TOKEN || !E.GITHUB_REPOSITORY)
    return { ok: DRY, why: `last commit ${sha.slice(0, 7)}; PR not checked (no GITHUB_TOKEN)` };
  const prs = await gh(`/repos/${E.GITHUB_REPOSITORY}/commits/${sha}/pulls`);
  const pr = prs.find((p) => p.merged_at && p.base.ref === defaultBranch && p.head.ref.startsWith(PREFIX));
  if (!pr)
    return {
      ok: false,
      why: `last change (${sha.slice(0, 7)}) did not come from a merged ${PREFIX}* pull request`,
    };
  return { ok: true, why: `approved in PR #${pr.number} (${pr.head.ref}), merged ${pr.merged_at}` };
}

// ---------- the queue ----------

function readPost(name) {
  const dir = join(QUEUE, name);
  const meta = JSON.parse(readFileSync(join(dir, 'post.json'), 'utf8'));
  const caption = existsSync(join(dir, 'caption.txt'))
    ? readFileSync(join(dir, 'caption.txt'), 'utf8').trim()
    : '';
  const cfile = join(dir, meta.pinned_comment || 'pinned_comment.txt');
  const comment = existsSync(cfile) ? readFileSync(cfile, 'utf8').trim() : '';
  const kind =
    meta.video || meta.type === 'reel' ? 'REELS' : (meta.slides?.length ?? 0) > 1 ? 'CAROUSEL' : 'IMAGE';
  const files =
    kind === 'REELS'
      ? [meta.video || 'reel.mp4']
      : kind === 'CAROUSEL'
        ? meta.slides
        : [meta.image || 'post.jpg'];
  const problems = [];
  if (!meta.scheduled || Number.isNaN(Date.parse(meta.scheduled)))
    problems.push('post.json has no valid scheduled time');
  if (!caption) problems.push('caption.txt is missing or empty');
  if (caption.length > 2200) problems.push(`caption is ${caption.length} characters (max 2,200)`);
  if (comment.length > 2200) problems.push(`pinned comment is ${comment.length} characters (max 2,200)`);
  if ((caption.match(/#\w+/g) || []).length > 30) problems.push('more than 30 hashtags');
  if (kind === 'CAROUSEL' && files.length > 10)
    problems.push(`carousel has ${files.length} slides (API max 10)`);
  for (const f of files) {
    const p = join(dir, f);
    if (!existsSync(p)) problems.push(`${f} is missing`);
    else if (/\.jpe?g$/i.test(f) && statSync(p).size > 8 * 1048576) problems.push(`${f} is over 8 MB`);
  }
  const cover =
    kind === 'REELS' && existsSync(join(dir, meta.cover || 'cover.jpg')) ? meta.cover || 'cover.jpg' : null;
  return { name, dir, meta, caption, comment, kind, files, cover, problems };
}

async function publish(post) {
  const { name, dir, meta, caption, kind, files, cover } = post;
  let containerId;
  if (kind === 'REELS') {
    let coverUrl = null;
    try {
      coverUrl = cover ? (await publicUrls(name, dir, [cover]))?.[0] : null;
    } catch (e) {
      warn(`${name}: cover.jpg not reachable (${e.message}); using the frame at 0.5 s instead`);
    }
    const c = await createContainer(
      {
        media_type: 'REELS',
        upload_type: 'resumable',
        caption,
        share_to_feed: 'true',
        ...(coverUrl ? { cover_url: coverUrl } : { thumb_offset: '500' }), // cover.jpg is the frame at 0.5 s
      },
      name,
    );
    const video = readFileSync(join(dir, files[0]));
    const uri = c.uri || `https://rupload.facebook.com/ig-api-upload/${E.IG_API_VERSION || 'v24.0'}/${c.id}`;
    const up = await fetch(uri, {
      method: 'POST',
      headers: { Authorization: `OAuth ${TOKEN}`, offset: '0', file_size: String(video.length) },
      body: video,
    });
    const uj = await up.json().catch(() => ({}));
    if (!up.ok || uj.success === false)
      throw new Error(`video upload: HTTP ${up.status} ${JSON.stringify(uj).slice(0, 300)}`);
    log(`  uploaded ${files[0]} (${Math.round(video.length / 1024)} KB) to container ${c.id}`);
    containerId = c.id;
  } else {
    const urls = await publicUrls(name, dir, files);
    if (!urls)
      return {
        skipped:
          'needs public JPEG URLs: set MEDIA_BASE_URL (and R2_* secrets to upload); see social/SETUP-META.md',
      };
    if (kind === 'IMAGE') {
      containerId = (
        await createContainer(
          { image_url: urls[0], caption, ...(meta.alt_text ? { alt_text: meta.alt_text } : {}) },
          name,
        )
      ).id;
    } else {
      const kids = [];
      for (const [i, u] of urls.entries()) {
        const k = await createContainer(
          {
            image_url: u,
            is_carousel_item: 'true',
            ...(i === 0 && meta.alt_text ? { alt_text: meta.alt_text } : {}),
          },
          `${name} slide ${i + 1}`,
        );
        kids.push(k.id);
      }
      for (const k of kids) await waitFinished(k, `${name} slide`);
      containerId = (
        await createContainer({ media_type: 'CAROUSEL', children: kids.join(','), caption }, name)
      ).id;
    }
  }
  await waitFinished(containerId, name);
  const { id } = await graph('POST', `/${IG_USER}/media_publish`, { creation_id: containerId });
  return { id };
}

function record(post, media, comment) {
  const { name, dir, meta } = post;
  Object.assign(meta, {
    status: 'published',
    published_at: media.timestamp || new Date().toISOString(),
    media_id: media.id,
    permalink: media.permalink,
    ...(comment ? { comment_id: comment.id, comment_pinned: false } : {}),
  });
  writeFileSync(join(dir, 'post.json'), `${JSON.stringify(meta, null, 2)}\n`);
  mkdirSync(PUBLISHED, { recursive: true });
  const dest = join(PUBLISHED, name);
  if (existsSync(dest)) throw new Error(`social/published/${name} already exists`);
  renameSync(dir, dest);
  if (!CI) return;
  git('add', '-A', '--', `social/queue/${name}`, `social/published/${name}`);
  git(
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit',
    '-m',
    `Published ${name} to Instagram\n\n${media.permalink || media.id}`,
  );
  for (let i = 0; i < 3; i++) {
    try {
      git('pull', '--rebase', 'origin', defaultBranch);
      git('push', 'origin', `HEAD:${defaultBranch}`);
      return;
    } catch (e) {
      if (i === 2) throw e;
    }
  }
}

// ---------- post-time email to the owner ----------

const readNotified = () => {
  try {
    return JSON.parse(readFileSync(NOTIFIED, 'utf8'));
  } catch {
    return {};
  }
};
const whenET = (iso) =>
  `${new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })} ET`;
const ascii = (s) => s.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();
const MIME = { mp4: 'video/mp4', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const mimeOf = (f) => MIME[f.split('.').pop().toLowerCase()] || 'application/octet-stream';
const kindWord = (p) =>
  p.kind === 'REELS' ? 'Reel' : p.kind === 'CAROUSEL' ? `Carousel (${p.files.length} slides)` : 'Photo post';

/** Builds the email for a post. mode: "manual" (owner posts it) or "posted" (API already posted it). */
function message(post, mode, { permalink, test, commentPosted = true } = {}) {
  const { meta, caption, comment, name } = post;
  const title = meta.title || name.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/-/g, ' ');
  const sound = meta.music || meta.app_audio_suggestion || '';
  const subject =
    (test ? '[TEST] ' : '') +
    (mode === 'manual'
      ? `Lemma: time to post "${ascii(title)}" (${ascii(whenET(meta.scheduled))})`
      : `Lemma: posted "${ascii(title)}" - pin the answer comment`);
  const L = [];
  if (test) L.push('TEST EMAIL: this checks that post-time emails reach you. Nothing was posted.', '');
  if (mode === 'manual') {
    L.push(
      `Time to post this on @lemma_math_prep.`,
      '',
      `WHAT: ${kindWord(post)}`,
      `WHEN: ${whenET(meta.scheduled)}`,
      `MEDIA: ${post.files.join(', ')} (${post.kind === 'CAROUSEL' ? 'in this order' : 'attached or linked below'})`,
    );
  } else {
    L.push(
      `This posted automatically: ${permalink || '(link in the Instagram app)'}`,
      '',
      !comment
        ? 'Nothing to pin on this one.'
        : commentPosted
          ? 'The answer comment is posted from the account. Pin it: open the post, tap the comment, tap ... then Pin.'
          : 'The answer comment could NOT be posted automatically. Comment it from @lemma_math_prep, then pin it.',
    );
  }
  L.push('', 'CAPTION (copy all of it)', '-----', caption, '-----');
  if (comment)
    L.push(
      '',
      mode === 'manual'
        ? 'PINNED COMMENT (post it from @lemma_math_prep right after, then tap ... > Pin)'
        : commentPosted
          ? 'PINNED COMMENT (already posted; just pin it)'
          : 'PINNED COMMENT (post it, then pin it)',
      '-----',
      comment,
      '-----',
    );
  if (mode === 'manual') {
    if (sound) L.push('', `SOUND: ${sound}`);
    if (meta.alt_text) L.push('', `ALT TEXT (Advanced settings > Accessibility): ${meta.alt_text}`);
    L.push(
      '',
      'HOW TO POST',
      '1. Save the media to your phone.',
      `2. Instagram > + > ${post.kind === 'REELS' ? 'Reel' : 'Post'} > pick ${post.kind === 'CAROUSEL' ? 'all slides, in order' : 'it'}.`,
      `3. ${sound ? 'Add the sound, then paste' : 'Paste'} the caption and Share.`,
      comment ? '4. Comment the pinned comment from the account and pin it.' : '4. Done.',
    );
  }
  return { subject, text: L.join('\n') };
}

async function sendToOwner(post, mode, opts = {}) {
  const { subject, text } = message(post, mode, opts);
  const attach = mode === 'manual' ? post.files.map((f) => join(post.dir, f)) : [];
  if (DRY) {
    log(`\n--- email (${mode}) ---\nSubject: ${subject}\n${text}\nAttachments: ${attach.join(', ') || 'none'}`);
    return 'dry run';
  }
  if (E.GMAIL_ADDRESS && E.GMAIL_APP_PASSWORD) {
    const from = E.GMAIL_ADDRESS;
    const to = E.NOTIFY_EMAIL || from;
    const tmp = join(ROOT, 'social', '.email-body.txt');
    writeFileSync(tmp, text);
    const total = attach.reduce((n, f) => n + statSync(f).size, 0);
    const files = total < 18 * 1048576 ? attach : [];
    const args = ['--silent', '--show-error', '--ssl-reqd', '--url', 'smtps://smtp.gmail.com:465', '-K', '-'];
    args.push('--mail-from', from, '--mail-rcpt', to);
    args.push('-H', `Subject: ${subject}`, '-H', `From: Lemma HQ <${from}>`, '-H', `To: ${to}`);
    args.push('-F', `=<${tmp};type=text/plain; charset=UTF-8;encoder=quoted-printable`);
    for (const f of files) args.push('-F', `=@${f};type=${mimeOf(f)};encoder=base64`);
    try {
      // Password goes in on stdin (-K -), never on the command line.
      execFileSync('curl', args, { input: `user = "${from}:${E.GMAIL_APP_PASSWORD}"\n`, stdio: ['pipe', 'pipe', 'pipe'] });
    } finally {
      try {
        execFileSync('rm', ['-f', tmp]);
      } catch {}
    }
    return `email to ${to}${files.length < attach.length ? ' (media too big to attach)' : ''}`;
  }
  if (!E.GITHUB_TOKEN || !E.GITHUB_REPOSITORY) throw new Error('no GMAIL_* secrets and no GITHUB_TOKEN to send with');
  const repo = E.GITHUB_REPOSITORY;
  const owner = repo.split('/')[0];
  const folder = existsSync(join(QUEUE, post.name)) ? 'queue' : 'published';
  const link = (f) => `https://github.com/${repo}/blob/${defaultBranch}/social/${folder}/${post.name}/${f}?raw=true`;
  const media = attach.length
    ? `\n\n**Media** (open on your phone while signed in to GitHub, then save):\n${post.files
        .map((f, i) => `${i + 1}. [${f}](${link(f)})`)
        .join('\n')}${post.kind === 'REELS' ? '' : `\n\n${post.files.map((f) => `![${f}](${link(f)})`).join(' ')}`}`
    : '';
  const issue = await ghPost(`/repos/${repo}/issues`, {
    title: subject,
    body: `@${owner}\n\n\`\`\`\n${text}\n\`\`\`${media}\n\nClose this issue once it's posted and pinned.`,
    assignees: [owner],
  });
  return `GitHub issue #${issue.number} (emailed to @${owner})`;
}

function saveNotified(all, name, entry) {
  all[name] = entry;
  writeFileSync(NOTIFIED, `${JSON.stringify(all, null, 2)}\n`);
  if (!CI) return;
  git('add', '--', 'social/notified.json');
  git(
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit',
    '-m',
    `Emailed the owner: time to post ${name}`,
  );
  for (let i = 0; i < 3; i++) {
    try {
      git('pull', '--rebase', 'origin', defaultBranch);
      git('push', 'origin', `HEAD:${defaultBranch}`);
      return;
    } catch (e) {
      if (i === 2) throw e;
    }
  }
}

// ---------- main ----------

async function main() {
  if (CHECK) {
    if (!TOKEN || !IG_USER) throw new Error('CHECK_TOKEN needs IG_ACCESS_TOKEN and IG_USER_ID');
    const user = await pickHost();
    notice(`Token works: connected to @${user} via ${new URL(API).host}. Nothing was posted.`);
    return;
  }
  const canPublish = Boolean(TOKEN && IG_USER);
  if (!DRY && !TEST_EMAIL && !canPublish)
    notice(
      'IG_ACCESS_TOKEN / IG_USER_ID secrets are not set, so nothing will be auto-published (manual-post emails still go out). See social/SETUP-META.md.',
    );
  if (!DRY && !TEST_EMAIL && canPublish) await pickHost();
  if (CI) {
    defaultBranch = (await gh(`/repos/${E.GITHUB_REPOSITORY}`)).default_branch;
    const head = git('rev-parse', 'HEAD');
    git('fetch', '--quiet', 'origin', defaultBranch);
    if (head !== git('rev-parse', 'FETCH_HEAD')) {
      throw new Error(
        `refusing to publish: checkout ${head.slice(0, 7)} is not the tip of the default branch ${defaultBranch}`,
      );
    }
  } else {
    defaultBranch = E.DEFAULT_BRANCH || 'm1-walking-skeleton';
  }
  log(
    `${DRY ? 'DRY RUN. ' : ''}Now: ${NOW.toISOString()}${E.PUBLISH_NOW ? ' (PUBLISH_NOW override)' : ''}. Default branch: ${defaultBranch}.`,
  );
  log(
    `Public JPEG hosting: ${BASE ? `${BASE}${R2 ? ' (uploading via R2)' : ' (files must already be there)'}` : 'none (image and carousel posts will be skipped)'}`,
  );

  const names = existsSync(QUEUE)
    ? readdirSync(QUEUE)
        .filter((n) => existsSync(join(QUEUE, n, 'post.json')))
        .sort()
    : [];
  if (TEST_EMAIL) {
    const next = names
      .filter((n) => !E.ONLY || n === E.ONLY)
      .map(readPost)
      .filter((p) => p.meta.status !== 'published' && !p.problems.length)
      .sort((a, b) => Date.parse(a.meta.scheduled) - Date.parse(b.meta.scheduled))[0];
    if (!next) throw new Error('TEST_EMAIL: no queued post to use as the sample');
    const via = await sendToOwner(next, 'manual', { test: true });
    notice(`Test email for ${next.name} sent: ${via}. Nothing was posted.`);
    return;
  }

  const notified = readNotified();
  const due = [];
  for (const name of names) {
    if (E.ONLY && name !== E.ONLY) continue;
    const post = readPost(name);
    const { status, scheduled } = post.meta;
    if (status === 'published') {
      log(`- ${name}: status ${status}, skipped`);
      continue;
    }
    if (post.problems.length) {
      warn(`${name}: not publishable: ${post.problems.join('; ')}`);
      continue;
    }
    // Owner posts it by hand: held posts, and images/carousels with no public JPEG hosting.
    const manual = status === 'hold' || (post.kind !== 'REELS' && !BASE);
    if (manual) {
      if (notified[name]) {
        log(`- ${name}: manual post, owner already emailed ${notified[name].at}`);
        continue;
      }
      if (Date.parse(scheduled) - LEAD_MS > NOW.getTime()) {
        log(`- ${name}: manual post, email goes out from ${new Date(Date.parse(scheduled) - LEAD_MS).toISOString()}`);
        continue;
      }
      const ok = await approval(name);
      if (!ok.ok && !DRY) {
        warn(`${name}: not approved, so no email: ${ok.why}`);
        continue;
      }
      try {
        const via = await sendToOwner(post, 'manual');
        if (!DRY) saveNotified(notified, name, { at: new Date().toISOString(), via });
        summary.push(`- **Emailed you** to post \`${name}\` by hand: ${via}`);
      } catch (e) {
        warn(`${name}: the post-time email failed (${e.message}); will retry next run`);
      }
      continue;
    }
    if (Date.parse(scheduled) > NOW.getTime()) {
      log(`- ${name}: scheduled ${scheduled}, not due yet`);
      continue;
    }
    const ok = await approval(name);
    if (!ok.ok && !DRY) {
      warn(`${name}: not approved: ${ok.why}`);
      continue;
    }
    due.push({ ...post, approval: ok.why, blocked: !ok.ok });
  }
  due.sort((a, b) => Date.parse(a.meta.scheduled) - Date.parse(b.meta.scheduled));
  if (due.length && !DRY && !canPublish) {
    warn(`${due.length} post(s) due but the Instagram secrets are missing; not published.`);
    return;
  }
  if (!due.length) {
    notice('Nothing due to publish.');
    return;
  }
  if (due.length > MAX)
    log(`${due.length} posts due; publishing ${MAX} this run (MAX_POSTS_PER_RUN), the rest next run.`);

  if (DRY) {
    for (const p of due.slice(0, MAX)) {
      log(
        p.blocked
          ? `\n=== PREVIEW ONLY ${p.name}: not approved (${p.approval}), so a real run skips it ===`
          : `\n=== WOULD PUBLISH ${p.name} ===`,
      );
      log(`type: ${p.kind}   scheduled: ${p.meta.scheduled}   approval: ${p.approval}`);
      if (p.kind === 'REELS') {
        log(
          `video: ${p.files[0]} (${kb(join(p.dir, p.files[0]))} KB), resumable upload to rupload.facebook.com`,
        );
        log(
          `cover: ${p.cover && BASE ? `cover_url ${BASE}/ig/${p.name}/${p.cover}` : 'thumb_offset=500 ms (cover.jpg is that frame; set MEDIA_BASE_URL to upload cover.jpg itself)'}`,
        );
      } else {
        for (const [i, f] of p.files.entries())
          log(
            `${p.kind === 'CAROUSEL' ? `slide ${i + 1}` : 'image'}: ${f} (${kb(join(p.dir, f))} KB) -> ${BASE}/ig/${p.name}/${f}`,
          );
        if (p.meta.alt_text) log(`alt text: ${p.meta.alt_text}`);
      }
      log(
        `calls: ${p.kind === 'CAROUSEL' ? `${p.files.length} item containers + 1 carousel container` : '1 container'}, status polls until FINISHED, media_publish, then 1 comment`,
      );
      log(
        `--- caption (${p.caption.length} chars, ${(p.caption.match(/#\w+/g) || []).length} hashtags) ---\n${p.caption}`,
      );
      log(
        `--- comment to post from the account, then pin in the app (${p.comment.length} chars) ---\n${p.comment || '(none)'}`,
      );
      log(
        `then: post.json status -> published (+ media_id, permalink, published_at), move to social/published/${p.name}/, commit to ${defaultBranch}`,
      );
      await sendToOwner(p, 'posted', { permalink: '(permalink after publishing)' });
    }
    for (const p of due.slice(MAX)) log(`\n(next run) ${p.name}: ${p.kind}, scheduled ${p.meta.scheduled}`);
    return;
  }

  const limit = await graph('GET', `/${IG_USER}/content_publishing_limit`, { fields: 'config,quota_usage' });
  const L = limit.data?.[0] || {};
  let left = (L.config?.quota_total ?? 100) - (L.quota_usage ?? 0);
  log(`Publishing quota: ${L.quota_usage ?? '?'} of ${L.config?.quota_total ?? '?'} used in the last 24 h.`);

  // Duplicate guard: if a recent post already has this exact caption, record it instead of reposting
  // (covers a run that published but failed before committing).
  const recent =
    (await graph('GET', `/${IG_USER}/media`, { fields: 'id,caption,permalink,timestamp', limit: '25' }))
      .data || [];

  for (const post of due.slice(0, MAX)) {
    if (left <= 0) {
      warn('Publishing quota for the last 24 h is used up; stopping.');
      break;
    }
    log(`\n=== ${post.name} (${post.kind}) ===`);
    const dupe = recent.find((m) => (m.caption || '').trim() === post.caption);
    let media;
    let comment = null;
    if (dupe) {
      warn(
        `${post.name}: already on Instagram (${dupe.permalink}); recording it, not reposting, and not commenting again.`,
      );
      media = dupe;
    } else {
      const r = await publish(post);
      if (r.skipped) {
        notice(`${post.name}: skipped, ${r.skipped}`);
        continue;
      }
      left--;
      media = await graph('GET', `/${r.id}`, { fields: 'id,permalink,timestamp' });
      log(`  published ${media.permalink}`);
      if (post.comment) {
        try {
          comment = await graph('POST', `/${media.id}/comments`, { message: post.comment });
        } catch (e) {
          warn(
            `${post.name}: published, but the comment failed (${e.message}). Post pinned_comment.txt by hand.`,
          );
        }
      }
    }
    record(post, media, comment);
    summary.push(`- **Published** \`${post.name}\`: ${media.permalink}`);
    try {
      const via = await sendToOwner(
        { ...post, dir: join(PUBLISHED, post.name) },
        'posted',
        { permalink: media.permalink, commentPosted: Boolean(comment || dupe) },
      );
      summary.push(`  - Emailed you the link and the comment to pin: ${via}`);
    } catch (e) {
      warn(`${post.name}: published, but the email to you failed (${e.message})`);
    }
    if (comment)
      summary.push(
        `  - **To do:** open the post in the Instagram app, tap ... on the answer comment, then **Pin**. The API cannot pin comments.`,
      );
  }
}

try {
  await main();
} catch (e) {
  console.error(CI ? `::error::${e.message}` : `ERROR: ${e.message}`);
  summary.push(`- **Error:** ${e.message}`);
  process.exitCode = 1;
} finally {
  writeSummary();
}
