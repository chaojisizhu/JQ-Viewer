import { nextTick, readonly, ref } from 'vue'

export type AppearanceMode = 'system' | 'light' | 'dark'

const storageKey = 'jq-appearance'
const glassStorageKey = 'jq-liquid-glass'
const mode = ref<AppearanceMode>('system')
const useGlass = ref(true)
let schemeQuery: MediaQueryList | undefined
let themeTransition: { finished: Promise<void>; skipTransition(): void } | undefined

type TransitionDocument = Document & {
  startViewTransition?: (update: () => Promise<void>) => {
    finished: Promise<void>
    skipTransition(): void
  }
}

function applyAppearance() {
  const dark = mode.value === 'dark' || (mode.value === 'system' && schemeQuery?.matches === true)
  document.documentElement.classList.toggle('ionic-palette-dark', dark)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? '#121318' : '#efedef')
}

function applyGlass() {
  document.documentElement.classList.toggle('jq-liquid-glass', useGlass.value)
}

export function initAppearance() {
  try {
    const saved = localStorage.getItem(storageKey)
    mode.value = saved === 'light' || saved === 'dark' ? saved : 'system'
    useGlass.value = localStorage.getItem(glassStorageKey) !== 'off'
  } catch {
    mode.value = 'system'
    useGlass.value = true
  }
  schemeQuery ??= window.matchMedia?.('(prefers-color-scheme: dark)')
  schemeQuery?.addEventListener?.('change', applyAppearance)
  applyAppearance()
  applyGlass()
}

export function setAppearanceMode(next: AppearanceMode) {
  if (mode.value === next) return
  mode.value = next
  const start = (document as TransitionDocument).startViewTransition
  if (start && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    themeTransition?.skipTransition()
    document.documentElement.classList.add('jq-theme-transition')
    const transition = start.call(document, async () => {
      applyAppearance()
      await nextTick()
    })
    themeTransition = transition
    void transition.finished
      .catch(() => undefined)
      .then(() => {
        if (themeTransition !== transition) return
        themeTransition = undefined
        document.documentElement.classList.remove('jq-theme-transition')
      })
  } else {
    applyAppearance()
  }
  try {
    localStorage.setItem(storageKey, next)
  } catch {
    return
  }
}

export function setGlassEnabled(enabled: boolean) {
  useGlass.value = enabled
  applyGlass()
  try {
    localStorage.setItem(glassStorageKey, enabled ? 'on' : 'off')
  } catch {
    return
  }
}

export const appearanceMode = readonly(mode)
export const glassEnabled = readonly(useGlass)
