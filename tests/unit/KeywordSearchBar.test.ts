/* eslint-disable vue/one-component-per-file -- test-only Ionic and child-component fixtures */
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  router: { push: vi.fn((_location: unknown) => Promise.resolve()) },
  getAlbum: vi.fn(),
  pickImageAndOcr: vi.fn(),
  getOcrEnabled: vi.fn(),
  showToast: vi.fn(() => Promise.resolve()),
}))

vi.mock('vue-router', () => ({
  useRouter: () => mocks.router,
}))

vi.mock('@ionic/vue', () => ({
  IonIcon: defineComponent({
    name: 'IonIcon',
    setup() {
      return () => h('span')
    },
  }),
  IonSpinner: defineComponent({ name: 'IonSpinner', render: () => h('span') }),
  alertController: { create: vi.fn() },
}))

vi.mock('@/services/JmcomicService', () => ({
  JmcomicService: { getAlbum: mocks.getAlbum, pickImageAndOcr: mocks.pickImageAndOcr },
  sanitizeError: vi.fn((error: unknown, fallback: string) => String(error || fallback)),
  showToast: mocks.showToast,
}))

vi.mock('@/services/HistoryService', () => ({
  HistoryService: {
    addParseHistory: vi.fn(),
    addSearchHistory: vi.fn(),
    getSearchHistory: vi.fn(() => []),
    clearSearchHistory: vi.fn(),
  },
}))

vi.mock('@/services/SettingsService', () => ({
  SettingsStore: { getOcrEnabled: mocks.getOcrEnabled },
}))

vi.mock('@/components/history/SearchHistoryDropdown.vue', () => ({
  default: defineComponent({ name: 'SearchHistoryDropdown', setup: () => () => null }),
}))

import KeywordSearchBar from '@/components/search/KeywordSearchBar.vue'

const album = {
  id: '123',
  title: '测试本子',
  image: 'cover.jpg',
  authors: ['作者'],
}

describe('KeywordSearchBar 数字 ID 导航', () => {
  beforeEach(() => {
    mocks.router.push.mockReset()
    mocks.router.push.mockResolvedValue(undefined)
    mocks.getAlbum.mockReset()
    mocks.pickImageAndOcr.mockReset()
    mocks.getOcrEnabled.mockReturnValue(false)
    mocks.showToast.mockClear()
  })

  test('有效纯数字输入直接进入详情页', async () => {
    mocks.getAlbum.mockResolvedValue(album)
    const wrapper = mount(KeywordSearchBar)

    await wrapper.find('input').setValue('123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.router.push).toHaveBeenCalledWith({
      path: '/album/123',
      query: { title: '测试本子', coverUrl: 'cover.jpg', authors: '作者' },
    })
    expect(wrapper.emitted('search')).toBeUndefined()
  })

  test('单个解析提取到有效 ID 后直接进入详情页', async () => {
    mocks.getAlbum.mockResolvedValue(album)
    const wrapper = mount(KeywordSearchBar)

    await wrapper.findAll('.mode-btn')[1].trigger('click')
    await wrapper.find('input').setValue('abc123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.getAlbum).toHaveBeenCalledWith('123')
    expect(mocks.router.push).toHaveBeenCalledWith(expect.objectContaining({ path: '/album/123' }))
    expect(wrapper.emitted('search')).toBeUndefined()
  })

  test('无效数字 ID 只提示本子不存在，不发生跳转', async () => {
    mocks.getAlbum.mockRejectedValue(new Error('not found'))
    const wrapper = mount(KeywordSearchBar)

    await wrapper.find('input').setValue('999')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.showToast).toHaveBeenCalledWith('本子不存在', 'danger')
    expect(mocks.router.push).not.toHaveBeenCalled()
    expect(wrapper.emitted('search')).toBeUndefined()
  })

  test('返回空详情对象时只提示本子不存在，不发生跳转', async () => {
    mocks.getAlbum.mockResolvedValue({ id: '', title: '' })
    const wrapper = mount(KeywordSearchBar)

    await wrapper.find('input').setValue('999')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.showToast).toHaveBeenCalledWith('本子不存在', 'danger')
    expect(mocks.router.push).not.toHaveBeenCalled()
    expect(wrapper.emitted('search')).toBeUndefined()
  })

  test('详情缺少作者字段时仍然导航', async () => {
    mocks.getAlbum.mockResolvedValue({ ...album, authors: undefined })
    const wrapper = mount(KeywordSearchBar)

    await wrapper.find('input').setValue('123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.router.push).toHaveBeenCalledWith({
      path: '/album/123',
      query: { title: '测试本子', coverUrl: 'cover.jpg', authors: '' },
    })
    expect(mocks.showToast).not.toHaveBeenCalled()
  })

  test('导航失败不会误报本子不存在', async () => {
    mocks.getAlbum.mockResolvedValue(album)
    mocks.router.push.mockRejectedValue(new Error('navigation failed'))
    const wrapper = mount(KeywordSearchBar)

    await wrapper.find('input').setValue('123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(mocks.showToast).toHaveBeenCalledWith('Error: navigation failed', 'danger')
    expect(mocks.showToast).not.toHaveBeenCalledWith('本子不存在', 'danger')
  })

  test('普通关键词仍发出搜索事件', async () => {
    const wrapper = mount(KeywordSearchBar)

    await wrapper.find('input').setValue('作者')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.emitted('search')).toHaveLength(1)
    expect(mocks.getAlbum).not.toHaveBeenCalled()
  })
  test('空白输入不发起搜索', async () => {
    const wrapper = mount(KeywordSearchBar)

    await wrapper.get('input').setValue('   ')
    expect(wrapper.get('.search-trigger-btn').attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('search')).toBeUndefined()
    expect(mocks.getAlbum).not.toHaveBeenCalled()
  })

  test('单个 ID 模式不会把多个数字拼成一个 ID', async () => {
    const wrapper = mount(KeywordSearchBar)

    await wrapper.findAll('.mode-btn')[1].trigger('click')
    await wrapper.get('input').setValue('JM123 / JM456')
    await wrapper.get('form').trigger('submit')

    expect(mocks.showToast).toHaveBeenCalledWith('检测到多个 ID，请使用批量解析', 'medium')
    expect(mocks.getAlbum).not.toHaveBeenCalled()
  })

  test('进行中的 ID 查询拒绝重复提交', async () => {
    let finish: (value: typeof album) => void = () => undefined
    mocks.getAlbum.mockReturnValue(
      new Promise<typeof album>((resolve) => {
        finish = resolve
      }),
    )
    const wrapper = mount(KeywordSearchBar)

    await wrapper.get('input').setValue('123')
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(mocks.getAlbum).toHaveBeenCalledTimes(1)

    finish(album)
    await flushPromises()
    expect(mocks.router.push).toHaveBeenCalledTimes(1)
  })

  test('OCR 结果可校对后再进入批量解析', async () => {
    mocks.getOcrEnabled.mockReturnValue(true)
    mocks.pickImageAndOcr.mockResolvedValue({ text: 'JM123' })
    const wrapper = mount(KeywordSearchBar)

    await wrapper.findAll('.mode-btn')[2].trigger('click')
    await wrapper.get('.search-tools button').trigger('click')
    await flushPromises()

    expect(wrapper.get('textarea').element.value).toBe('JM123')
    expect(mocks.router.push).not.toHaveBeenCalled()
    await wrapper.get('textarea').setValue('JM456')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    const location = mocks.router.push.mock.calls[0]?.[0] as { query: { key: string } }
    expect(sessionStorage.getItem(`batch-parse-text:${location.query.key}`)).toBe('JM456')
  })
})
