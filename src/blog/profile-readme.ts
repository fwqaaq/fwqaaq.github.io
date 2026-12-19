import { readFile } from 'node:fs/promises'

/**
 * The GitHub profile README (fwqaaq/fwqaaq) is the single source of truth
 * for the About page. At build time we fetch it fresh; any fetch/parse
 * failure falls back to the committed snapshot next to this file, so a
 * GitHub outage can never break or blank the About page.
 * See docs/profile-sync.md.
 */

export interface ProfileContact {
  label: string
  href: string
}

export interface ProfileRepo {
  title: string
  href: string
}

export interface ProfileShowCard {
  src: string
  alt: string
}

export interface ProfileReadme {
  headline: string
  dream: string
  contacts: ProfileContact[]
  languages: string[]
  repos: ProfileRepo[]
  showCards: ProfileShowCard[]
}

export type ProfileReadmeSource = 'remote' | 'snapshot'

const DEFAULT_README_URL =
  'https://raw.githubusercontent.com/fwqaaq/fwqaaq/master/README.md'
const FETCH_TIMEOUT_MS = 8000

const LANGUAGE_ALIASES: Record<string, string> = {
  CLang: 'C',
  Node: 'Node.js',
  HTML5: 'HTML',
  CSS3: 'CSS',
}

const SHOW_CARD_ALT: Record<string, string> = {
  'profile-details': 'GitHub profile details card',
  'most-commit-language': 'GitHub most committed languages card',
  stats: 'GitHub stats card',
}

const stripTags = (html: string): string =>
  html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Split markdown into `## Heading` sections (heading text -> body). */
function sections(markdown: string): Map<string, string> {
  const result = new Map<string, string>()
  const parts = markdown.split(/^##\s+(.+?)\s*$/m)
  // parts: [preamble, heading, body, heading, body, ...]
  for (let i = 1; i + 1 < parts.length; i += 2) {
    result.set(parts[i].trim().toLowerCase(), parts[i + 1])
  }
  return result
}

function sectionBody(map: Map<string, string>, ...names: string[]): string {
  for (const name of names) {
    const body = map.get(name)
    if (body !== undefined) return body
  }
  return ''
}

/** Repair the one known-broken mailto in the profile README. */
function fixHref(href: string): string {
  return href.replace(/^mailto:([^@\s]+@gmail)$/i, 'mailto:$1.com')
}

function parseHeadline(markdown: string): string {
  const em = markdown.match(/<h2[^>]*>[\s\S]*?<em>([\s\S]*?)<\/em>[\s\S]*?<\/h2>/i)
  if (em) return stripTags(em[1])
  const h2 = markdown.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)
  if (h2) return stripTags(h2[1])
  const h1 = markdown.match(/^#\s+(.+)$/m)
  return h1 ? stripTags(h1[1]) : ''
}

function parseDream(markdown: string): string {
  const centered = markdown.match(
    /<div[^>]*align\s*=\s*"?center"?[^>]*>([\s\S]*?)<\/div>/i,
  )
  return centered ? stripTags(centered[1]) : ''
}

function parseContacts(body: string): ProfileContact[] {
  const contacts: ProfileContact[] = []
  // [<img ... alt="GitHub">](https://github.com/fwqaaq)
  for (const match of body.matchAll(
    /\[<img\b[^>]*\balt="([^"]*)"[^>]*\/?>\]\(([^)\s]+)\)/gi,
  )) {
    contacts.push({ label: match[1].trim(), href: fixHref(match[2].trim()) })
  }
  if (contacts.length === 0) {
    // Plain markdown links as a fallback shape.
    for (const match of body.matchAll(/(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g)) {
      contacts.push({ label: match[1].trim(), href: fixHref(match[2].trim()) })
    }
  }
  return contacts.filter(({ label, href }) => label && href)
}

function parseLanguages(body: string): string[] {
  const languages: string[] = []
  for (const match of body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)) {
    const alt = match[1].trim()
    if (!alt) continue
    languages.push(LANGUAGE_ALIASES[alt] ?? alt)
  }
  return [...new Set(languages)]
}

function parseRepos(body: string): ProfileRepo[] {
  const repos: ProfileRepo[] = []
  for (const match of body.matchAll(/^\s*[*\-]\s*\[([^\]]+)\]\(([^)\s]+)\)/gm)) {
    repos.push({ title: match[1].trim(), href: match[2].trim() })
  }
  return repos.filter(({ title, href }) => title && href)
}

function parseShowCards(body: string): ProfileShowCard[] {
  const cards: ProfileShowCard[] = []
  for (const match of body.matchAll(/<img\b([^>]*)>/gi)) {
    const attrs = match[1]
    const src = attrs.match(/\bsrc="([^"]+)"/i)?.[1]
    if (!src) continue
    const alt = attrs.match(/\balt="([^"]*)"/i)?.[1]?.trim()
    const cardName = src.match(/\/cards\/([\w-]+)/)?.[1] ?? ''
    cards.push({
      src: src.replace(/^http:\/\//i, 'https://'),
      alt: alt || SHOW_CARD_ALT[cardName] || 'GitHub profile summary card',
    })
  }
  return cards
}

/**
 * Parse the profile README. Throws when a required section is missing or
 * empty, so callers can fall back to the snapshot instead of rendering a
 * half-empty About page.
 */
export function parseProfileReadme(markdown: string): ProfileReadme {
  const map = sections(markdown)
  const parsed: ProfileReadme = {
    headline: parseHeadline(markdown),
    dream: parseDream(markdown),
    contacts: parseContacts(sectionBody(map, 'who')),
    languages: parseLanguages(
      sectionBody(map, 'languages and tools', 'languages & tools'),
    ),
    repos: parseRepos(sectionBody(map, 'repo', 'repos')),
    showCards: parseShowCards(sectionBody(map, 'show')),
  }

  const missing = (
    [
      ['headline', parsed.headline],
      ['contacts', parsed.contacts],
      ['languages', parsed.languages],
      ['repos', parsed.repos],
    ] as const
  )
    .filter(([, value]) => (Array.isArray(value) ? value.length === 0 : !value))
    .map(([name]) => name)

  if (missing.length > 0) {
    throw new Error(`profile README parse failed, empty: ${missing.join(', ')}`)
  }
  return parsed
}

async function loadSnapshot(): Promise<ProfileReadme> {
  const markdown = await readFile(
    new URL('./profile-readme.snapshot.md', import.meta.url),
    'utf8',
  )
  return parseProfileReadme(markdown)
}

/**
 * Load the profile README for the build: remote first (unless
 * PROFILE_README_OFFLINE=1), committed snapshot on any failure.
 * PROFILE_README_URL overrides the fetch URL (tests / forks).
 */
export async function loadProfileReadme(): Promise<{
  profile: ProfileReadme
  source: ProfileReadmeSource
}> {
  if (process.env.PROFILE_README_OFFLINE === '1') {
    console.log('[profile-readme] offline mode, using committed snapshot')
    return { profile: await loadSnapshot(), source: 'snapshot' }
  }

  const url = process.env.PROFILE_README_URL || DEFAULT_README_URL
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { accept: 'text/plain' },
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fetching ${url}`)
    }
    const profile = parseProfileReadme(await response.text())
    console.log(`[profile-readme] using remote README from ${url}`)
    return { profile, source: 'remote' }
  } catch (error) {
    console.warn(
      `[profile-readme] remote fetch/parse failed (${error instanceof Error ? error.message : String(error)}), using committed snapshot`,
    )
    return { profile: await loadSnapshot(), source: 'snapshot' }
  }
}
