/** @jsxImportSource hono/jsx */
import { convertToUSA, format, handleUTC } from '../util/utils.ts'
import { renderPage } from './layout.tsx'
import {
  ArchiveTimeline,
  Article,
  createGiscus,
  HomePostBox,
  Icon,
  NotFound,
  Pagination,
  PostMeta,
  renderJsx,
  TagLinks,
  TagPostList,
  Teaser,
} from './components.tsx'
import type { ApiContent, BlogData, BuildConfig, MetaData, Post, PremiumContent } from '../types.ts'

const POST_PER_PAGE = 8

const formatDate = (date: string | Date) => format(new Date(date), 'yyyy-MM-dd HH:mm:ss')

function pagedPosts(posts: Post[]): Post[][] {
  return Array.from(
    { length: Math.max(1, Math.ceil(posts.length / POST_PER_PAGE)) },
    (_, index) => posts.slice(index * POST_PER_PAGE, (index + 1) * POST_PER_PAGE),
  )
}

export function totalHomePages(posts: Post[]): number {
  return pagedPosts(posts).length
}

// --- home / 404 ---

function HeroTerminal({ config, data }: { config: BuildConfig; data: BlogData }) {
  const profile = config.site.profile ?? {}
  const quote = profile.quote ?? {}
  const years = data.posts.map((post) => new Date(post.meta.date).getFullYear())
  const yearRange = years.length > 0
    ? `${Math.min(...years)} — ${Math.max(...years)}`
    : ''

  return <section class="hero-term" aria-label={`${profile.name ?? config.author} 的介绍`}>
    <div class="term-bar" aria-hidden="true">
      <span class="term-dots"><i /><i /><i /></span>
      <span class="term-title">{config.author}@blog: ~</span>
      <span class="term-shell">zsh</span>
    </div>
    <div class="term-body">
      <p class="term-line">
        <span class="prompt">{config.author}@blog:~$</span>{' '}
        <span class="type-target" data-type="whoami">whoami</span>
      </p>
      <div class="hero-id" data-hero-reveal>
        <img class="hero-avatar" src={profile.avatar} alt={profile.name} />
        <div class="hero-id-text">
          <h1 class="hero-name">{profile.name ?? config.author}</h1>
          <p class="hero-tagline">{profile.tagline}</p>
          <div class="hero-chips">
            {(profile.chips ?? []).map(({ icon, label }) =>
              <span class="hero-chip"><Icon icon={icon} /> {label}</span>)}
          </div>
        </div>
      </div>
      <p class="term-line">
        <span class="prompt">{config.author}@blog:~$</span>{' '}
        <span class="type-target" data-type="cat ./quote.txt">cat ./quote.txt</span>
      </p>
      <blockquote class="hero-quote" data-hero-reveal>
        “{quote.text}” <cite>— {quote.cite}</cite>
      </blockquote>
      <p class="term-line">
        <span class="prompt">{config.author}@blog:~$</span>{' '}
        <span class="type-target" data-type="ls ./posts | wc -l">ls ./posts | wc -l</span>
      </p>
      <p class="hero-stats" data-hero-reveal>
        <span><strong>{data.posts.length}</strong> posts</span>
        <span><strong>{Object.keys(data.tags).length}</strong> tags</span>
        <span>{yearRange}</span>
      </p>
      <p class="term-line term-cursor-line" aria-hidden="true">
        <span class="prompt">{config.author}@blog:~$</span>{' '}
        <span class="cursor-block" />
      </p>
    </div>
  </section>
}

export function homePage(config: BuildConfig, data: BlogData, pageNumber = 1): string {
  const groups = pagedPosts(data.posts)
  const totalPage = groups.length
  const index = Math.min(Math.max(pageNumber, 1), totalPage) - 1
  const posts = groups[index] ?? []

  return renderPage(config, {}, <main class="blog-main">
    {index === 0 ? <HeroTerminal config={config} data={data} /> : null}
    <h2 class="ls-head">
      <span class="prompt-sign">$</span> ls -la ./posts
      <span class="ls-total">total {data.posts.length}</span>
    </h2>
    <article class="post-list">
      {posts.map(({ meta }) =>
        <HomePostBox
          author={config.author}
          place={`/./posts/${handleUTC(meta.date)}/`}
          time={convertToUSA(meta.date)}
          tags={meta.tags ?? []}
          title={meta.title}
          summary={meta.summary}
        />)}
      <Pagination
        before={index <= 1 ? '/' : `/./home/${index}/`}
        page={`${index + 1} / ${totalPage}`}
        after={index === totalPage - 1 ? '#' : `/./home/${index + 2}/`}
      />
    </article>
  </main>)
}

export function notFoundPage(config: BuildConfig): string {
  return renderPage(config, {}, <main class="blog-main">
    <article>
      <NotFound />
    </article>
  </main>)
}

// --- about ---
//
// Content source of truth is the fwqaaq/fwqaaq profile README, parsed at
// build time into config.profileReadme (src/blog/profile-readme.ts).
// site.config.json only supplies the identity header (name/avatar/tagline/
// chips) and acts as fallback data if the README could not be loaded.

const CONTACT_ICONS: Record<string, string> = {
  github: 'fa-brands fa-github',
  gmail: 'fa-solid fa-envelope',
  email: 'fa-solid fa-envelope',
  blog: 'fa-solid fa-blog',
  telegram: 'fa-brands fa-telegram',
  rss: 'fa-solid fa-rss',
}

const LANGUAGE_GROUPS: Array<{ label: string; items: string[] }> = [
  {
    label: 'Languages',
    items: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'C', 'Rust', 'Go', 'Python'],
  },
  {
    label: 'Runtime & Frameworks',
    items: ['Node.js', 'Deno', 'WebAssembly', 'Sass', 'Vue', 'React'],
  },
  { label: 'Tools', items: ['Shell', 'Git', 'VS Code', 'Docker'] },
]

const LANGUAGE_ACCENT = new Set(['Rust', 'Node.js'])

function groupLanguages(languages: string[]) {
  const known = new Set(LANGUAGE_GROUPS.flatMap(({ items }) => items))
  const groups = LANGUAGE_GROUPS.map(({ label, items }) => ({
    label,
    items: languages.filter((item) => items.includes(item)),
  })).filter(({ items }) => items.length > 0)
  const rest = languages.filter((item) => !known.has(item))
  if (rest.length > 0) groups.push({ label: 'More', items: rest })
  return groups
}

const displayHref = (href: string) =>
  href.replace(/^mailto:/, '').replace(/^https?:\/\//, '').replace(/\/$/, '')

const repoOwner = (href: string) =>
  href.match(/^https?:\/\/github\.com\/([^/]+)\//)?.[1] ?? ''

export function aboutPage(config: BuildConfig): string {
  const profile = config.site.profile ?? {}
  const readme = config.profileReadme ?? {
    headline: '',
    dream: '',
    contacts: (profile.socials ?? []).map(({ label = '', href = '' }) => ({
      label,
      href,
    })),
    languages: (profile.skills ?? []).flatMap(({ items = [] }) => items),
    repos: (profile.projects ?? []).map(({ title = '', href = '' }) => ({
      title,
      href,
    })),
    showCards: [],
  }
  const name = profile.name ?? config.author

  const facts: Array<[string, unknown]> = [
    ['user', <span class="about-fact-user">{name}<span>@blog</span></span>],
    ...(readme.headline ? [['headline', readme.headline] as [string, unknown]] : []),
    ...(readme.dream ? [['dream', readme.dream] as [string, unknown]] : []),
    ...(profile.tagline ? [['tagline', profile.tagline] as [string, unknown]] : []),
  ]

  return renderPage(config, {
    description: `${name} — ${profile.tagline ?? config.site.description}`,
    title: `${config.author} ~ about`,
    url: `${config.website}about/`,
  }, <main class="about-main">
    <div class="about-container">
      <p class="article-path" aria-hidden="true">~/about.md</p>
      <section class="about-term" aria-label={`${name} 的介绍`}>
        <div class="term-bar" aria-hidden="true">
          <span class="term-dots"><i /><i /><i /></span>
          <span class="term-title">{config.author}@blog: ~/about</span>
          <span class="term-shell">zsh</span>
        </div>
        <div class="term-body about-body">
          <p class="term-line">
            <span class="prompt">{config.author}@blog:~$</span>{' '}
            cat ~/fwqaaq/README.md
          </p>

          <div class="about-neofetch" data-reveal>
            <img class="about-avatar" src={profile.avatar} alt={name} />
            <div class="about-facts-wrap">
              <h1 class="about-name">{name}</h1>
              <dl class="about-facts">
                {facts.map(([key, value]) =>
                  <div class="about-fact">
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>)}
              </dl>
              <div class="about-chips">
                {(profile.chips ?? []).map(({ icon, label }) =>
                  <span class="about-chip"><Icon icon={icon} /> {label}</span>)}
              </div>
            </div>
          </div>

          {readme.contacts.length > 0
            ? <section class="about-block" data-reveal>
                <h2 class="about-cmd">
                  <span class="prompt-sign">$</span> ls ~/contact
                </h2>
                <ul class="about-rows">
                  {readme.contacts.map(({ label, href }) =>
                    <li>
                      <a
                        class="about-row about-contact-row"
                        href={href}
                        {...(href.startsWith('http')
                          ? { target: '_blank', rel: 'noopener' }
                          : {})}
                      >
                        <span class="about-row-icon">
                          <Icon
                            icon={CONTACT_ICONS[label.toLowerCase()] ??
                              'fa-solid fa-link'}
                          />
                        </span>
                        <span class="about-row-label">{label}</span>
                        <span class="about-row-url">{displayHref(href)}</span>
                        <span class="about-arrow" aria-hidden="true">-&gt;</span>
                      </a>
                    </li>)}
                </ul>
              </section>
            : null}

          {readme.languages.length > 0
            ? <section class="about-block" data-reveal>
                <h2 class="about-md-head">Languages and Tools</h2>
                {groupLanguages(readme.languages).map(({ label, items }) =>
                  <div class="skill-category">
                    <span class="skill-category-label">{label}</span>
                    <div class="skill-group">
                      {items.map((item) =>
                        <span
                          class={`skill-pill${LANGUAGE_ACCENT.has(item) ? ' skill-pill-accent' : ''}`}
                        >
                          {item}
                        </span>)}
                    </div>
                  </div>)}
              </section>
            : null}

          {readme.repos.length > 0
            ? <section class="about-block" data-reveal>
                <h2 class="about-cmd">
                  <span class="prompt-sign">$</span> ls -la ~/repo
                  <span class="ls-total">total {readme.repos.length}</span>
                </h2>
                <ul class="about-rows">
                  {readme.repos.map(({ title, href }) =>
                    <li>
                      <a
                        class="about-row about-repo-row"
                        href={href}
                        target="_blank"
                        rel="noopener"
                      >
                        <span class="about-perm" aria-hidden="true">drwxr-xr-x</span>
                        <span class="about-owner">{repoOwner(href)}</span>
                        <span class="about-repo-title">{title}</span>
                        <span class="about-arrow" aria-hidden="true">-&gt;</span>
                      </a>
                    </li>)}
                </ul>
              </section>
            : null}

          {readme.showCards.length > 0
            ? <section class="about-block" data-reveal>
                <h2 class="about-md-head">Show</h2>
                <div class="about-show">
                  {readme.showCards.map(({ src, alt }, index) =>
                    <img
                      class={index === 0 ? 'about-show-wide' : 'about-show-card'}
                      src={src}
                      alt={alt}
                      loading="lazy"
                    />)}
                </div>
              </section>
            : null}

          <p class="about-sync">
            # synced from{' '}
            <a href="https://github.com/fwqaaq/fwqaaq" target="_blank" rel="noopener">
              github.com/fwqaaq/fwqaaq
            </a>{' '}
            README at build time — edit there, this page follows.
          </p>
          <p class="term-line term-cursor-line" aria-hidden="true">
            <span class="prompt">{config.author}@blog:~$</span>{' '}
            <span class="cursor-block" />
          </p>
        </div>
      </section>
    </div>
  </main>)
}

// --- archive ---

const toMonthKey = (date: string) => format(new Date(date), 'yyyy-MM')
const toDateKey = (date: string) => format(new Date(date), 'yyyy-MM-dd')
const toDayLabel = (date: string) => format(new Date(date), 'MM-dd')

const toMonthLabel = (date: string) => {
  const value = new Date(date)
  return `${value.getFullYear()} 年 ${value.getMonth() + 1} 月`
}

function createArchiveYears(meta: MetaData[]) {
  const sorted = [...meta].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const years = new Map<string, Map<string, MetaData[]>>()

  for (const item of sorted) {
    const year = String(new Date(item.date).getFullYear())
    const months = years.get(year) ?? new Map<string, MetaData[]>()
    years.set(year, months)
    const posts = months.get(toMonthKey(item.date)) ?? []
    months.set(toMonthKey(item.date), posts)
    posts.push(item)
  }

  return [...years.entries()].map(([year, months]) => ({
    year,
    monthCount: months.size,
    postCount: [...months.values()].reduce((total, items) => total + items.length, 0),
    months: [...months.entries()].map(([month, posts]) => ({
      month,
      label: toMonthLabel(posts[0].date),
      posts: posts.map(({ date, title }) => ({
        href: `/./posts/${handleUTC(date)}/index.html`,
        dateKey: toDateKey(date),
        day: toDayLabel(date),
        title,
      })),
    })),
  }))
}

export function archivePage(config: BuildConfig, data: BlogData): string {
  const meta = data.posts.map((post) => post.meta)
  const years = [...new Set(meta.map((item) => new Date(item.date).getFullYear()))]
    .sort((a, b) => b - a)

  return renderPage(config, {
    keywords: years.join(', '),
    description: `${config.author} 的文章归档`,
    title: `${config.author} ~ archive`,
    url: `${config.website}archive/`,
  }, <Article
    path="~/archive/"
    title="archive"
    postMeta=""
    content={renderJsx(<ArchiveTimeline years={createArchiveYears(meta)} />)}
    giscus=""
  />)
}

// --- tags ---

export function tagsIndexPage(config: BuildConfig, data: BlogData): string {
  const entries = Object.entries(data.tags).sort(([, a], [, b]) => b.length - a.length)
  const keys = entries.map(([key]) => key)
  const counts = Object.fromEntries(entries.map(([key, value]) => [key, value.length]))

  return renderPage(config, {
    keywords: keys.join(', '),
    description: `${config.author} ~ tags`,
    title: `${config.author} ~ tags`,
    url: `${config.website}tags/`,
  }, <Article
    path="~/tags/"
    title="tags"
    postMeta=""
    content={renderJsx(<TagLinks tags={keys} basePath="tags" counts={counts} />)}
    giscus=""
  />)
}

export function tagPage(config: BuildConfig, data: BlogData, tag: string): string {
  const items = data.tags[tag] ?? []
  const posts = items.map(({ date, title }) => ({
    href: `/./posts/${handleUTC(date)}/index.html`,
    title,
    date: convertToUSA(date),
  }))

  return renderPage(config, {
    keywords: [...new Set(items.flatMap((item) => item.tags ?? []))].join(', '),
    description: `${config.author} ~ ${tag}`,
    title: `${config.author} ~ ${tag}`,
    url: `${config.website}tags/${encodeURIComponent(tag)}/`,
  }, <Article
    path={`~/tags/${tag}/`}
    title={tag}
    postMeta=""
    content={renderJsx(<TagPostList posts={posts} />)}
    giscus=""
  />)
}

// --- posts ---

function postPageMeta(config: BuildConfig, post: Post) {
  const { meta, markdown, dateSlug } = post
  return {
    keywords: (meta.tags ?? []).join(', '),
    description: meta.paid
      ? (meta.summary ?? '')
      : `${markdown.slice(10, 100).replace(/\n/g, ' ')}...`,
    title: meta.title,
    url: `${config.website}posts/${dateSlug}/`,
  }
}

function postMetaHtml(config: BuildConfig, meta: MetaData): string {
  return renderJsx(<PostMeta
    author={config.author}
    date={formatDate(meta.date).slice(0, 10)}
    updateAt={String(meta.updateAt ?? meta.date).slice(0, 10)}
  />)
}

export function postPage(config: BuildConfig, post: Post): string {
  return renderPage(config, postPageMeta(config, post), <Article
    path={`~/posts/${post.slug}.md`}
    title={post.meta.title}
    postMeta={postMetaHtml(config, post.meta)}
    content={post.contentHtml}
    giscus={createGiscus(config.site.giscus)}
  />)
}

export function teaserPage(config: BuildConfig, post: Post): string {
  const { meta, slug } = post
  return renderPage(config, postPageMeta(config, post), <Teaser
    title={meta.title}
    postMeta={postMetaHtml(config, meta)}
    summary={meta.summary ?? ''}
    slug={slug}
    price={meta.price ? `（${meta.price}）` : ''}
  />)
}

// --- xml / txt (string templates by design) ---

const escapeXml = (value: unknown) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

export function feedXml(config: BuildConfig, data: BlogData): string {
  const items = data.posts.map(({ meta }) => {
    const url = `${config.website}posts/${handleUTC(meta.date)}/`
    return `<item>
<title>${escapeXml(meta.title)}</title>
<link>${url}</link>
<description>${escapeXml(meta.summary ?? '')}</description>
<pubDate>${new Date(meta.date).toUTCString()}</pubDate>
</item>`
  }).join('\n')

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
<channel>
  <title>${escapeXml(config.author)}'s blog</title>
  <link>${config.website}</link>
  <description>${escapeXml(config.site.rssDescription ?? '')}</description>
  ${items}
</channel>
</rss>
`
}

export function sitemapXml(config: BuildConfig, data: BlogData): string {
  const urls = data.posts
    .map((post) => `<url><loc>${config.website}posts/${post.dateSlug}/</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`
}

export function robotsTxt(config: BuildConfig): string {
  return `User-agent: *\nAllow: /\nSitemap: ${config.website}sitemap.xml`
}

// --- site inventory ---

/** The complete list of files the static site consists of. */
export function buildPages(config: BuildConfig, data: BlogData): Array<[string, string]> {
  const pages: Array<[string, string]> = [
    ['index.html', homePage(config, data)],
    ['about/index.html', aboutPage(config)],
    ['archive/index.html', archivePage(config, data)],
    ['tags/index.html', tagsIndexPage(config, data)],
    ['404.html', notFoundPage(config)],
    ['feed.xml', feedXml(config, data)],
    ['sitemap.xml', sitemapXml(config, data)],
    ['robots.txt', robotsTxt(config)],
  ]

  for (let page = 2; page <= totalHomePages(data.posts); page++) {
    pages.push([`home/${page}/index.html`, homePage(config, data, page)])
  }
  for (const tag of Object.keys(data.tags)) {
    pages.push([`tags/${tag}/index.html`, tagPage(config, data, tag)])
  }
  for (const post of data.posts) {
    pages.push([
      `posts/${post.dateSlug}/index.html`,
      post.meta.paid ? teaserPage(config, post) : postPage(config, post),
    ])
  }

  return pages
}

/** Data consumed by the Cloudflare worker (content.generated.js). */
export function buildWorkerContent(config: BuildConfig, data: BlogData): {
  content: Record<string, ApiContent>
  premium: Record<string, PremiumContent>
} {
  const content: Record<string, ApiContent> = {}
  const premium: Record<string, PremiumContent> = {}

  for (const post of data.posts) {
    const { slug, meta, markdown } = post
    if (meta.paid) {
      premium[slug] = {
        slug,
        title: meta.title,
        html: postPage(config, post),
        ...(meta.price ? { price: meta.price } : {}),
      }
      continue
    }
    content[slug] = {
      slug,
      title: meta.title,
      date: meta.date,
      tags: meta.tags,
      summary: meta.summary,
      markdown,
    }
  }

  return { content, premium }
}
