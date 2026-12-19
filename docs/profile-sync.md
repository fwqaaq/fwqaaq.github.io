# Profile ↔ Blog sync

The blog's About page (`/about/`) and the GitHub profile page
([fwqaaq/fwqaaq](https://github.com/fwqaaq/fwqaaq)) show the same content,
kept in sync in both directions.

## Source of truth

**The profile `README.md` is the single source of truth** for the About
page body: headline, dream line, `## Who` contacts, `## Languages and
Tools` badges, `## Repo` links, and `## Show` summary cards.

At build time the blog fetches
`https://raw.githubusercontent.com/fwqaaq/fwqaaq/master/README.md`
(8s timeout) and parses it with `src/blog/profile-readme.ts`:

- `PROFILE_README_URL` overrides the fetch URL (forks/tests).
- `PROFILE_README_OFFLINE=1` skips the fetch entirely.
- On any fetch/parse failure the build falls back to the committed
  snapshot `src/blog/profile-readme.snapshot.md` and logs which source
  was used — a GitHub outage can never break or blank the About page.
  Refresh the snapshot by copying the current profile README over it
  whenever the README changes substantially.

`site.config.json` still supplies the identity header (name, avatar,
tagline, chips) and acts as fallback data if no README could be parsed.

To change the About page content, **edit the profile README** — not the
blog. To change how it looks, edit `src/blog/pages.tsx` (`aboutPage`) and
the About section of `public/css/index.css`.

## Triggers (both directions)

| Push | Workflow | Effect |
| --- | --- | --- |
| `README.md` on `master` in fwqaaq/fwqaaq | `notify-blog.yml` (profile repo) | Dispatches `main.yml` on `dev` in the blog repo → rebuild + deploy, About picks up the new README |
| About code/config on `dev` in the blog repo (`site.config.json`, `src/blog/pages.tsx`, `src/blog/profile-readme.ts`, `public/css/index.css`) | `notify-profile.yml` (blog repo) | Dispatches `blog-push-workflow.yml` on `master` in the profile repo → summary cards regenerate |

The blog's `main.yml` also accepts a `repository_dispatch` event of type
`profile-updated`, so the profile side can alternatively (or additionally)
fire that event instead of a workflow dispatch.

### Loop guards

- Profile → blog only fires on `README.md` changes. The summary-card
  action's output commits do not touch `README.md`, so card regeneration
  never retriggers a blog build.
- Blog → profile only fires on pushes to `dev` touching the About files.
  A blog build/deploy triggered by the profile repo does not push to
  `dev`, so the two directions cannot ping-pong.

## One-time setup: `PROFILE_SYNC_TOKEN`

Cross-repo workflow dispatch needs a token; the built-in `GITHUB_TOKEN`
only works inside its own repository. Until the secret exists, both
notify workflows log a warning and exit successfully — nothing breaks,
the other repo just is not notified automatically.

1. On GitHub, go to **Settings → Developer settings → Personal access
   tokens → Fine-grained tokens → Generate new token**.
2. Name it e.g. `profile-blog-sync`, and set an expiry you are willing
   to rotate (e.g. 1 year).
3. **Repository access:** "Only select repositories" →
   `fwqaaq/fwqaaq` **and** `fwqaaq/fwqaaq.github.io` (nothing else).
4. **Repository permissions:** set **Actions** to **Read and write**.
   Leave everything else at "No access" (Metadata read is added
   automatically).
5. Generate the token and copy it once.
6. Add it as an Actions secret named **`PROFILE_SYNC_TOKEN`** in
   **both** repositories:
   repo → **Settings → Secrets and variables → Actions → New repository
   secret**.
7. Verify: push a trivial `README.md` change in the profile repo and
   watch the blog repo's Actions tab start a "Deploy Worker" run; then
   push an About-file change on blog `dev` and watch the profile repo
   start "GitHub-Profile-Summary-Cards".

### Expiry / rotation

Fine-grained PATs expire. When this one does, the notify workflows start
failing with HTTP 401 (they only warn-and-skip when the secret is
missing entirely). Rotate by generating a new token with the same
scope and updating the `PROFILE_SYNC_TOKEN` secret in both repos; no
code change is needed. Never commit the token value anywhere.
