import type { RouteLocationRaw } from 'vue-router'
import { ChapterSourceService } from './ChapterSourceService'
import type { BrowseHistoryItem } from './JmcomicTypes'
import { ReadingProgressService } from './ReadingProgressService'

export interface ReadingResume {
  item: BrowseHistoryItem
  scope: 'chapter' | 'file'
  page: number
  totalPages: number
  updatedAt: number
}

export function latestReadingResume(history: readonly BrowseHistoryItem[]): ReadingResume | null {
  let latest: ReadingResume | null = null
  for (const item of history) {
    const chapter = ReadingProgressService.getChapter(item.albumId, item.chapterId)
    const file = item.fileId ? ReadingProgressService.getFile(item.fileId) : null
    const useFile = file && (!chapter || file.updatedAt >= chapter.updatedAt)
    const progress = useFile ? file : chapter
    if (progress && (!latest || progress.updatedAt > latest.updatedAt)) {
      latest = { ...progress, item, scope: useFile ? 'file' : 'chapter' }
    }
  }
  return latest
}

export async function readingResumeLocation(
  resume: ReadingResume,
): Promise<RouteLocationRaw | null> {
  const { item, page } = resume
  if (resume.scope === 'file' && item.fileId) {
    const file = await ChapterSourceService.resolveFile(item.fileId)
    return file ? ChapterSourceService.fileReaderLocation(file, page) : null
  }
  const source = await ChapterSourceService.resolve(item.albumId, item.chapterId)
  return source ? ChapterSourceService.readerLocation(source, item, page) : null
}
