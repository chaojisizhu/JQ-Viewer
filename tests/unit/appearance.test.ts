import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.classList.remove('ionic-palette-dark', 'jq-liquid-glass')
})

test('外观设置保留在本地，并且只有跟随系统时响应系统色彩变化', async () => {
  vi.resetModules()
  const media = { matches: true, addEventListener: vi.fn() }
  vi.stubGlobal('matchMedia', () => media)
  const appearance = await import('@/theme/appearance')
  localStorage.setItem('jq-appearance', 'light')

  appearance.initAppearance()
  expect(appearance.appearanceMode.value).toBe('light')
  expect(document.documentElement.classList.contains('ionic-palette-dark')).toBe(false)

  appearance.setAppearanceMode('system')
  expect(localStorage.getItem('jq-appearance')).toBe('system')
  expect(document.documentElement.classList.contains('ionic-palette-dark')).toBe(true)

  media.matches = false
  const onSystemChange = media.addEventListener.mock.calls[0][1] as () => void
  onSystemChange()
  expect(document.documentElement.classList.contains('ionic-palette-dark')).toBe(false)

  appearance.setAppearanceMode('dark')
  onSystemChange()
  expect(document.documentElement.classList.contains('ionic-palette-dark')).toBe(true)
})

test('玻璃默认开启，关闭后重新初始化仍保留实色模式', async () => {
  vi.resetModules()
  const appearance = await import('@/theme/appearance')
  appearance.initAppearance()
  expect(appearance.glassEnabled.value).toBe(true)
  expect(document.documentElement.classList.contains('jq-liquid-glass')).toBe(true)

  appearance.setGlassEnabled(false)
  expect(localStorage.getItem('jq-liquid-glass')).toBe('off')
  expect(document.documentElement.classList.contains('jq-liquid-glass')).toBe(false)

  vi.resetModules()
  const restored = await import('@/theme/appearance')
  restored.initAppearance()
  expect(restored.glassEnabled.value).toBe(false)
})
