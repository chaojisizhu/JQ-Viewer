<template>
  <div class="search-content">
    <div v-if="props.modeSelect" class="toolbar-row">
      <div class="mode-switch" role="group" aria-label="输入模式">
        <button
          type="button"
          class="mode-btn"
          :class="{ active: !mode }"
          :aria-pressed="!mode"
          @click="mode = ''"
        >
          关键词
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: mode === 'single-mode' }"
          :aria-pressed="mode === 'single-mode'"
          @click="mode = 'single-mode'"
        >
          漫画 ID
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: mode === 'batch-mode' }"
          :aria-pressed="mode === 'batch-mode'"
          @click="mode = 'batch-mode'"
        >
          批量解析
        </button>
      </div>
      <button type="button" class="help-btn" aria-label="搜索帮助" @click="showHelp">
        <IonIcon :icon="helpCircleOutline" aria-hidden="true" />
      </button>
    </div>
    <form class="searchbar-wrap" @submit.prevent="emitSearch">
      <div class="searchbar-box">
        <input
          v-if="mode !== 'batch-mode'"
          id="home-search-input"
          v-model="query.keyword"
          class="keyword-input"
          :placeholder="mode ? '输入 ID 或粘贴含 ID 的文本' : '输入关键词或漫画 ID'"
          :aria-label="mode ? '漫画 ID' : '关键词或漫画 ID'"
          autocomplete="off"
          enterkeyhint="search"
          @focus="handleNativeFocus"
          @blur="handleNativeBlur"
          @input="handleNativeInput"
          @keydown.esc="showHistory = false"
        />
        <textarea
          v-else
          id="home-search-input"
          v-model="query.keyword"
          class="batch-textarea"
          aria-label="批量解析原文"
          placeholder="输入或粘贴多行文本提取 ID"
          rows="3"
          spellcheck="false"
        />
      </div>
      <button
        type="submit"
        class="search-trigger-btn"
        :aria-label="mode === 'batch-mode' ? '开始批量解析' : '搜索'"
        :disabled="submitting || uploading || !query.keyword?.trim()"
      >
        <IonSpinner v-if="submitting" name="crescent" aria-label="正在搜索" />
        <IonIcon v-else :icon="searchOutline" aria-hidden="true" />
      </button>
      <SearchHistoryDropdown
        v-if="!mode"
        :visible="showHistory"
        :items="HistoryService.getSearchHistory('keyword-search')"
        :filter-text="query.keyword"
        @select="onHistorySelect"
        @clear="onHistoryClear"
      />
    </form>
    <div v-if="mode === 'batch-mode' && ocrEnabled" class="search-tools">
      <button type="button" class="more-toggle-btn" :disabled="uploading" @click="handleUpload">
        <IonIcon :icon="imageOutline" aria-hidden="true" />
        {{ uploading ? '正在识别…' : '从图片识别' }}
      </button>
    </div>
    <button
      v-if="!mode"
      type="button"
      class="more-toggle-btn"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <IonIcon :icon="optionsOutline" aria-hidden="true" />
      <span>搜索选项</span>
      <IonIcon
        :icon="chevronDownOutline"
        class="expand-icon"
        :class="{ expanded }"
        aria-hidden="true"
      />
    </button>

    <div v-if="expanded && !mode" class="option-panel">
      <section class="option-section">
        <div class="option-title">排序</div>
        <div class="option-group">
          <button
            v-for="option in ORDER_BY_OPTIONS"
            :key="option.value"
            type="button"
            class="option-chip"
            :class="{ active: query.orderBy === option.value }"
            :aria-pressed="query.orderBy === option.value"
            @click="query.orderBy = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </section>

      <section class="option-section">
        <div class="option-title">时间范围</div>
        <div class="option-group">
          <button
            v-for="option in TIME_OPTIONS"
            :key="option.value"
            type="button"
            class="option-chip"
            :class="{ active: query.time === option.value }"
            :aria-pressed="query.time === option.value"
            @click="query.time = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </section>

      <section class="option-section">
        <div class="option-title">搜索方式</div>
        <div class="option-group">
          <button
            v-for="option in SEARCH_MAIN_TAG_OPTIONS"
            :key="option.value"
            type="button"
            class="option-chip"
            :class="{ active: query.searchMainTag === option.value }"
            :aria-pressed="query.searchMainTag === option.value"
            @click="query.searchMainTag = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'KeywordSearchBar' })

const props = withDefaults(
  defineProps<{
    modeSelect?: boolean
  }>(),
  {
    modeSelect: true,
  },
)
const emit = defineEmits<{
  search: [query: SearchQuery]
}>()
import { onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IonIcon, IonSpinner } from '@ionic/vue'
import { createAppAlert } from '@/services/AppAlertService'
import {
  chevronDownOutline,
  helpCircleOutline,
  imageOutline,
  optionsOutline,
  searchOutline,
} from 'ionicons/icons'
import { ORDER_BY_OPTIONS, SEARCH_MAIN_TAG_OPTIONS, TIME_OPTIONS } from '@/constants/searchOptions'
import type { AlbumDetail, SearchQuery } from '@/services/JmcomicTypes'
import { JmcomicService, sanitizeError, showToast } from '@/services/JmcomicService'
import type { SearchHistoryItem } from '@/services/HistoryService'
import { HistoryService } from '@/services/HistoryService'
import { SettingsStore } from '@/services/SettingsService'
import SearchHistoryDropdown from '@/components/history/SearchHistoryDropdown.vue'

const router = useRouter()

const mode = ref('')
const showHistory = ref(false)
const submitting = ref(false)
const uploading = ref(false)
let blurTimer: ReturnType<typeof setTimeout> | null = null
let active = true

const expanded = ref(false)
watch(mode, () => {
  showHistory.value = false
})

const query = reactive<SearchQuery>({
  keyword: '',
  orderBy: 'mr',
  time: 'a',
  searchMainTag: 0,
})

const emitSearch = async () => {
  const originalKeyword = (query.keyword ?? '').trim()
  if (!originalKeyword || submitting.value || uploading.value) return
  const selectedMode = mode.value
  showHistory.value = false

  // 解析模式 → 记录解析历史（异步 fire-and-forget）
  if (selectedMode === 'single-mode' || selectedMode === 'batch-mode') {
    void HistoryService.addParseHistory(originalKeyword, selectedMode)
  }

  // 记录搜索历史（仅普通搜索模式，解析模式不走搜索历史）
  if (!selectedMode) {
    HistoryService.addSearchHistory('keyword-search', originalKeyword)
  }

  if (selectedMode === 'batch-mode') {
    submitting.value = true
    try {
      const bpKey = `bp-${Date.now()}`
      sessionStorage.setItem(`batch-parse-text:${bpKey}`, originalKeyword)
      await router.push({ path: '/batch-parse', query: { key: bpKey } })
    } catch (error) {
      await showToast(sanitizeError(error, '打开批量解析失败'), 'danger')
    } finally {
      submitting.value = false
    }
    return
  }

  const parsed = { ...query, keyword: originalKeyword }
  if (selectedMode === 'single-mode') {
    const ids = Array.from(new Set(originalKeyword.match(/\d+/g) ?? []))
    if (ids.length !== 1) {
      await showToast(ids.length ? '检测到多个 ID，请使用批量解析' : '未找到漫画 ID', 'medium')
      return
    }
    parsed.keyword = ids[0]
  }

  const albumId = (parsed.keyword ?? '').trim()
  if (/^\d+$/.test(albumId)) {
    submitting.value = true
    try {
      let album: AlbumDetail
      try {
        album = await JmcomicService.getAlbum(albumId)
        if (!album || String(album.id ?? '').trim() !== albumId || !album.title?.trim()) {
          throw new Error('invalid album detail')
        }
      } catch {
        if (active) await showToast('本子不存在', 'danger')
        return
      }
      if (!active) return
      await router.push({
        path: `/album/${albumId}`,
        query: {
          title: album.title,
          coverUrl: album.image,
          authors: album.authors?.join(',') ?? '',
        },
      })
    } catch (error) {
      await showToast(sanitizeError(error, '打开详情失败'), 'danger')
    } finally {
      submitting.value = false
    }
    return
  }

  emit('search', parsed)
}

const ocrEnabled = ref(SettingsStore.getOcrEnabled())

async function handleUpload() {
  if (uploading.value) return
  uploading.value = true
  try {
    const result = await JmcomicService.pickImageAndOcr()
    if (!active || mode.value !== 'batch-mode') return
    if (result.text) {
      const current = (query.keyword ?? '').trim()
      query.keyword = current ? current + '\n' + result.text : result.text
      await showToast('识别完成，可先校对再提交', 'success')
    } else if (result.error) {
      await showToast(sanitizeError(result.error, '识别失败'), 'danger')
    }
    // 用户取消选择图片（text 为空且无 error）→ 不提示
  } catch (e) {
    await showToast(sanitizeError(e, '识别失败'), 'danger')
  } finally {
    uploading.value = false
  }
}

async function showHelp() {
  const alert = await createAppAlert({
    tone: 'info',
    header: '使用帮助',
    message: [
      '【单个解析】',
      '输入一个数字 ID，或粘贴仅含一个 ID 的文本，直接打开对应漫画。',
      '',
      '【批量解析】',
      '粘贴多行文本，自动从每行提取 ID，跳转到批量处理页面。',
      '从图片识别后，可以先检查或编辑识别结果再提交。',
      '',
      '【搜索选项】',
      '排序：最新 / 最多观看 / 图片最多 / 最多喜欢',
      '时间范围：今日 / 本周 / 本月 / 全部时间',
      '搜索方式：站内搜索 / 作品 / 作者 / 标签 / 登场人物',
    ].join('\n'),
    buttons: [{ text: '知道了', role: 'cancel' }],
  })
  await alert.present()
}

// --- 搜索历史下拉 ---

const handleNativeFocus = () => {
  if (blurTimer) clearTimeout(blurTimer)
  showHistory.value = true
}

const handleNativeBlur = () => {
  if (blurTimer) clearTimeout(blurTimer)
  blurTimer = setTimeout(() => {
    showHistory.value = false
  }, 200)
}

const handleNativeInput = () => {
  showHistory.value = true
}

const onHistorySelect = (item: SearchHistoryItem) => {
  query.keyword = item.keyword
  showHistory.value = false
  if (blurTimer) {
    clearTimeout(blurTimer)
    blurTimer = null
  }
}

const onHistoryClear = () => {
  HistoryService.clearSearchHistory('keyword-search')
  showHistory.value = false
}

onBeforeUnmount(() => {
  active = false
  if (blurTimer) clearTimeout(blurTimer)
})
</script>

<style scoped>
.search-content {
  display: grid;
  gap: 10px;
  min-width: 0;
}

.toolbar-row,
.search-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.mode-switch {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 3px;
  padding: 4px;
  border-radius: 16px;
  background: var(--jq-block);
}

.mode-btn,
.option-chip,
.more-toggle-btn,
.help-btn,
.search-trigger-btn {
  border: 0;
  cursor: pointer;
}

.mode-btn,
.option-chip {
  min-height: 34px;
  padding: 4px 10px;
  border-radius: 12px;
  background: transparent;
  color: var(--jq-muted);
  font-size: 13px;
  white-space: nowrap;
}

.mode-btn.active,
.option-chip.active {
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  font-weight: 600;
}

.searchbar-wrap {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 5px;
  border-radius: 17px;
  background: var(--jq-block);
}

.searchbar-wrap:focus-within {
  outline: 2px solid var(--ion-color-primary);
  outline-offset: 2px;
}

.searchbar-box {
  flex: 1;
  min-width: 0;
}

.keyword-input,
.batch-textarea {
  display: block;
  width: 100%;
  min-height: 42px;
  padding: 9px 8px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--jq-text);
  font: inherit;
  font-size: 15px;
  outline: 0;
}

.keyword-input:focus-visible,
.batch-textarea:focus-visible {
  outline: 0;
}

.batch-textarea {
  min-height: 74px;
  resize: vertical;
}

.keyword-input::placeholder,
.batch-textarea::placeholder {
  color: var(--jq-muted);
}

.search-trigger-btn,
.help-btn {
  display: grid;
  flex: none;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 13px;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  font-size: 20px;
}

.search-trigger-btn ion-spinner {
  width: 20px;
  height: 20px;
  color: inherit;
}

.search-trigger-btn:disabled {
  background: var(--jq-inset);
  color: var(--jq-muted);
}

.help-btn {
  width: 36px;
  height: 36px;
  background: transparent;
  color: var(--jq-muted);
}

.more-toggle-btn {
  display: inline-flex;
  justify-self: start;
  align-items: center;
  gap: 5px;
  min-height: 34px;
  padding: 0 7px;
  border-radius: 11px;
  background: transparent;
  color: var(--jq-muted);
  font-size: 12px;
}

.more-toggle-btn:hover,
.help-btn:hover {
  background: var(--jq-block);
  color: var(--jq-text);
}

.expand-icon.expanded {
  transform: rotate(180deg);
}

.option-panel {
  display: grid;
  gap: 12px;
  padding: 12px;
  border-radius: var(--jq-radius-lg);
  background: var(--jq-block);
}

.option-title {
  margin-bottom: 5px;
  color: var(--jq-muted);
  font-size: 12px;
  font-weight: 600;
}

.option-group {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.option-chip:not(.active) {
  background: var(--jq-card);
}
</style>
