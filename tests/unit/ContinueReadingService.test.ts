import { beforeEach, describe, expect, test, vi } from 'vitest'
import { ChapterSourceService } from '@/services/ChapterSourceService'
import { latestReadingResume, readingResumeLocation } from '@/services/ContinueReadingService'
import type { BrowseHistoryItem } from '@/services/JmcomicTypes'
import { ReadingProgressService } from '@/services/ReadingProgressService'

const historyItem: BrowseHistoryItem = {
  id: 1,
  albumId: '123',
  albumTitle: '测试漫画',
  coverUrl: '',
  authors: '',
  chapterId: '456',
  chapterTitle: '第一章',
  timestamp: 1,
}

describe('继续阅读', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  test('忽略未读过的记录，以实际阅读时间选择续读位置', () => {
    vi.spyOn(Date, 'now').mockReturnValueOnce(1).mockReturnValueOnce(2)
    ReadingProgressService.recordChapter('789', '321', 2, 10)
    ReadingProgressService.recordChapter('123', '456', 8, 20)

    const resume = latestReadingResume([
      { ...historyItem, id: 3, chapterId: '' },
      { ...historyItem, id: 2, albumId: '789', chapterId: '321' },
      historyItem,
    ])

    expect(resume).toMatchObject({ item: historyItem, scope: 'chapter', page: 8, totalPages: 20 })
  })

  test('已下载章节走与详情页一致的阅读来源，并传入保存的页码', async () => {
    ReadingProgressService.recordChapter('123', '456', 8, 20)
    vi.spyOn(ChapterSourceService, 'resolve').mockResolvedValue({
      kind: 'download',
      task: { totalPages: 20 } as never,
    })
    const resume = latestReadingResume([historyItem])!

    expect(await readingResumeLocation(resume)).toMatchObject({
      path: '/album/123/read/456',
      query: { source: 'download', page: '8' },
    })
  })

  test('缺失的本地文件不会把文件页码误传给网络章节', async () => {
    ReadingProgressService.recordFile(42, 18, 40)
    vi.spyOn(ChapterSourceService, 'resolveFile').mockResolvedValue(null)
    const resume = latestReadingResume([{ ...historyItem, fileId: 42 }])!

    expect(resume).toMatchObject({ scope: 'file', page: 18 })
    expect(await readingResumeLocation(resume)).toBeNull()
    expect(ChapterSourceService.resolveFile).toHaveBeenCalledWith(42)
  })
})
