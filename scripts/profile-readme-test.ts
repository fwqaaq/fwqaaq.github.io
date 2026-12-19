import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parseProfileReadme } from '../src/blog/profile-readme.ts'

/**
 * Parser assertions against the committed snapshot.
 * Run: node --import tsx scripts/profile-readme-test.ts
 */

const markdown = await readFile(
  new URL('../src/blog/profile-readme.snapshot.md', import.meta.url),
  'utf8',
)
const profile = parseProfileReadme(markdown)

// Headline / dream
assert.equal(
  profile.headline,
  "I don't know, I don't understand, I don't get it !!!",
)
assert.equal(profile.dream, 'I have a dream.')

// Contacts: 4 entries, mailto carries the .com fix
assert.equal(profile.contacts.length, 4)
assert.deepEqual(
  profile.contacts.map(({ label }) => label),
  ['GitHub', 'Gmail', 'Blog', 'Telegram'],
)
assert.equal(
  profile.contacts.find(({ label }) => label === 'Gmail')?.href,
  'mailto:fwqaaq@gmail.com',
)
assert.equal(
  profile.contacts.find(({ label }) => label === 'GitHub')?.href,
  'https://github.com/fwqaaq',
)
assert.equal(
  profile.contacts.find(({ label }) => label === 'Telegram')?.href,
  'https://t.me/fwqaaq',
)

// Languages: 13 badges, aliases normalized, README order preserved
assert.equal(profile.languages.length, 13)
assert.deepEqual(profile.languages, [
  'HTML',
  'CSS',
  'JavaScript',
  'TypeScript',
  'C',
  'Sass',
  'Node.js',
  'Deno',
  'Rust',
  'Shell',
  'WebAssembly',
  'Git',
  'VS Code',
])

// Repos: 5 entries including the rustcc-owned one
assert.equal(profile.repos.length, 5)
assert.deepEqual(profile.repos[0], {
  title: 'Coding and Nas',
  href: 'https://github.com/fwqaaq/coding_and_nas',
})
assert.deepEqual(profile.repos[2], {
  title: 'Rust Atomics and Locks',
  href: 'https://github.com/rustcc/Rust_Atomics_and_Locks',
})
assert.equal(profile.repos[4].title, 'Telegram to R2')

// Show cards: 3 images, http upgraded to https, alt text present
assert.equal(profile.showCards.length, 3)
for (const card of profile.showCards) {
  assert.ok(card.src.startsWith('https://'), `not https: ${card.src}`)
  assert.ok(card.alt.length > 0, 'show card alt must not be empty')
}
assert.match(profile.showCards[0].src, /profile-details/)
assert.match(profile.showCards[0].src, /theme=tokyonight/)

// Broken input must throw so the build falls back to the snapshot
assert.throws(() => parseProfileReadme('# hello\n\nnothing here'))

console.log(
  `profile-readme-test: ok (contacts=${profile.contacts.length}, ` +
    `languages=${profile.languages.length}, repos=${profile.repos.length}, ` +
    `showCards=${profile.showCards.length})`,
)
