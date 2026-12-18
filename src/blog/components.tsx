/** @jsxImportSource hono/jsx */
import { raw } from 'hono/html'

export function renderJsx(node) {
  return String(node)
}

export function Raw({ html = '' }) {
  return raw(html)
}

export function Icon({ icon }: { icon?: string }) {
  return icon ? <i class={icon} aria-hidden="true" /> : null
}

export function createGiscus(giscus: any = {}): string {
  if (!giscus.enabled) return ''

  const dataset = {
    repo: giscus.repo,
    repoId: giscus.repoId,
    category: giscus.category,
    categoryId: giscus.categoryId,
    mapping: giscus.mapping ?? 'pathname',
    strict: giscus.strict ?? '0',
    reactionsEnabled: giscus.reactionsEnabled ?? '1',
    emitMetadata: giscus.emitMetadata ?? '1',
    inputPosition: giscus.inputPosition ?? 'bottom',
    theme: giscus.theme ?? 'preferred_color_scheme',
    lang: giscus.lang ?? 'zh-CN',
  }

  if (
    !dataset.repo || !dataset.repoId || !dataset.category || !dataset.categoryId
  ) {
    return ''
  }

  const attributes = Object.fromEntries(
    Object.entries(dataset).map(([key, value]) => [
      `data-${key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`,
      String(value),
    ]),
  )

  return renderJsx(
    <script
      src="https://giscus.app/client.ts"
      {...attributes}
      crossorigin="anonymous"
      async
    />,
  )
}

export function PostMeta({ author, date, updateAt }) {
  return <div class="post-meta">
    <span class="meta-item"><span class="meta-key">author</span> {author}</span>
    <span class="meta-item"><span class="meta-key">date</span> <time>{date}</time></span>
    <span class="meta-item"><span class="meta-key">updated</span> <time>{updateAt}</time></span>
  </div>
}

export function Article({ title, postMeta, content = '', giscus = '', path = '' }) {
  return <>
    <main class="blog-main">
      <article class="blog-article">
        {path ? <p class="article-path" aria-hidden="true">{path}</p> : null}
        <h1 class="article-title">{title}</h1>
        <Raw html={postMeta} />
        <hr />
        <div class="article-body">
          <Raw html={content} />
        </div>
      </article>
    </main>
    <Raw html={giscus} />
  </>
}

export function Teaser({ title, postMeta, summary, slug, price = '' }) {
  return <main class="blog-main">
    <article class="blog-article">
      <p class="article-path" aria-hidden="true">~/posts/{slug}.md</p>
      <h1 class="article-title">{title}</h1>
      <Raw html={postMeta} />
      <hr />
      <div class="article-body">
        <p>{summary}</p>
        <div class="paywall-teaser">
          <p class="paywall-line">
            <span class="prompt-sign">$</span> sudo unlock ./{slug}.md
          </p>
          <p>这是一篇付费文章，解锁后可阅读全文。付款记录永久有效。</p>
          <a class="paywall-unlock" href={`/premium/${slug}`}>[ 解锁全文{price} ]</a>
        </div>
      </div>
    </article>
  </main>
}

export function TagLinks({ tags = [], basePath = 'tags', counts = null }) {
  return <>
    {tags.map((tag) => <a class="tag" href={`/./${basePath}/${tag}/`}>
      #{tag}
      {counts ? <span class="tag-count">{counts[tag]}</span> : ''}
    </a>)}
  </>
}

export function HomePostBox({ author, place, time, tags = [], title, summary }) {
  return <section class="box post-row" data-reveal>
    <a class="post-row-main" href={place}>
      <span class="post-perm" aria-hidden="true">-rw-r--r--</span>
      <span class="post-owner" aria-hidden="true">{author}</span>
      <span class="post-date">{time}</span>
      <span class="post-title-wrap">
        <h3>{title}</h3>
        {summary ? <p>{summary}</p> : null}
      </span>
      <span class="post-arrow" aria-hidden="true">-&gt;</span>
    </a>
    {tags.length > 0
      ? <div class="post-tags">
          <TagLinks tags={tags} />
        </div>
      : null}
  </section>
}

export function Pagination({ before, page, after }) {
  const [current, total] = page.split('/').map((part) => Number(part.trim()))
  const prevDisabled = !(current > 1)
  const nextDisabled = !(current < total)

  return <nav class="pages" aria-label="分页" data-reveal>
    {prevDisabled
      ? <span class="router is-disabled" aria-disabled="true">&lt; prev</span>
      : <a class="router" href={before}>&lt; prev</a>}
    <span class="pages-info">page {page}</span>
    {nextDisabled
      ? <span class="router is-disabled" aria-disabled="true">next &gt;</span>
      : <a class="router" href={after}>next &gt;</a>}
  </nav>
}

export function ArchiveTimeline({ years }) {
  return <section class="archive-timeline" aria-label="文章归档时间线">
    {years.map(({ year, monthCount, postCount, months }, index) =>
      <details class="archive-year" open={index === 0}>
        <summary class="archive-year-head" aria-label={`${year}年归档`}>
          <span class="archive-year-node" aria-hidden="true" />
          <h2 class="archive-year-title">{year}/</h2>
          <span class="archive-year-count">{monthCount} 个月 / {postCount} 篇</span>
          <i class="archive-year-chevron fa-solid fa-chevron-right" aria-hidden="true" />
        </summary>
        <ol class="archive-months">
          {months.map(({ month, label, posts }) =>
            <li class="archive-month">
              <div class="archive-month-head">
                <time class="archive-month-title" datetime={month}>{label}</time>
                <span class="archive-month-count">{posts.length} 篇</span>
              </div>
              <ul class="archive-posts">
                {posts.map(({ href, dateKey, day, title }) =>
                  <li class="archive-post">
                    <a class="archive-post-link" href={href}>
                      <time class="archive-post-day" datetime={dateKey}>{day}</time>
                      <span class="archive-post-title">{title}</span>
                    </a>
                  </li>
                )}
              </ul>
            </li>
          )}
        </ol>
      </details>
    )}
  </section>
}

export function TagPostList({ posts }) {
  return <div class="tag-post-list">
    {posts.map(({ href, title, date }) =>
      <a class="tag-post-item" href={href}>
        <span class="tag-post-title">{title}</span>
        <span class="tag-post-date">{date}</span>
      </a>
    )}
  </div>
}

export function NotFound() {
  return <section class="not-found">
    <p class="not-found-cmd"><span class="prompt-sign">$</span> cat ./404</p>
    <h1>404</h1>
    <p class="not-found-msg">cat: ./404: No such file or directory</p>
    <p>抱歉，您请求的页面不存在或已被移除。</p>
    <a class="not-found-home" href="/">[ cd ~/ &nbsp;返回首页 ]</a>
  </section>
}
