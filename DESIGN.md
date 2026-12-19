# Design — terminal theme

The blog reads as a living terminal session, not a card feed. Chosen by the
owner (2026-12-19): black ground, monospace chrome, phosphor green + amber
highlights, like a code editor.

## World

- **Header** is a tmux status bar: `fwqaaq@blog:~$` prompt, nav items as
  paths (`~/首页`, `~/归档`, `$赞助`), separated by hairlines.
- **Home hero** is a terminal window (traffic dots, `zsh` label) that types
  `whoami`, `cat ./quote.txt`, `ls ./posts | wc -l` with GSAP TextPlugin,
  revealing the avatar/name/tagline, quote, and post/tag counts between
  commands. Ends on a blinking block cursor.
- **Post list** is `ls -la` output: permission string, owner (amber), date
  (cyan), title + summary, `#tag` chips, `->` on hover.
- **Article** is an editor buffer: `$ cat ~/posts/<slug>.md` path line,
  `# Title`, `author:/date:/updated:` frontmatter meta, `##`/`###` heading
  prefixes, `>` blockquotes, `-` list markers, code in a window frame with
  dots, language label, and a `[ copy ]` button.
- **Footer** is a vim statusline (`-- INSERT --`, file path, live
  `Ln N, Col 1 · %` from scroll), above the license/social row.
- **About** is one terminal window running `cat ~/fwqaaq/README.md`: a
  neofetch-style header (green-framed avatar, cyan `key:` facts — user,
  headline, dream, tagline, chips), then `$ ls ~/contact` rows,
  `## Languages and Tools` grouped pills (Rust + Node.js accented),
  `$ ls -la ~/repo` rows (perm string, amber owner, green title, `->` on
  hover), `## Show` summary cards in a dashed frame, and a `# synced from`
  footer line. Content is parsed at build time from the fwqaaq/fwqaaq
  profile README (single source of truth; committed snapshot fallback —
  see docs/profile-sync.md); site.config.json keeps only the identity
  header. The Reze quote lives on the home hero only.
- **404** is a failed `cat`. **Paywall** is `sudo unlock ./<slug>.md` in a
  dashed amber frame.

## Tokens (public/css/base.css)

Dark is the default; light is a paper terminal. Switch with
`html[data-theme="light"]`, persisted as `localStorage.darkMode`
(`dark`/`light`). First visit is always dark.

| Role | Dark | Light |
| --- | --- | --- |
| bg | `#070a09` | `#f3f0e4` |
| panel | `#0c110e` | `#fbf8ee` |
| line | `#1f2c23` | `#d9d2b8` |
| text | `#d9e4da` | `#1d261e` |
| text-2 | `#9db3a2` | `#47564a` |
| green (primary) | `#4ade80` | `#14713a` |
| amber (secondary) | `#fbbf24` | `#9a5b00` |
| cyan (dates/meta) | `#67e8f9` | `#0e6e7e` |
| red (errors) | `#f87171` | `#b3261e` |
| code bg | `#090d0b` | `#0c120e` (stays dark) |

Type: JetBrains Mono for all chrome, headings, meta, and code; system sans
(PingFang/YaHei) for long-form Chinese body text at 1.03rem/1.82. Background
carries faint green/amber radial glows and a fixed CRT scanline overlay
(`body::after`, pointer-events none).

## Motion (GSAP, bundled by esbuild)

- One authored moment: the hero typing sequence (first load only; SPA
  navigation shows it settled).
- Supporting: post rows / about blocks batch-reveal on scroll
  (ScrollTrigger, once, 0.07 stagger), article fade-in, reading progress
  bar, theme toggle circular view-transition, hover states in CSS.
- `prefers-reduced-motion`: no `gsap-on` class, everything visible static,
  cursor stops blinking. No-JS: all content is in the HTML and visible.

## Rules

- No identical SaaS cards; lists are `ls` rows, panels are terminal windows.
- Radius stays small (4–10px); borders are 1px hairlines, dashed for
  secondary frames (ads, TOC, paywall).
- Green = primary action/links, amber = owner/quote/warnings, cyan =
  dates/meta keys, red = errors only.
- Keep the SPA router contract: nav links are `/./...`, `renderPage`
  replaces `<main>` and re-runs `initCodeBlocks` + `initAnimations(false)`.
