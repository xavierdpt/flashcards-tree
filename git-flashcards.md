# Git flashcards: plan and progress

Goal: teach Git from daily use to internals, from its own documentation, with the behaviour the
cards describe tested in a real Git.

Status: **all 17 batches done (79 decks, 790 cards). The plan is complete.** Start each batch only when the user asks for it.

| step | content | state |
|---|---|---|
| 1 | Gather the documentation and the sources, set up the test lab | done 2026-12-21 |
| 2 | Themes and subthemes | agreed 2026-12-21 |
| 3 | Decks and batches | agreed 2026-12-21 |
| 4 | Batches 1 to 17 | all batches done 2026-12-21 |

## Sources

Everything is in `work/git/` (git-ignored). Reference version: **Git 2.56.1** (October 2026).

| what | where | version |
|---|---|---|
| Git source code, documentation sources, tests (`t/`) | `src/` | tag `v2.56.1` of `github.com/git/git` |
| Man pages | `manpages/man{1,5,7}` | 2.56.1, kernel.org archive, checksum verified |
| HTML manuals (man pages, user manual, technical notes, how-tos) | `htmldocs/` | 2.56.1, same |
| Info manuals: `git.info` (user manual), `gitman.info` (man pages) | `info/` | built from `src/` by `docker/info/` |
| Pro Git, 2nd edition | `progit2/book/` | commit `a013e323` |

- The man pages, HTML and info manuals come from the same text, `src/Documentation/*.adoc`: read
  that. The "sources" column below names those files without the extension; `PG:x` is the Pro Git
  section `x.asc`.
- When they disagree, the order is: tested behaviour, source code, man page, user manual, Pro Git
  (the last two are older).
- Pro Git is under CC BY-NC-SA: take the facts, never the sentences. The same goes for the manuals.

To rebuild `work/git/`: clone the two repositories, unpack `git-manpages-2.56.1.tar.xz` and
`git-htmldocs-2.56.1.tar.xz` from `mirrors.edge.kernel.org/pub/software/scm/git`. The Dockerfiles
exist only in `work/git/docker/`.

## Test lab

Tests run in containers of the image `flashcards-git-lab`, never on the host.

- `docker run --rm -i --network none flashcards-git-lab bash -s < script.sh`: one throwaway
  machine. Users `ada` (default) and `bob`; the function `c <message> [file] [content]` makes a
  commit. Commit identities and `init.defaultBranch=main` are set in the users' configuration: to
  test Git's own defaults, run with `HOME` set to an empty folder.
- `work/git/docker/lab/net.sh '<client script>' ['<root script on the server>']`: a client and a
  server on a private network. The server gives `/srv/r.git` over `ada@server:/srv/r.git`,
  `http://server/git/r.git` and `git://server/r.git`.
- Git 2.56.1 is first on the `PATH`; Ubuntu's Git 2.43.0 is `/usr/bin/git`, to see what changed.
  Also there: GnuPG, Subversion, `git subtree`, Git LFS, `git filter-repo`.
- Not covered: GitHub and GitLab themselves, Perforce, the Rust parts of Git, Windows and macOS.

## Rules for the cards

These add to `CLAUDE.md` and `writing_style.md`.

- **Test before writing.** Every claim about what a command does, prints or refuses is run in the
  lab first. What cannot be tested (another platform, a forge) rests on the documentation, and the
  batch notes say so.
- **Versions.** Cards describe 2.56.1. The explanation gives the version when a feature is newer
  than 2.43 or when a default changed. Changes announced for Git 3.0 (SHA-256, reftable, `main`)
  are given as announced, not as fact.
- **Experimental commands** (`git history`, `git replay`, ...) appear only where they are the
  subject, and the card says "experimental".
- **Modern commands first**: `git switch` and `git restore`, with the `git checkout` form in the
  explanation.
- **Questions start from a need** ("You committed on the wrong branch...") more often than from an
  option name. No card asks for a list of options.
- Forges: say what is common to them, name GitHub or GitLab as examples.

## Themes

**Git** is a new category under `Flashcards > Computing > Software development` (id 26), in its
last free slot. Five themes, 79 decks of 10 cards, about 790 cards:

```
Git
├── Everyday work (13)
│   ├── Git fundamentals
│   ├── Repositories and first setup
│   ├── Recording changes (5)
│   ├── Comparing changes (2)
│   └── Undoing changes (4)
├── Branches and history (21)
│   ├── Branches and tags (4)
│   ├── Merging (4)
│   ├── Exploring history (5)
│   ├── Rewriting history (5)
│   └── Finding bugs and lost work (3)
├── Collaboration (13)
│   ├── Remotes (4)
│   ├── Workflows (3)
│   ├── Patches and email (2)
│   ├── Transports and servers (3)
│   └── Bundles and archives
├── Customization and scale (15)
│   ├── Configuration (2)
│   ├── Hooks and attributes (4)
│   ├── Multiple trees and projects (4)
│   ├── Signing and security (2)
│   └── Large repositories (3)
└── Internals (17)
    ├── Objects (3)
    ├── References (3)
    ├── Index (2)
    ├── Packs and maintenance (4)
    └── Protocol and scripting (5)
```

Left out: CVS, Arch and quilt interfaces, `gitk`, `git gui`, gitweb, and contributing to Git itself.

**Existing cards.** Deck 36 "Managing C++ dependencies" had three submodule cards (251, 252, 253).
In batch 13 they moved to "Submodule basics", and deck 36, left with 7 cards, links to it.

## Batches

Batches go from the most used to the most specialised, so the work can stop after any of them:
batches 1 to 6 are daily Git, 7 to 11 fluent use and collaboration, 12 to 14 customization and
scale, 15 to 17 internals. Categories are created with their first deck.

### Batch 1: first steps (5 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 1 | Git fundamentals | Everyday work | snapshots, distributed model, three states, what a commit is, integrity | `gitdatamodel` `gittutorial` `PG:what-is-git` `PG:about-version-control` |
| 2 | Repositories and first setup | Everyday work | init, clone, bare or not, identity, default branch, getting help | `git-init` `git-clone` `git-help` `PG:first-time-setup` `PG:getting-a-repository` |
| 3 | Status and staging | Recording changes | the index, `git add` and its variants, reading long and short status | `git-add` `git-status` `PG:recording-changes` |
| 4 | Interactive staging | Recording changes | `add -p`: hunks, split, edit; intent to add; the same in restore, commit, stash | `git-add` `PG:interactive-staging` |
| 5 | Committing | Recording changes | commit, `-a`, paths, amend, author and committer, messages, trailers | `git-commit` `git-interpret-trailers` `PG:contributing` |

Tests: what is committed when a file changes after `git add`; `add .` from a subfolder against
`add -A` and `add -u`; which status codes appear for each state; what `commit <path>` does with
other staged files; what amend keeps (author, date).

### Batch 2: tracked files and diffs (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 6 | Removing, moving and cleaning files | Recording changes | `rm`, `rm --cached`, `mv`, how renames are recorded, `clean` | `git-rm` `git-mv` `git-clean` |
| 7 | Ignoring files | Recording changes | pattern syntax, precedence, exclude files, tracked files, `check-ignore` | `gitignore` `git-check-ignore` |
| 8 | Comparing with git diff | Comparing changes | working tree, index and commits; `..` and `...`; pathspecs; `--no-index` | `git-diff` `gitglossary` |
| 9 | Diff output and algorithms | Comparing changes | reading a patch, stat formats, rename detection, algorithms, word and whitespace options | `diff-generate-patch` `diff-options` `gitdiffcore` |

Tests: anchored, trailing-slash and `**` patterns; negation below an ignored folder; which ignore
rule wins; `diff A..B` against `diff A...B`; the rename similarity threshold; a case where the
histogram and default algorithms differ.

### Batch 3: undoing (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 10 | Restoring files | Undoing changes | `restore` with `--staged`, `--worktree`, `--source`; what is lost for good | `git-restore` `git-checkout` `PG:undoing` |
| 11 | Reset | Undoing changes | the three trees, soft, mixed, hard, keep, merge; reset with paths | `git-reset` `PG:reset` |
| 12 | Reverting commits | Undoing changes | revert against reset, ranges, merges, reverting a revert | `git-revert` `howto/revert-a-faulty-merge` |
| 13 | Stashing | Undoing changes | push, pop, apply, `--index`, untracked files, conflicts, branch | `git-stash` `PG:stashing-cleaning` |

Tests: the reset tables of the man page, cell by cell; untracked files under `reset --hard`;
re-merging after a reverted merge; whether a stash survives a conflicting pop; recovering a
dropped stash.

### Batch 4: branches and tags (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 14 | Branches and HEAD | Branches and tags | branch as a movable name, HEAD, detached HEAD, unborn branch | `gitdatamodel` `gitglossary` `PG:nutshell` |
| 15 | Switching branches | Branches and tags | `switch`, `-c`, `--detach`, guessing, local changes, `checkout` equivalents | `git-switch` `git-checkout` |
| 16 | Managing branches | Branches and tags | list, sort, merged, rename, delete, force, naming rules | `git-branch` `git-check-ref-format` `PG:branch-management` |
| 17 | Tags and describe | Branches and tags | lightweight and annotated, listing, pushing, moving, `describe` | `git-tag` `git-describe` `PG:tagging` |

Tests: when `switch` refuses because of local changes; commits left behind on a detached HEAD;
`-d` compared with the upstream or with HEAD; `describe` with lightweight tags; which tags a push
or a fetch carries.

### Batch 5: merging (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 18 | Merge fundamentals | Merging | fast-forward, three-way merge, merge base, `--ff-only`, `--no-ff`, squash | `git-merge` `git-merge-base` `PG:basic-branching-and-merging` |
| 19 | Resolving merge conflicts | Merging | markers, conflict styles, ours and theirs, index stages, abort, continue | `git-merge` `PG:advanced-merging` |
| 20 | Merge strategies and options | Merging | ort, `-X` options, ours, octopus, subtree, criss-cross histories | `merge-strategies` `merge-options` `technical/directory-rename-detection` |
| 21 | Rerere and merge tools | Merging | recorded resolutions, `mergetool`, `merge-tree`, `merge-file` | `git-rerere` `git-mergetool` `git-merge-tree` `git-merge-file` `PG:rerere` |

Tests: `-s ours` against `-X ours`; `zdiff3` against `diff3`; modify/delete and rename conflicts;
a change reverted on one side only; rerere replaying a resolution; several merge bases.

### Batch 6: remotes (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 22 | Remotes and remote-tracking branches | Remotes | `remote`, `origin`, remote-tracking and upstream branches, ahead and behind | `git-remote` `git-branch` `PG:remote-branches` |
| 23 | Fetching and pulling | Remotes | fetch against pull, merge, rebase or ff-only, prune, tags, FETCH_HEAD | `git-fetch` `git-pull` `PG:remotes` |
| 24 | Pushing | Remotes | `push.default`, `-u`, rejection, `--force-with-lease`, deletion, atomic | `git-push` `config/push` |
| 25 | Refspecs | Remotes | syntax, `+`, wildcards, negative, fetching pull requests, push refspecs | `git-fetch` `git-push` `PG:refspec` |

Tests (client and server): `pull` on diverged branches without configuration; each `push.default`;
`--force-with-lease` after a background fetch, with and without `--force-if-includes`; pushing to
the checked-out branch of a non-bare repository.

### Batch 7: exploring history (5 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 26 | Revision syntax | Exploring history | `~`, `^`, `@{n}`, `@{u}`, `:/text`, `rev:path`, abbreviations | `gitrevisions` `revisions` `PG:revision-selection` |
| 27 | Commit ranges | Exploring history | reachability, `..`, `...`, `^x`, `--not`, `^@`, `^!`, ancestry path | `gitrevisions` `rev-list-options` |
| 28 | Viewing the log | Exploring history | `log`, `show`, graph, pretty formats, dates, decorations, `shortlog`, mailmap, notes | `git-log` `git-show` `git-shortlog` `git-notes` `gitmailmap` `pretty-formats` `PG:viewing-history` |
| 29 | Filtering history | Exploring history | paths, author, dates, merges, first parent, `--follow`, simplification, order | `git-log` `rev-list-options` |
| 30 | Searching content and history | Exploring history | `grep`, `-S` against `-G`, `log -L`, `--grep`, `--all` | `git-grep` `gitdiffcore` `line-range-options` `PG:searching` |

Tests: `~2` and `^2` on a merge; quoting in the shell; `-S` and `-G` on a moved line; a commit
hidden by history simplification and shown by `--full-history`; author date against commit date.

### Batch 8: rewriting history (5 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 31 | Rebase fundamentals | Rewriting history | what is replayed, new hashes, conflicts, rebase or merge, the shared-history rule | `git-rebase` `PG:rebasing` |
| 32 | Interactive rebase | Rewriting history | todo list, reword, edit, squash, fixup, drop, exec, splitting a commit | `git-rebase` `PG:rewriting-history` |
| 33 | Advanced rebase | Rewriting history | `--onto`, autosquash, `--update-refs`, `--rebase-merges`, `--keep-base`, fork point | `git-rebase` `howto/revert-branch-rebase` |
| 34 | Cherry-picking | Rewriting history | pick, ranges, `-x`, `-n`, merges, duplicates, `git cherry` | `git-cherry-pick` `git-cherry` `git-patch-id` |
| 35 | Rewriting entire histories | Rewriting history | `filter-repo`, `filter-branch`, removing secrets, `replace`, experimental `history` and `replay` | `git-filter-branch` `git-replace` `git-history` `git-replay` |

Tests: ours and theirs during a rebase; commits already upstream; `--onto` with three arguments;
stacked branches with `--update-refs`; old objects still reachable after a history rewrite.

### Batch 9: finding bugs and lost work (3 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 36 | Blame | Finding bugs and lost work | reading blame, `-w`, `-M`, `-C`, ignored revisions, deleted lines | `git-blame` `blame-options` `PG:debugging` |
| 37 | Bisect | Finding bugs and lost work | good and bad, `run` and exit codes, skip, terms, first parent | `git-bisect` `git-bisect-lk2009` |
| 38 | Reflog and recovering commits | Finding bugs and lost work | reflog, `ORIG_HEAD`, deleted branches, dangling commits, expiry | `git-reflog` `git-fsck` `PG:maintenance` |

Tests: bisect exit codes 0, 1, 125 and 128 and above; steps for a known number of commits;
recovering after `reset --hard`, a deleted branch and a bad rebase; reflogs in a bare repository.

### Batch 10: workflows and patches (5 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 39 | Distributed workflows | Workflows | centralized, integration manager, lieutenants, fork, triangular | `gitworkflows` `PG:distributed-workflows` |
| 40 | Branching workflows | Workflows | topic branches, long-running branches, merging upwards, releases | `gitworkflows` `PG:workflows` `PG:maintaining` |
| 41 | Pull requests and forges | Workflows | forks, review, the three merge buttons, updating a pull request, `request-pull` | `git-request-pull` `PG:2-contributing` `PG:3-maintaining` |
| 42 | Creating and applying patches | Patches and email | `diff` and `apply`, `format-patch`, `am`, three-way fallback, rejects | `git-format-patch` `git-am` `git-apply` |
| 43 | Contributing by email | Patches and email | series, versions, cover letter, `range-diff`, `send-email`, sign-off | `git-send-email` `git-range-diff` `SubmittingPatches` |

Tests: `apply` against `am` for authorship; `am --3way` when the context moved; the commits made
by merge, squash and rebase, reproduced locally; `send-email --dry-run`; reading a `range-diff`.

### Batch 11: transports, servers, offline transfer (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 44 | URLs and transport protocols | Transports and servers | SSH, HTTP, `git://`, local and `file://`, `insteadOf`, push URLs | `urls` `git-clone` `config/url` `PG:protocols` |
| 45 | Authentication and credentials | Transports and servers | SSH keys, credential helpers, tokens, several accounts | `gitcredentials` `git-credential` `git-credential-store` `PG:credentials` |
| 46 | Hosting repositories | Transports and servers | bare repositories, shared permissions, `git-shell`, `http-backend`, daemon | `git-init` `git-shell` `git-http-backend` `git-daemon` `PG:setting-up-server` |
| 47 | Bundles and archives | Collaboration | `bundle`, incremental bundles, `archive`, bundle against archive | `git-bundle` `git-archive` `PG:bundling` |

Tests (client and server): a clone by path against `file://`; password-protected HTTP with a
credential helper; two SSH keys for one host; two users pushing to a shared repository; a login
refused by `git-shell`; a bundle with missing prerequisites.

### Batch 12: configuration, hooks, attributes (6 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 48 | Configuration files and scopes | Configuration | system, global, local, worktree, command line; precedence; `includeIf` | `git-config` `config/includeif` |
| 49 | Useful settings and aliases | Configuration | settings worth changing, aliases, shell aliases, `git-<name>` commands | `git-config` `config/alias` `PG:aliases` `PG:config` |
| 50 | Client-side hooks | Hooks and attributes | commit, rebase, checkout and push hooks; skipping; sharing; configured hooks | `githooks` `git-hook` `PG:hooks` |
| 51 | Server-side hooks | Hooks and attributes | `pre-receive`, `update`, `post-receive`, quarantine, enforcing a policy | `githooks` `git-receive-pack` `PG:policy` |
| 52 | Line endings and filters | Hooks and attributes | `text`, `eol`, `autocrlf`, renormalizing, clean and smudge, Git LFS | `gitattributes` `config/core` |
| 53 | Attributes for diff, merge and export | Hooks and attributes | binary files, textconv, diff and merge drivers, `export-ignore` | `gitattributes` `PG:attributes` |

Tests: which scope wins; `includeIf` with and without the trailing slash; hooks skipped by
`--no-verify`; a rejecting `update` hook in a push of two branches; bytes stored and checked out
for each line-ending setting.

### Batch 13: multiple trees and projects (4 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 54 | Worktrees | Multiple trees and projects | add, list, remove, lock, one branch per tree, what is shared | `git-worktree` |
| 55 | Submodule basics | Multiple trees and projects | gitlink, `.gitmodules`, add, clone, update, detached HEAD (with cards 251, 252, 253) | `gitsubmodules` `gitmodules` `git-submodule` |
| 56 | Working with submodules | Multiple trees and projects | recursion settings, pushing, changing URL, removing, conflicts, pitfalls | `git-submodule` `config/submodule` `PG:submodules` |
| 57 | Subtrees | Multiple trees and projects | `git subtree`, subtree merge, subtree or submodule | `../contrib/subtree/git-subtree` `howto/using-merge-subtree` |

Tests: the same branch in two worktrees; deleting a worktree folder by hand; pushing the parent
without the submodule commit; switching between commits with and without a submodule; `subtree
split` and `--squash`.

### Batch 14: security and large repositories (5 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 58 | Signing commits and tags | Signing and security | GPG and SSH signatures, verifying, allowed signers, what a signature proves | `git-commit` `git-verify-commit` `config/gpg` `gitformat-signature` `PG:signing` |
| 59 | Repository trust and safety | Signing and security | `safe.directory`, bare repositories, untrusted repositories, forged authors, leaked secrets | `git` `config/safe` `config/protocol` `transfer-data-leaks` |
| 60 | Shallow and partial clones | Large repositories | depth, unshallow, blobless and treeless clones, promisor remotes, single branch | `git-clone` `technical/partial-clone` `technical/shallow` `git-backfill` |
| 61 | Sparse checkout | Large repositories | cone mode, set, add, disable, sparse index, with partial clones | `git-sparse-checkout` `technical/sparse-checkout` |
| 62 | Speeding up large repositories | Large repositories | fsmonitor, untracked cache, commit-graph, Scalar, large files | `scalar` `git-fsmonitor--daemon` `config/feature` `git-commit-graph` |

Tests: SSH signing with a known and an unknown signer; a repository owned by another user; when a
blobless clone downloads; `blame` and `merge-base` in a shallow clone; files outside the cone.

### Batch 15: objects and references (6 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 63 | The object model | Objects | blob, tree, commit, tag; the graph; deduplication; modes | `gitdatamodel` `gitcore-tutorial` `PG:objects` |
| 64 | Object names and storage | Objects | hash of header and content, loose files, SHA-1 and SHA-256, collisions | `git-hash-object` `technical/hash-function-transition` |
| 65 | Building commits by hand | Objects | `hash-object`, `cat-file`, `mktree`, `write-tree`, `commit-tree`, `update-ref` | `git-cat-file` `git-mktree` `git-commit-tree` `PG:objects` |
| 66 | References and symbolic references | References | `refs/` namespaces, HEAD, pseudo-refs, name resolution | `gitdatamodel` `git-symbolic-ref` `gitrevisions` `PG:refs` |
| 67 | How references are stored | References | loose files, `packed-refs`, reftable, migration, locks | `git-pack-refs` `git-refs` `technical/reftable` `gitrepository-layout` |
| 68 | Reading and updating references | References | `for-each-ref`, `show-ref`, `update-ref`, transactions, expected old value | `git-for-each-ref` `git-show-ref` `git-update-ref` |

Tests: an object hash computed with `sha1sum`; the same content under two names; a commit made only
with plumbing; a tag and a branch with the same name; migrating to reftable and back; a failing
transaction.

### Batch 16: index, packs and maintenance (6 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 69 | The index file | Index | what an entry holds, stat data, stages, racy entries, refresh | `gitformat-index` `technical/racy-git` |
| 70 | Index plumbing | Index | `ls-files`, `update-index`, `read-tree`, assume-unchanged and skip-worktree | `git-ls-files` `git-update-index` `git-read-tree` `git-checkout-index` |
| 71 | Packfiles and deltas | Packs and maintenance | pack and idx, delta choice, thin packs, `verify-pack` | `gitformat-pack` `git-pack-objects` `technical/pack-heuristics` `PG:packfiles` |
| 72 | Garbage collection and maintenance | Packs and maintenance | `gc`, unreachable objects, cruft packs, `maintenance` tasks and strategies | `git-gc` `git-maintenance` `git-repack` `git-prune` |
| 73 | Commit-graph, bitmaps and multi-pack index | Packs and maintenance | generation numbers, changed-path filters, reachability bitmaps | `git-commit-graph` `technical/commit-graph` `git-multi-pack-index` `gitpacking` |
| 74 | Checking and repairing a repository | Packs and maintenance | `fsck`, dangling and missing, corrupt objects, repository size | `git-fsck` `git-count-objects` `howto/recover-corrupted-blob-object` |

Tests: which version is stored whole in a delta chain; what `gc` keeps and for how long; a changed
file under assume-unchanged and skip-worktree during a pull; repairing a corrupted blob from
another clone.

### Batch 17: protocol and scripting (5 decks)

| # | deck | under | scope | sources |
|---|---|---|---|---|
| 75 | The transfer protocol | Protocol and scripting | pkt-line, protocol v2, want and have, capabilities, push exchange | `gitprotocol-pack` `gitprotocol-v2` `gitprotocol-common` |
| 76 | Scripting Git | Protocol and scripting | plumbing or porcelain, `--porcelain`, `-z`, `rev-parse`, exit codes | `gitcli` `git-rev-parse` `git-status` `PG:plumbing-porcelain` |
| 77 | Environment variables and tracing | Protocol and scripting | `GIT_DIR`, index and object variables, dates, `GIT_TRACE*`, trace2 | `git` `technical/api-trace2` `PG:environment` |
| 78 | The repository layout | Protocol and scripting | what each file of `.git` is, common directory, alternates, format version | `gitrepository-layout` `technical/repository-version` |
| 79 | Migrating from other systems | Protocol and scripting | `git svn`, authors, `fast-import` and `fast-export`, Perforce, checking an import | `git-svn` `git-fast-import` `git-fast-export` `PG:import-svn` |

Tests: a fetch read through `GIT_TRACE_PACKET`; file names with spaces and newlines; exit codes of
`diff --exit-code` and `merge-base --is-ancestor`; importing a small Subversion repository.

## Who owns what

Where two decks touch the same topic, one owns it; the other links to it and has no card on it
beyond what is said here.

| topic | owner | the other decks |
|---|---|---|
| Objects | 63: types, graph, modes | 1: a commit is a snapshot with parents, nothing on blobs and trees |
| Bare repositories | 46: hosting on one | 2: what one is; 59: `safe.bareRepository` only |
| Unstaging and discarding a file | 10: `restore` | 11: `reset` with paths, as a move of the index |
| Upstream branches | 22: what they are, setting them, ahead and behind | 16: none; 24: `push -u` only |
| Tags and remotes | 17: pushing and fetching tags | 23, 24: none |
| Fetching a pull request | 25: the refspec | 41: none |
| Squash merge | 18: `merge --squash` | 41: the forge's button and its effect on the branch |
| Reverting a merge | 12 | 18: none |
| Rebase during a pull | 23: choosing it | 31: what a rebase does |
| Secrets in the history | 35: removing them | 59: revoke first, and why removal is not enough |
| Lost commits | 38: finding and restoring them, reflog expiry | 72: when `gc` deletes objects; 74: `fsck` reports |
| Git LFS | 52: how its filter works | 62: when to use it |
| Commit-graph | 73: contents and generation numbers | 62: enabling it, what it speeds up |
| `update-ref` | 68 | 65: the last step of a hand-made commit |
| assume-unchanged, skip-worktree | 70 | 7: not a way to ignore tracked files; 61: none |
| Index stages 1, 2, 3 | 19: use in a conflict | 69: how they are stored |

A deck's scope is a guide, not a list of cards: its 10 cards are chosen at step 3 of its batch, after
reading and testing. If a scope needs more than 10 cards, tell the user before adding a deck.

## How a batch is done

1. **Read** the sources of its decks (the 2.56.1 text, not memory).
2. **Test**: run the tests listed for the batch, which are the tricky points and not the full list,
   and any other claim a card will make, for every deck. Keep the scripts in
   `work/git/tests/batch-NN/`. A result that contradicts the documentation is noted below.
3. **Write** following the workflow of `CLAUDE.md`: reuse tags (`git` on every deck), search for
   duplicates, create the missing categories (see "Themes") and the decks, link them. A link to a
   deck of a later batch waits: note it in the progress table, and add it in the batch that creates
   that deck.
4. **Check**: `fc_check` without problem or warning, every command quoted on a card run as written.
5. **Record** in the table below, update the "Status" line at the top (batches done, next batch), add
   the links that were waiting for the new decks ("Progress" table), then report the decks to the user. Wait for the user before the
   next batch.

Earlier batches are the model: `work/git/tests/batch-NN/` has their test scripts (`1.sh`, ...), the
results (`.out`), and `cards.py`, which holds the cards, checks their lengths and writes one JSON file
per deck for `node bin/fc.js create_node --json @file`.

## Progress

| batch | decks | state | ids | notes |
|---|---|---|---|---|
| 1 | 1–5 | done 2026-12-21 | decks 243, 244, 246, 247, 248; categories Git 241, Everyday work 242, Recording changes 245 | |
| 2 | 6–9 | done 2026-12-21 | decks 249, 250, 252, 253; category Comparing changes 251 | |
| 3 | 10–13 | done 2026-12-21 | decks 255, 256, 257, 258; category Undoing changes 254 | |
| 4 | 14–17 | done 2026-12-21 | decks 261, 262, 263, 264; categories Branches and history 259, Branches and tags 260 | |
| 5 | 18–21 | done 2026-12-21 | decks 266, 267, 268, 269; category Merging 265 | |
| 6 | 22–25 | done 2026-12-21 | decks 272, 273, 274, 275; categories Collaboration 270, Remotes 271 | |
| 7 | 26–30 | done 2026-12-21 | decks 277, 278, 279, 280, 281; category Exploring history 276 | |
| 8 | 31–35 | done 2026-12-21 | decks 283, 284, 285, 286, 287; category Rewriting history 282 | |
| 9 | 36–38 | done 2026-12-21 | decks 289, 290, 291; category Finding bugs and lost work 288 | |
| 10 | 39–43 | done 2026-12-21 | decks 294, 295, 296, 297, 298; categories Workflows 292, Patches and email 293 | |
| 11 | 44–47 | done 2026-12-21 | decks 300, 301, 302, 303; category Transports and servers 299 | |
| 12 | 48–53 | done 2026-12-21 | decks 307, 308, 309, 310, 311, 312; categories Customization and scale 304, Configuration 305, Hooks and attributes 306 | |
| 13 | 54–57 | done 2026-12-21 | decks 314, 315, 316, 317; category Multiple trees and projects 313 | cards 251, 252, 253 moved from deck 36 to 315 |
| 14 | 58–62 | done 2026-12-21 | decks 320, 321, 322, 323, 324; categories Signing and security 318, Large repositories 319 | |
| 15 | 63–68 | done 2026-12-21 | decks 328, 329, 330, 331, 332, 333; categories Internals 325, Objects 326, References 327 | |
| 16 | 69–74 | done 2026-12-21 | decks 336, 337, 338, 339, 340, 341; categories Index 334, Packs and maintenance 335 | |
| 17 | 75–79 | done 2026-12-21 | decks 343, 344, 345, 346, 347; category Protocol and scripting 342 | |

## What the tests taught

Surprises, documentation errors and claims left untested, by batch.

**Batch 1**

- `git add -p` on an untracked file says "No changes." and exits with 0 (now a card in 247).
- `git stash push --keep-index` then `pop` conflicts when the staged and unstaged changes are on
  neighbouring lines.
- Pro Git gives each file one of three states; a file staged then edited is in two at once (`MM`).
- Not tested, from the documentation: behaviour before Git 2.0 (`git add .` and deletions), the
  Git 2.28 origin of `init.defaultBranch`, how forges use the commit email.

**Batch 2**

- `git check-ignore -v` prints a line and exits with 0 when a `!` rule matches, although the file is
  not ignored (on a card in 250).
- `minimal` gave the same patch as the default algorithm on the classic `fact`/`fib` example;
  `histogram` and `patience` gave the same clearer one.
- Not tested: which form of comparison the forges show for a pull request.

**Batch 3**

- The reset tables of the man page (30 cells, without the unmerged ones) match the behaviour.
- `git reset --hard` overwrites, without a warning, an untracked file that the target commit also
  contains (on a card in 256). The man page only says "may overwrite untracked files".
- `git revert` accepts unstaged changes in files that it does not touch, and `git stash pop` accepts
  staged ones; both man pages ask for a clean state (on a card in 257).
- The recipe of the `git stash` man page for dropped stashes, `--grep=WIP`, misses the stashes made
  with a message; without this option it finds them all (on a card in 258).
- Not tested: how long unreachable objects stay (batches 9 and 16).

**Batch 4**

- After a published tag was moved, `git fetch` says nothing and keeps the old one; `git fetch --tags`
  fails with "would clobber existing tag" (on a card in 264). `git fetch --prune` does not delete tags.
- `git branch -d` accepts a branch pushed to its upstream but not merged into the current one, with
  only a warning (on a card in 263).
- `git switch -m` keeps a stash on a conflict in 2.56, not in 2.43 (new in 2.55, on a card in 262).
- `git branch --delete-merged origin` failed in the lab, as `origin/HEAD` was not set there; the
  option (new in 2.56) is not on a card.
- Not tested: that build servers often work with a detached HEAD or a shallow clone.

**Batch 5**

- `git add` stages a file that still has conflict markers, without a warning; `git add --resolved`
  (new in 2.56) refuses (on a card in 267).
- `-X ignore-space-change` does not absorb an indentation added to a line that had none;
  `-X ignore-all-space` does (on a card in 268).
- An octopus merge leaves the current branch out of the parents when it is an ancestor of the others.
- `rerere` resolves the file but leaves it unmerged unless `rerere.autoUpdate` is set.
- Not tested: real graphical merge tools (a script stood in for one), the speed of `ort`, the expiry
  of the `rerere` records.

**Batch 6**

- After a background fetch, `--force-with-lease` overwrites the commits of others;
  `--force-if-includes` refuses (on a card in 274).
- Tested with local bare repositories, not over SSH or HTTP (batch 11 does it).
- Not tested: the references that GitHub and GitLab publish for pull requests (simulated with
  `update-ref`), and protected branches.

**Batch 7**

- `--since=<date>` without a time takes the current time of day, not midnight (on a card in 280); the
  man page only says that `today` means midnight.
- `git show main@{yesterday}` in a clone made today warns that the log is too short and gives the
  oldest entry; `main@{1}` fails there.
- `git shortlog` without a revision reads its standard input when this is not a terminal: in a test
  script, it swallowed the rest of the script (on a card in 279).
- `git log -S` finds a text added while committing a merge only with `-m`, `--diff-merges` or
  `--first-parent` (on a card in 281).
- `git config set`, used on the cards, does not exist in Git 2.43.
- Not tested: the quoting rules of shells other than bash (`^` in zsh or the Windows prompt).

**Batch 8**

- `git rebase --rebase-merges` silently loses a file added by hand in a merge that had no conflict (on a
  card in 285); the man page says that manual amendments must be re-applied, not that nothing warns.
- `rebase.autoSquash` acts only on `git rebase -i`, while the option `--autosquash` works without `-i`
  since 2.44; in 2.43 it is ignored without a message (on a card in 285).
- After a cherry-pick, merging the original branch conflicts if that branch changed the same lines again
  (on a card in 286).
- A secret removed with `filter-repo` came back when a colleague merged and pushed from an old clone (on
  a card in 287). `filter-repo` leaves `refs/replace/` entries, so the old hashes still resolve locally.
- `git replay --advance` on the checked-out branch moves it without updating the files.
- Not tested: how long servers and forges keep the old commits, the speed of `filter-branch`.

**Batch 9**

- **Git 2.56.1 does not follow its manual on the expiry of the reflog.** The manual gives 90 days, and 30
  for unreachable commits; `reflog.h` has the two defaults swapped, so every entry goes after 30 days,
  reachable or not. Git 2.43 follows the manual, and so does 2.56.1 if `gc.reflogExpire` is set. The
  card in 291 gives 30 days for lost commits, true in both cases. To check again with a newer version, and in
  batch 16.
- Git 2.56 prints "is the first 'bad' commit", with quotes: a script that looks for "first bad commit"
  misses it.
- `git blame` fails when the file named by `blame.ignoreRevsFile` does not exist (on a card in 289).
- In `git bisect run`, a script that does not exist gives 127, taken for "bad" at first; Git then checks
  the good commit and stops with "bogus exit code 127 for 'good' revision" (case on a card in 290).
- A wrong "good" at the start of a bisection gives a wrong commit without any warning.
- Not tested: the graphical `git bisect visualize`, the start of `gc` by itself.

**Batch 10**

- `git apply` run from a subfolder silently ignores the files outside it and exits with 0, even with
  `--check` (on a card in 297).
- With `remote.pushDefault` set to the fork, `git push` works with the default `push.default`, although the
  branch and its upstream have different names (on a card in 294).
- `git range-diff` shows a small commit that was modified as deleted and added (on a card in 298).
- After a squash merge, `git rebase main` often drops the old commits by itself, when each one becomes
  empty; `--onto` is the way that always works (on a card in 296).
- Tested only with `send-email --dry-run`: no mail server in the lab.
- Not tested, from general knowledge: how the forges display a pull request, their merge buttons
  (reproduced locally with the equivalent commands), the organisation of the Linux kernel, Git flow and
  trunk-based development.

**Batch 11**

- In a repository owned by another user, over SSH, 2.56.1 accepts a fetch and refuses a push ("dubious
  ownership"), even with `--shared=group` (on a card in 302). `git archive --remote` is refused too.
- `git init --shared` also sets `receive.denyNonFastForwards`, as its manual says, but not `receive.denyDeletes`
  (on a card in 302).
- When the remote `HEAD` designates a missing branch, a clone still checks out the branch named by the
  client's `init.defaultBranch`, if it exists; otherwise it warns and leaves an empty working tree (on cards
  in 302 and 303). The same goes for a bundle without `HEAD`.
- `git bundle create --all` includes `HEAD` and the latest stash, although the manual says that the stash is
  left out; a clone does not bring it back, a mirror clone does (on a card in 303).
- When a stored password is refused, the command fails and the helper erases it; only the next command asks
  again (on a card in 301).
- With a key in the agent, `ssh -i <other key>` without `IdentitiesOnly` used the agent's key (on a card in 301).
- `git-shell` does not prevent SSH port forwarding (on a card in 302).
- Not tested: the forges themselves (tokens, one `git` account, repositories created by a push), the system
  credential helpers and OAuth, HTTPS certificates, `unzip -z`.

**Batch 12**

- A syntax error in `~/.gitconfig` stops every command, even `git config edit --global` (on a card in 307).
- A hook that is not executable is ignored with a hint; one with an extension (`pre-commit.sh`) without any
  message (on a card in 309).
- `git rebase` and `git cherry-pick` run `prepare-commit-msg` and `post-commit`, but not `pre-commit` or
  `commit-msg`; a reworded commit runs them all (on cards in 309).
- Configured hooks (new in 2.54): when one fails, the following ones still run, then the commit is cancelled.
- `update` runs after the end of the quarantine: the objects of a push that it refuses stay on the server (on a
  card in 310).
- A background `post-receive` job still makes the client wait unless its outputs are redirected (on a card in 310).
- `merge=ours` is not built in: without `merge.ours.driver`, Git does an ordinary merge without saying so. Even
  when defined, it does not run if only the other side changed the file (on cards in 312).
- `merge=union` keeps both versions of a line modified on both sides (on a card in 312).
- Attribute patterns that name a folder, such as `vendor/`, do nothing for its files (on a card in 312).
- LFS tested with a store on the local disk, not a server.
- Not tested: graphical editors (`code --wait`), Windows and macOS (simulated with `core.autocrlf` and `eol`), the
  attributes and protected branches of the forges, `docx2txt` and `exiftool` (a script stood in for them).

**Batch 13**

- `git worktree remove` deletes ignored files without a warning, while an untracked file makes it refuse (on a
  card in 314).
- Rebasing a branch that contains a `git subtree add --squash` puts the files of the library at the root of the
  project; merging it with a squash makes later `git subtree pull --squash` fail (on cards in 317).
- `git log --follow` goes through a subtree merge made without `--squash` (on a card in 317).
- `git rm --cached` on an embedded repository just added, as Git's own hint advises, refuses without `-f`;
  `git restore --staged` works (on a card in 316).
- `push.recurseSubmodules on-demand` does not repair a commit already pushed without its submodule.
- Submodules by local path are refused by default ("transport 'file' not allowed"): the tests set
  `GIT_ALLOW_PROTOCOL`. For batch 14.
- Not tested: submodules on forges (forks, access rights), the packaging of `git subtree` by the distributions.

**Batch 14**

- The commit of a branch deleted on the server can still be fetched by its hash, over HTTP and `git://` (on a card in
  321). Over SSH the lab refused it, because its server does not pass `GIT_PROTOCOL` on, so protocol 0 was used.
- A folder committed in the form of a bare repository, with `core.fsmonitor` in its `config`, runs a command at the
  first `git status` inside it, in an ordinary clone; `safe.bareRepository=explicit` prevents it (on a card in 321).
- Root is not exempt from the "dubious ownership" check, except through `sudo` (`SUDO_UID`) (on a card in 321).
- `git merge --verify-signatures` checks only the tip of the branch (on a card in 320).
- `git rebase -S` on a branch already up to date signs nothing without `--force-rebase` (on a card in 320).
- In a sparse checkout, `git commit -a` silently leaves out a modified file outside the cone, although `git status`
  shows it; `git sparse-checkout set` deletes ignored files without a warning (on cards in 323).
- The manual of `core.fsmonitor` still gives Windows and macOS only; the daemon works on Linux since 2.55 (on a card
  in 324).
- The timings on the cards of 324 come from an artificial history of 60,000 commits.
- Not tested: X.509 signatures, forges (verified badges, branch protection, scanning for secrets), the background
  maintenance of Scalar (no scheduler in the lab), Windows and macOS, the build systems' own depth settings.

**Batch 15**

- An object falsified on disk is read without a check: `git restore` writes the wrong content, and a clone by local
  path copies the bad object. `git fsck` and a clone through the protocol detect it (on a card in 329).
- After a power cut that leaves an empty branch file, `git update-ref`, `git branch -f` and `git reflog` all fail; the
  empty file must be deleted first, and the hash read in `.git/logs` (on a card in 332).
- `git update-ref dev <commit>`, without `refs/heads/`, creates a stray `.git/dev` without a word (on a card in 333).
- `git symbolic-ref HEAD` on a detached HEAD exits with 128; the manual gives 1, which is true only with `-q` (on a
  card in 331).
- `git switch v1` takes the branch when a tag has the same name, while `git log v1` takes the tag (on a card in 331).
- `git update-ref -d HEAD` undoes the first commit, but also deletes the reflog (on a card in 333).
- A plain `git fetch` left `origin/HEAD` on the old default branch of the server (on a card in 331).
- The timings of 330 and 332 are single measurements in the lab.
- Not tested: names that differ only by case on Windows and macOS, SHA-1 collisions, SHA-256 on the forges, shell
  prompts with reftable (only the content of `.git/HEAD` was checked).

**Batch 16**

- The defaults for the expiry of the reflog are still swapped in 2.56.1 (`reflog.h`: 30 days in total, 90 for
  unreachable commits; see batch 9): a reachable entry 60 days old was deleted. The card in 339 gives 30 days for lost commits.
- The two weeks of `gc.pruneExpire` count from the age of the object: an unused object 3 weeks old goes at the first
  `git gc` (on a card in 339).
- Since 2.54 the default maintenance is *geometric*: `git maintenance run` starts no `gc` (on cards in 339 and 340).
- `git reset --hard` overwrites a local change under assume-unchanged, but not under skip-worktree; a pull that
  touches the file stops in both cases, and `git stash` sees nothing (on cards in 337).
- `git hash-object -w` prints the hash but does not repair a damaged loose object as long as its file exists (on a
  card in 341). A plain `git fetch` does not bring back a missing object; `--refetch` does (same deck).
- A damaged commit-graph made `git log` stop after a part of the history (on a card in 340).
- The fixed dates of the lab (September 2026) are now more than 90 days old: tests on the reflog and `gc` need real dates.
- With 400 packs of 3 objects, a multi-pack-index made no measurable difference: its card gives no figure.
- Not tested: the schedulers (`git maintenance start` stops in the lab without cron or systemd), Windows (`core.fileMode`
  was set by hand), real disk failures. All timings are single measurements.

**Batch 17**

- Over SSH, protocol version 2 needs the server to accept `GIT_PROTOCOL` (`AcceptEnv`); otherwise version 0 is used
  without an error (seen in batch 14, on a card in 343).
- `GIT_TRACE_CURL` hides the `Authorization` header by default (on a card in 343).
- With `GIT_DIR` alone, `git status` run from another folder shows every file as deleted (on a card in 345).
- In a hook of a linked worktree, `GIT_DIR` is set and follows a `cd` into another repository; `unset $(git rev-parse
  --local-env-vars)` repairs it (on a card in 344).
- A `--shared` clone gave "bad object HEAD" once the source had cleaned up a deleted branch (on a card in 346).
- `git svn clone -A` stops at the first user missing from the authors file (on a card in 347).
- `git svn dcommit` of a merge sent a single revision (on a card in 347).
- Not tested: Perforce and Mercurial importers, `svn:ignore` conversion, OpenSSH settings on a real server, the
  negotiation over many rounds on a large history.
