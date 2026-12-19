///<reference lib="dom" />
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { TextPlugin } from 'gsap/TextPlugin'

declare global {
  var googleTranslateElementInit: () => void
  var google: any
  var __BLOG_CONFIG__: any
  var sponsor: (amount: number) => void
}


// Terminal theme is dark by default; only an explicit saved choice
// switches to the light paper terminal. Applied before <body> paints.
let isDark = globalThis.localStorage.getItem('darkMode') !== 'light'
if (!isDark) document.documentElement.dataset.theme = 'light'

const prefersReducedMotion =
  globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
if (!prefersReducedMotion) {
  document.documentElement.classList.add('gsap-on')
}

// check if the browser supports view transition
const isViewTransition = Boolean(document.startViewTransition) &&
  !globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches

const metaTheme = document.head.querySelector<HTMLMetaElement>("meta[name='theme-color']")

const blogConfig = globalThis.__BLOG_CONFIG__ ?? {}

const languageCodes = new Set([
  '',
  'en',
  'ja',
  'ko',
  'fr',
  'de',
  'es',
  'ru',
  'zh-TW',
])

let preferredLanguage = ''

globalThis.googleTranslateElementInit = () => {
  if (!globalThis.google?.translate?.TranslateElement) return

  new globalThis.google.translate.TranslateElement({
    pageLanguage: 'zh-CN',
    includedLanguages: 'en,ja,ko,fr,de,es,ru,zh-TW',
    autoDisplay: false,
    layout: globalThis.google.translate.TranslateElement.InlineLayout.SIMPLE,
  }, 'google_translate_element')

  globalThis.dispatchEvent(new Event('google-translate-ready'))
}

/**
 * @param {boolean} isDarkTheme
 * @param {Element} e
 */
function toggleColor(isDarkTheme: boolean, e: Element) {
  isDark = isDarkTheme
  e.classList.toggle('fa-sun', !isDarkTheme)
  e.classList.toggle('fa-moon', isDarkTheme)
  globalThis.localStorage.setItem('darkMode', isDarkTheme ? 'dark' : 'light')
  if (isDarkTheme) {
    delete document.documentElement.dataset.theme
  } else {
    document.documentElement.dataset.theme = 'light'
  }
  if (metaTheme) metaTheme.content = isDarkTheme ? '#070a09' : '#f3f0e4'
}

function getGoogleCombo(): HTMLSelectElement | null {
  return document.querySelector<HTMLSelectElement>('.goog-te-combo')
}

function setTranslateCookie(value: string) {
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toUTCString()
  const cookie = `googtrans=${value}; expires=${expires}; path=/`
  document.cookie = cookie

  const parts = location.hostname.split('.')
  if (parts.length > 1) {
    document.cookie = `${cookie}; domain=.${parts.slice(-2).join('.')}`
  }
}

// Pre-set googtrans cookie BEFORE Google Translate's defer script runs.
// This block executes synchronously while the parser is blocked in <head>,
// so the cookie exists when googleTranslateElementInit() fires.
{
  const saved = globalThis.localStorage.getItem('preferredLanguage')
  if (saved !== null) {
    preferredLanguage = saved
    // Empty string = original language — use /zh-CN/zh-CN to prevent
    // Google from auto-detecting the browser language as target.
    setTranslateCookie(saved ? '/zh-CN/' + saved : '/zh-CN/zh-CN')
  }
}

function updateLanguageOptions(language: string) {
  document.querySelectorAll<HTMLElement>('.language-option').forEach((option) => {
    option.setAttribute(
      'aria-checked',
      option.dataset.lang === language ? 'true' : 'false',
    )
  })
}

function applyLanguage(language: string, shouldReload = false) {
  if (!languageCodes.has(language)) return

  preferredLanguage = language
  updateLanguageOptions(language)

  if (!language) {
    globalThis.localStorage.setItem('preferredLanguage', '')
    // Set cookie to /zh-CN/zh-CN (same source = target) to prevent
    // Google from auto-detecting the browser language as target.
    setTranslateCookie('/zh-CN/zh-CN')
    if (shouldReload) {
      location.reload()
      return
    }
    // SPA path: try combo reset to stop translation
    const combo = getGoogleCombo()
    if (combo && combo.value !== '') {
      combo.value = ''
      combo.dispatchEvent(new Event('change'))
    }
    return
  }

  globalThis.localStorage.setItem('preferredLanguage', language)
  setTranslateCookie(`/zh-CN/${language}`)

  if (shouldReload) {
    location.reload()
    return
  }

  // SPA path: retrigger translation on new content
  const combo = getGoogleCombo()
  if (combo && combo.value !== language) {
    combo.value = language
    combo.dispatchEvent(new Event('change'))
  }
}

function detectPreferredLanguage(): string {
  const saved = globalThis.localStorage.getItem('preferredLanguage')
  if (languageCodes.has(saved)) return saved

  const browserLanguage = (navigator.languages?.[0] || navigator.language || '')
    .toLowerCase()

  if (!browserLanguage || browserLanguage.startsWith('zh-cn')) return ''
  if (
    browserLanguage.startsWith('zh-tw') ||
    browserLanguage.startsWith('zh-hk') ||
    browserLanguage.startsWith('zh-mo')
  ) return 'zh-TW'

  const baseLanguage = browserLanguage.split('-')[0]
  return languageCodes.has(baseLanguage) ? baseLanguage : ''
}

function closeLanguageMenu() {
  const languageToggle = document.querySelector('.language-toggle')
  const languageMenu = document.getElementById('language-menu')
  if (!languageToggle || !languageMenu) return

  languageToggle.setAttribute('aria-expanded', 'false')
  languageMenu.hidden = true
}

const mobileQuery = () => globalThis.matchMedia('(max-width: 480px)')

function setMobileMenu(open: boolean) {
  const wrap = document.querySelector('.wrap-background')
  const switchIcon = document.getElementById('switch-icon')
  if (!wrap || !switchIcon) return
  wrap.classList.toggle('show', open)
  switchIcon.setAttribute('aria-expanded', String(open))
  switchIcon.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单')
  const icon = switchIcon.querySelector('i')
  icon?.classList.toggle('fa-xmark', open)
  icon?.classList.toggle('fa-bars', !open)
  if (!open) closeLanguageMenu()
}

function closeMobileMenu() {
  setMobileMenu(false)
}

function closestElement<T extends Element = Element>(target: EventTarget | null, selector: string): T | null {
  return target instanceof Element ? target.closest<T>(selector) : null
}

function initTranslationControls() {
  const languageToggle = document.querySelector('.language-toggle')
  const languageMenu = document.getElementById('language-menu')
  if (!languageToggle || !languageMenu) return

  languageToggle.addEventListener('click', (e) => {
    e.preventDefault()
    const expanded = languageToggle.getAttribute('aria-expanded') === 'true'
    languageToggle.setAttribute('aria-expanded', String(!expanded))
    languageMenu.hidden = expanded
  })

  languageMenu.addEventListener('click', (e) => {
    const option = closestElement<HTMLElement>(e.target, '.language-option')
    if (!option) return

    applyLanguage(option.dataset.lang, true)
    closeLanguageMenu()
  })

  document.addEventListener('click', (e) => {
    if (!closestElement(e.target, '.language-switcher')) closeLanguageMenu()
  })

  const initialLanguage = detectPreferredLanguage()
  updateLanguageOptions(initialLanguage)
  // Cookie was already set by the synchronous block before Google Translate inited —
  // the page is already in the correct language. Just track the preference.
  if (initialLanguage) {
    preferredLanguage = initialLanguage
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initCodeBlocks()
  initAnimations(true)
  initScrollChrome()
  isDark = globalThis.localStorage.getItem('darkMode') !== 'light'

  const model = document.querySelector<HTMLAnchorElement>('a.model')
  const darkIcon = model?.querySelector<HTMLElement>('i')
  if (!model || !darkIcon) return

  toggleColor(isDark, darkIcon)
  initTranslationControls()

  model.addEventListener('click', (e: MouseEvent) => {
    e.preventDefault()
    const darkMode = isDark ? 'light' : 'dark'

    if (!isViewTransition) {
      return toggleColor(darkMode === 'dark', darkIcon)
    }

    // 存储点击坐标
    const x = e.clientX
    const y = e.clientY
    const endRadius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    )

    document.startViewTransition?.(
      () => toggleColor(darkMode === 'dark', darkIcon),
    )
    ;[
      ['--click-x', `${x}px`],
      ['--click-y', `${y}px`],
      ['--end-radius', `${endRadius}px`],
    ].forEach(([v, c]) => document.documentElement.style.setProperty(v, c))
  })

  const header = document.querySelector<HTMLElement>('header')
  const nav = header?.querySelector<HTMLElement>('nav')
  const switchIcon = document.getElementById('switch-icon')
  if (!header || !nav || !switchIcon || !nav.parentElement) return
  const wrap = nav.parentElement
  // Live query, not a one-time capture: rotation/resize across the
  // breakpoint must keep the hamburger working (CSS shows/hides it).
  const mq = mobileQuery()

  const isRouterTag = (target: HTMLElement | null | undefined): boolean => {
    if (!target) return false
    return target.matches('a') &&
      (target.getAttribute('href') ?? '').startsWith('/./')
  }

  document.body.addEventListener('click', (e) => {
    const target = e.target instanceof HTMLElement ? e.target : null
    if (isRouterTag(target) || isRouterTag(target?.parentElement)) {
      useRoute(e)
    }

    if (!mq.matches) return
    if (closestElement(e.target, '#switch-icon')) {
      header.style.transform = 'translateY(0)'
      setMobileMenu(!wrap.classList.contains('show'))
      return
    }
    if (!wrap.classList.contains('show')) return
    // Language submenu and theme toggle stay usable inside the menu.
    if (closestElement(e.target, '.language-switcher, .model')) return
    // Nav links navigate (SPA or sponsor) and outside taps dismiss.
    if (closestElement(e.target, '.header-nav a') ||
      !closestElement(e.target, 'header.blog-header')) {
      closeMobileMenu()
    }
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileMenu()
  })

  mq.addEventListener('change', () => {
    closeMobileMenu()
    header.style.transform = 'translateY(0)'
  })

  let lastScrollTop = 0
  document.addEventListener('scroll', () => {
    const current = globalThis.scrollY || document.documentElement.scrollTop
    const delta = current - lastScrollTop
    if (wrap.classList.contains('show')) {
      // Never slide the header (and its open menu) away mid-use.
      header.style.transform = 'translateY(0)'
    } else if (current <= 80 || delta < -4) {
      header.style.transform = 'translateY(0)'
    } else if (delta > 4) {
      header.style.transform = 'translateY(-100%)'
      closeLanguageMenu()
    }
    lastScrollTop = current <= 0 ? 0 : current
  }, { passive: true })

  self.addEventListener('popstate', renderPage)
})

globalThis.sponsor = (amount: number) => {
  const url = blogConfig.sponsor?.url
  if (!url) return
  globalThis.location.href = url
}

function loadGiscus() {
  if (document.querySelector('.giscus')) return
  const giscusConfig = blogConfig.giscus
  if (!giscusConfig?.enabled) return

  const script = document.createElement('script')
  const dataset: Record<string, unknown> = {
    mapping: 'pathname',
    strict: '0',
    reactionsEnabled: '1',
    emitMetadata: '1',
    inputPosition: 'bottom',
    lang: 'zh-CN',
    ...giscusConfig,
    theme: isDark ? 'dark' : 'light',
  }
  delete dataset.enabled
  script.src = 'https://giscus.app/client.js'
  script.crossOrigin = 'anonymous'
  script.async = true
  for (const [key, value] of Object.entries(dataset)) {
    if (value === undefined || value === null || value === '') continue
    script.dataset[key] = String(value)
  }

  const giscus = document.createElement('div')
  giscus.className = 'giscus'
  document.body.querySelector<HTMLElement>('main.blog-main')?.insertAdjacentElement(
    'afterend',
    giscus,
  )
  document.body.appendChild(script)
}

function unloadGiscus() {
  document.querySelector('div.giscus')?.remove()
  document.querySelector('script[src*="giscus"]')?.remove()
}

const renderPage = async (e?: Event): Promise<void> => {
  // hash change, do nothing
  if (e && e.type === 'popstate' && location.hash) return
  closeMobileMenu()

  const path = location.pathname

  const res = await fetch(path)
  const html = await res.text()

  const newMain = new DOMParser().parseFromString(html, 'text/html')
    .querySelector('main')
  if (!newMain) return
  const main = document.body.querySelector('main')
  if (main) main.replaceWith(newMain)
  globalThis.scrollTo({ top: 0 })
  initCodeBlocks()
  initAnimations(false)
  updateScrollChrome()

  if (path.includes('posts')) {
    loadGiscus()
  } else {
    unloadGiscus()
  }

  if (preferredLanguage) {
    setTimeout(() => applyLanguage(preferredLanguage), 0)
  }
}

const useRoute = async (e: MouseEvent): Promise<void> => {
  e.preventDefault()
    const target = closestElement<HTMLAnchorElement>(e.target, 'a')
  if (!target) return
  history.pushState({}, '', target.href)
  document.body.classList.add('loading')
  await renderPage()
  document.body.classList.remove('loading')
}

// --- Terminal motion (GSAP) ---

gsap.registerPlugin(ScrollTrigger, TextPlugin)

function initAnimations(withTyping: boolean) {
  if (prefersReducedMotion) return

  // SPA navigation replaces <main>; drop triggers bound to removed nodes.
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill())

  const hero = document.querySelector<HTMLElement>('.hero-term')
  if (hero) {
    const reveals = hero.querySelectorAll<HTMLElement>('[data-hero-reveal]')
    if (withTyping) {
      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
      timeline.from(hero, { opacity: 0, y: 22, duration: 0.55 })
      hero.querySelectorAll<HTMLElement>('.term-body > *').forEach((line) => {
        const target = line.querySelector<HTMLElement>('.type-target')
        if (target) {
          const text = target.dataset.type ?? target.textContent ?? ''
          timeline.call(() => {
            target.textContent = ''
            target.classList.add('is-typing')
          })
          timeline.to(target, {
            duration: Math.max(0.28, text.length * 0.042),
            text,
            ease: 'none',
            onComplete: () => target.classList.add('is-typed'),
          })
          timeline.to({}, { duration: 0.12 })
        } else if (line.hasAttribute('data-hero-reveal')) {
          timeline.fromTo(
            line,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.45 },
          )
        } else if (line.classList.contains('term-cursor-line')) {
          timeline.from(line, { opacity: 0, duration: 0.3 })
        }
      })
      // Safety: if rAF is paused (background tab, headless capture),
      // never leave the hero blank — jump to the settled state.
      setTimeout(() => {
        if (timeline.progress() < 1) timeline.progress(1)
      }, 4200)
    } else {
      hero.querySelectorAll<HTMLElement>('.type-target').forEach((target) => {
        target.classList.add('is-typed')
      })
      gsap.set(reveals, { opacity: 1, y: 0 })
      gsap.from(hero, { opacity: 0, y: 16, duration: 0.45, ease: 'power3.out' })
    }
  }

  const article = document.querySelector<HTMLElement>('main .blog-article')
  if (article) {
    gsap.from(article, { opacity: 0, y: 18, duration: 0.55, ease: 'power3.out' })
  }

  const revealTargets = gsap.utils.toArray<HTMLElement>(
    'main [data-reveal]',
  )
  if (revealTargets.length > 0) {
    gsap.set(revealTargets, { opacity: 0, y: 18 })
    ScrollTrigger.batch(revealTargets, {
      start: 'top 94%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power3.out',
          overwrite: true,
          clearProps: 'transform',
        }),
    })
    ScrollTrigger.refresh()
    setTimeout(() => {
      revealTargets.forEach((el) => {
        if (
          Number(getComputedStyle(el).opacity) < 1 &&
          el.getBoundingClientRect().top < innerHeight
        ) {
          gsap.set(el, { opacity: 1, y: 0, overwrite: true })
        }
      })
    }, 2800)
  }
}

// --- Code windows with copy button ---

function initCodeBlocks() {
  document
    .querySelectorAll<HTMLElement>('.article-body pre:not(.is-wrapped)')
    .forEach((pre) => {
      pre.classList.add('is-wrapped')
      const code = pre.querySelector('code')
      const lang = [...(code?.classList ?? [])]
        .find((name) => name.startsWith('language-'))
        ?.slice('language-'.length)

      const wrap = document.createElement('div')
      wrap.className = 'code-wrap'
      const head = document.createElement('div')
      head.className = 'code-head'
      head.innerHTML =
        '<span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        `<span class="code-lang">${lang ?? 'code'}</span>`

      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'copy-btn'
      button.textContent = '[ copy ]'
      button.setAttribute('aria-label', '复制代码')
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code?.textContent ?? '')
          button.textContent = '[ copied ]'
          button.classList.add('is-copied')
          setTimeout(() => {
            button.textContent = '[ copy ]'
            button.classList.remove('is-copied')
          }, 1600)
        } catch {
          button.textContent = '[ failed ]'
          setTimeout(() => (button.textContent = '[ copy ]'), 1600)
        }
      })
      head.appendChild(button)

      pre.replaceWith(wrap)
      wrap.append(head, pre)
    })
}

// --- Reading progress + vim statusline position ---

function updateScrollChrome() {
  const bar = document.querySelector<HTMLElement>('.reading-progress i')
  const pos = document.querySelector<HTMLElement>('.statusline-pos')
  const max = document.documentElement.scrollHeight - innerHeight
  const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0
  if (bar) bar.style.width = `${ratio * 100}%`
  if (pos) {
    const line = Math.floor(scrollY / 28) + 1
    pos.textContent = `Ln ${line}, Col 1 · ${Math.round(ratio * 100)}%`
  }
}

function initScrollChrome() {
  updateScrollChrome()
  document.addEventListener('scroll', updateScrollChrome, { passive: true })
}

export {}
