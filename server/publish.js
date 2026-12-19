// Publish the site to GitHub Pages (a dedicated branch, gh-pages by default):
//   1. refuse unless the database file (and the svg/ images) are committed with no pending change, so that the
//      published site always matches a commit of the main branch
//   2. export the site into a new temporary folder
//   3. make it a fresh git repository with a single orphan commit
//   4. force-push that commit to <remote> <branch> (the branch has no history: one commit per publish)
//   5. delete the temporary folder, whatever happened
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FcError } from './db.js';
import { exportSite } from './export.js';

function git(args, cwd) {
  try {
    return execFileSync('git', args, {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, // fail instead of waiting for a password
    }).trim();
  } catch (e) {
    throw new FcError('GIT_FAILED', `git ${args.join(' ')}: ${(e.stderr || e.message).toString().trim()}`);
  }
}

export function publishSite(fc, { remote = 'origin', branch = 'gh-pages', dryRun = false } = {}) {
  if (fc.dbPath === ':memory:') throw new FcError('NOT_A_REPO', 'an in-memory database cannot be published');
  if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.startsWith('-')) throw new FcError('INVALID_INPUT', `bad branch name "${branch}"`);
  const dbFile = path.resolve(fc.dbPath);
  let repo;
  try {
    repo = git(['rev-parse', '--show-toplevel'], path.dirname(dbFile));
  } catch {
    throw new FcError('NOT_A_REPO', `${dbFile} is not in a git repository`);
  }
  const rel = path.relative(repo, dbFile);
  try {
    git(['ls-files', '--error-unmatch', '--', rel], repo);
  } catch {
    throw new FcError('DB_NOT_COMMITTED', `${rel} is not committed yet: commit it on the main branch, then publish`);
  }
  const status = git(['status', '--porcelain', '--', rel], repo);
  if (status) {
    throw new FcError('DB_UNCOMMITTED',
      `${rel} has uncommitted changes: commit it first, so that the published site matches a commit`);
  }
  // the card images are part of the site too (svg_images.md)
  if (fc.imageDir && fs.existsSync(fc.imageDir)) {
    const svgRel = path.relative(repo, path.resolve(fc.imageDir));
    if (!svgRel.startsWith('..') && git(['status', '--porcelain', '--untracked-files=all', '--', svgRel], repo)) {
      throw new FcError('SVG_UNCOMMITTED',
        `${svgRel}/ has uncommitted changes: commit the images first, so that the published site matches a commit`);
    }
  }
  const head = git(['rev-parse', 'HEAD'], repo);
  const url = git(['remote', 'get-url', remote], repo);
  const identity = ['user.name', 'user.email'].flatMap((k) => {
    try { return ['-c', `${k}=${git(['config', k], repo)}`]; } catch { return []; }
  });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flashcards-site-'));
  try {
    const site = path.join(tmp, 'site');
    const exported = exportSite(fc, site);
    git(['init', '-q'], site);
    git(['checkout', '-q', '--orphan', branch], site);
    git(['add', '-A'], site);
    git([...identity, 'commit', '-q', '-m', `Publish flashcards from ${head.slice(0, 12)}`], site);
    const commit = git(['rev-parse', 'HEAD'], site);
    if (!dryRun) git(['push', '-q', '--force', url, `HEAD:refs/heads/${branch}`], site);
    return {
      published: !dryRun, dry_run: dryRun, remote, branch, source_commit: head, site_commit: commit,
      pages: exported.pages, decks: exported.decks, cards: exported.cards, images: exported.images,
    };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
