<template>
  <IonPage>
    <IonHeader class="ion-no-border">
      <IonToolbar class="home-toolbar">
        <div class="home-toolbar-inner">
          <MenuToggleButton />
          <span>首页</span>
          <RouterLink class="settings-link jq-glass" to="/setting" aria-label="设置" title="设置">
            <IonIcon :icon="settingsOutline" aria-hidden="true" />
          </RouterLink>
        </div>
      </IonToolbar>
    </IonHeader>
    <IonContent>
      <main class="dashboard desktop-page-content">
        <header class="dashboard-heading">
          <div>
            <p class="dashboard-eyebrow">JQ VIEWER</p>
            <h1>阅读工作台</h1>
          </div>
          <RouterLink class="dashboard-history" to="/history">
            <IonIcon :icon="timeOutline" aria-hidden="true" />
            阅读历史
          </RouterLink>
        </header>

        <div class="dashboard-primary">
          <section class="dashboard-card search-card" aria-labelledby="home-search-title">
            <span class="card-icon"><IonIcon :icon="searchOutline" aria-hidden="true" /></span>
            <h2 id="home-search-title">搜索漫画</h2>
            <p class="card-description">用关键词找作品，或输入漫画 ID 直达详情。</p>
            <KeywordSearchBar @search="handleSearch" />
          </section>

          <section class="dashboard-card resume-card" aria-labelledby="home-resume-title">
            <div class="resume-heading">
              <span class="card-icon"><IonIcon :icon="bookOutline" aria-hidden="true" /></span>
              <h2 id="home-resume-title">继续阅读</h2>
            </div>
            <template v-if="resume">
              <p class="resume-title">{{ resume.item.albumTitle }}</p>
              <p class="card-description">{{ resumeDescription }}</p>
              <p v-if="resume.totalPages > 0" class="resume-percent">
                {{ Math.min(100, Math.round((resume.page / resume.totalPages) * 100))
                }}<span>%</span>
              </p>
              <progress
                v-if="resume.totalPages > 0"
                :value="resume.page"
                :max="resume.totalPages"
                aria-label="阅读进度"
              />
              <button
                class="resume-action"
                type="button"
                :disabled="openingResume"
                @click="openResume"
              >
                {{ openingResume ? '正在打开…' : '继续阅读' }}
                <IonIcon :icon="arrowForwardOutline" aria-hidden="true" />
              </button>
              <p v-if="resumeError" class="resume-error" role="alert">{{ resumeError }}</p>
            </template>
            <template v-else>
              <p v-if="historyLoading" class="card-description" role="status">正在读取进度…</p>
              <p v-else class="card-description">打开漫画开始阅读，进度会保存在这里。</p>
              <RouterLink class="resume-action secondary" to="/history">
                查看历史 <IonIcon :icon="arrowForwardOutline" aria-hidden="true" />
              </RouterLink>
            </template>
          </section>
        </div>

        <section aria-labelledby="home-workspace-title">
          <header class="section-heading">
            <h2 id="home-workspace-title">快捷入口</h2>
            <span>发现、收藏与离线管理</span>
          </header>
          <div class="workspace-grid">
            <RouterLink v-for="item in shortcuts" :key="item.label" :to="item.to" class="shortcut">
              <span class="shortcut-icon"><IonIcon :icon="item.icon" aria-hidden="true" /></span>
              <span class="shortcut-text">
                <strong>{{ item.label }}</strong>
                <span>{{ item.description }}</span>
              </span>
              <IonIcon class="shortcut-arrow" :icon="chevronForwardOutline" aria-hidden="true" />
            </RouterLink>
          </div>
        </section>

        <section v-if="recentItems.length" aria-labelledby="home-recent-title">
          <header class="section-heading">
            <h2 id="home-recent-title">最近浏览</h2>
            <RouterLink class="recent-all" to="/history">全部历史</RouterLink>
          </header>
          <div class="recent-list">
            <RouterLink
              v-for="item in recentItems"
              :key="item.albumId"
              :to="recentLocation(item)"
              class="recent-row"
            >
              <span class="shortcut-icon"><IonIcon :icon="bookOutline" aria-hidden="true" /></span>
              <span class="recent-copy">
                <strong>{{ item.albumTitle }}</strong>
                <span v-if="item.chapterTitle">{{ item.chapterTitle }}</span>
              </span>
              <IonIcon :icon="chevronForwardOutline" aria-hidden="true" />
            </RouterLink>
          </div>
        </section>
      </main>
    </IonContent>
  </IonPage>
</template>

<script setup lang="ts">
defineOptions({ name: 'HomePage' })

import { IonContent, IonHeader, IonIcon, IonPage, IonToolbar } from '@ionic/vue'
import {
  arrowForwardOutline,
  bookOutline,
  chevronForwardOutline,
  compassOutline,
  downloadOutline,
  folderOpenOutline,
  heartOutline,
  searchOutline,
  settingsOutline,
  timeOutline,
} from 'ionicons/icons'
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MenuToggleButton from '@/components/common/MenuToggleButton.vue'
import KeywordSearchBar from '@/components/search/KeywordSearchBar.vue'
import {
  latestReadingResume,
  readingResumeLocation,
  type ReadingResume,
} from '@/services/ContinueReadingService'
import { HistoryService } from '@/services/HistoryService'
import type { BrowseHistoryItem, SearchQuery } from '@/services/JmcomicTypes'

const route = useRoute()
const router = useRouter()
const searchFocusRequested = inject('homeSearchFocusRequested', ref(false))
const resume = ref<ReadingResume | null>(null)
const recentItems = ref<BrowseHistoryItem[]>([])
const historyLoading = ref(true)
const openingResume = ref(false)
const resumeError = ref('')
let active = true

const shortcuts = [
  { to: '/category', icon: compassOutline, label: '分类浏览', description: '按类型与时间筛选' },
  { to: '/favorite', icon: heartOutline, label: '收藏夹', description: '查看在线与离线收藏' },
  { to: '/download', icon: downloadOutline, label: '下载管理', description: '查看任务和离线章节' },
  {
    to: { path: '/download', query: { view: 'export' } },
    icon: folderOpenOutline,
    label: '本地文件',
    description: '阅读或导入 PDF、CBZ',
  },
]

const resumeDescription = computed(() => {
  const current = resume.value
  if (!current) return ''
  const page =
    current.totalPages > 0
      ? `第 ${current.page} / ${current.totalPages} 页`
      : `第 ${current.page} 页`
  const chapter = current.item.chapterTitle
  return chapter && chapter !== current.item.albumTitle ? `${chapter} · ${page}` : page
})

async function openResume() {
  if (!resume.value || openingResume.value) return
  openingResume.value = true
  resumeError.value = ''
  try {
    const target = await readingResumeLocation(resume.value)
    if (!active || route.path !== '/home') return
    if (target) await router.push(target)
    else resumeError.value = '原阅读文件已不可用，可从历史或下载管理中重新打开。'
  } catch {
    resumeError.value = '暂时无法打开，请确认网络或本地文件是否可用。'
  } finally {
    openingResume.value = false
  }
}

async function focusSearch() {
  if (route.path !== '/home' || !searchFocusRequested.value) return
  await nextTick()
  document.getElementById('home-search-input')?.focus()
  searchFocusRequested.value = false
}

function recentLocation(item: BrowseHistoryItem) {
  return {
    path: `/album/${item.albumId}`,
    query: {
      title: item.albumTitle,
      coverUrl: item.coverUrl,
      authors: item.authors.replace(/\s*\/\s*/g, ','),
      ...(item.chapterId ? { chapterId: item.chapterId } : {}),
    },
  }
}

onMounted(async () => {
  void focusSearch()
  const history = await HistoryService.getBrowseHistory(30)
  if (active) {
    const items = history?.items ?? []
    resume.value = latestReadingResume(items)
    const albumIds = new Set<string>()
    recentItems.value = items
      .filter((item) => {
        if (!item.albumId || albumIds.has(item.albumId)) return false
        albumIds.add(item.albumId)
        return true
      })
      .slice(0, 4)
    historyLoading.value = false
  }
})
watch(searchFocusRequested, focusSearch)
onBeforeUnmount(() => {
  active = false
})

function handleSearch(query: SearchQuery) {
  void router.push({
    path: '/search',
    query: {
      keyword: query.keyword ?? '',
      orderBy: query.orderBy,
      time: query.time,
      searchMainTag: String(query.searchMainTag),
      page: '1',
    },
  })
}
</script>

<style scoped>
.home-toolbar {
  --background: var(--jq-page);
  --min-height: 56px;
}

.home-toolbar-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding-inline: clamp(14px, 3vw, 30px);
  color: var(--jq-text);
  font-size: 15px;
  font-weight: 650;
}

.settings-link,
.dashboard-history {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  border-radius: 15px;
  background: var(--jq-card);
  color: var(--jq-text);
  text-decoration: none;
}

.settings-link {
  --jq-glass-radius: 50%;
  width: 42px;
  margin-inline-start: auto;
  border-radius: var(--jq-glass-radius);
  font-size: 19px;
}

.dashboard {
  --desktop-page-max-width: 1240px;
  display: grid;
  gap: clamp(20px, 3vw, 34px);
  width: min(100%, 1240px);
  margin-inline: auto;
  padding: clamp(16px, 4vw, 40px) clamp(14px, 3vw, 28px) 28px;
}

@media (max-width: 480px) {
  .dashboard-card .card-icon {
    display: none;
  }

  .dashboard-card h2 {
    margin-top: 0;
  }
}

.dashboard-heading,
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: end;
  flex-wrap: wrap;
  gap: 8px 16px;
}

.dashboard-eyebrow {
  margin: 0 0 6px;
  color: var(--jq-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.18em;
}

.dashboard-heading h1 {
  margin: 0;
  font-size: clamp(30px, 4.6vw, 48px);
  font-weight: 720;
  letter-spacing: -0.045em;
  line-height: 1.12;
}

.dashboard-history {
  padding: 0 13px;
  font-size: 13px;
}

.dashboard-primary,
.workspace-grid {
  display: grid;
  gap: 12px;
  align-items: start;
}

.dashboard-card {
  align-self: stretch;
  min-width: 0;
  padding: clamp(16px, 2.8vw, 26px);
  border-radius: 30px;
  background: var(--jq-card);
  box-shadow: var(--jq-dashboard-shadow);
}

.resume-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}

.resume-card::before {
  position: absolute;
  z-index: -1;
  inset: -50% -43% -55% 68%;
  border-radius: 46% 0 0 49%;
  background: var(--jq-accent-soft);
  opacity: 0.76;
  content: '';
}

.resume-heading {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 12px;
}

.resume-heading h2 {
  margin: 0;
}

.card-icon,
.shortcut-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 15px;
  background: var(--jq-block);
  color: var(--jq-muted);
  font-size: 20px;
}

.dashboard-card h2 {
  margin: 13px 0 5px;
  font-size: 20px;
  font-weight: 700;
}

.card-description {
  margin: 0 0 13px;
  color: var(--jq-muted);
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.resume-title {
  display: -webkit-box;
  overflow: hidden;
  margin: 9px 0 4px;
  font-size: clamp(17px, 2.2vw, 23px);
  font-weight: 650;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.resume-percent {
  margin: 14px 0 8px;
  font-size: 36px;
  font-variant-numeric: tabular-nums;
  font-weight: 730;
  line-height: 1;
}

.resume-percent span {
  margin-inline-start: 2px;
  color: var(--jq-muted);
  font-size: 17px;
}

.resume-card progress {
  display: block;
  width: 100%;
  height: 7px;
  margin: 0 0 14px;
  appearance: none;
  border: 0;
  border-radius: 10px;
  background: var(--jq-inset);
  overflow: hidden;
}

.resume-card progress::-webkit-progress-bar {
  background: var(--jq-inset);
}

.resume-card progress::-webkit-progress-value {
  border-radius: 10px;
  background: var(--ion-color-primary);
}

.resume-card progress::-moz-progress-bar {
  border-radius: 10px;
  background: var(--ion-color-primary);
}

.resume-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 14px;
  border-radius: 14px;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
  font-size: 13px;
  font-weight: 650;
  text-decoration: none;
}

.resume-action.secondary {
  background: var(--jq-block);
  color: var(--jq-text);
}

.resume-error {
  margin: 10px 0 0;
  color: var(--ion-color-danger);
  font-size: 12px;
}

.section-heading {
  margin: 0 2px 10px;
}

.section-heading h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
}

.section-heading > span {
  color: var(--jq-muted);
  font-size: 12px;
}

.workspace-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.shortcut {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 68px;
  padding: 10px;
  border-radius: var(--jq-radius-lg);
  background: var(--jq-card);
  box-shadow: var(--jq-dashboard-shadow);
  color: var(--jq-text);
  text-decoration: none;
}

.shortcut-icon {
  width: 36px;
  height: 36px;
  border-radius: 13px;
  font-size: 18px;
}

.shortcut-text {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.shortcut-text strong {
  font-size: 14px;
}

.shortcut-text > span {
  color: var(--jq-muted);
  font-size: 11px;
  line-height: 1.35;
}

.shortcut-arrow {
  display: none;
  flex: none;
  color: var(--jq-muted);
}

.recent-all {
  color: var(--ion-color-primary);
  font-size: 13px;
  text-decoration: none;
}

.recent-list {
  display: grid;
  gap: 5px;
  padding: 7px;
  border-radius: var(--jq-radius-xl);
  background: var(--jq-card);
  box-shadow: var(--jq-dashboard-shadow);
}

.recent-row {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  padding: 9px 12px;
  border-radius: 17px;
  color: var(--jq-text);
  text-decoration: none;
}

.recent-row:nth-child(odd),
.recent-row:hover {
  background: var(--jq-block);
}

.recent-copy {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.recent-copy > * {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-copy > span {
  color: var(--jq-muted);
  font-size: 12px;
}

@media (hover: hover) {
  .shortcut:hover,
  .dashboard-history:hover,
  .settings-link:hover {
    background: var(--jq-inset);
  }
}

@container (min-width: 680px) {
  .dashboard-primary {
    grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  }

  .shortcut {
    padding: 14px;
  }

  .shortcut-arrow {
    display: block;
  }
}

@media (min-width: 960px) {
  .home-toolbar {
    display: none;
  }
}

@container (min-width: 950px) {
  .workspace-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
