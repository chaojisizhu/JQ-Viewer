import {
  cloudDownload,
  compass,
  compassOutline,
  downloadOutline,
  grid,
  heart,
  heartOutline,
  homeOutline,
  settingsOutline,
  timeOutline,
} from 'ionicons/icons'

export const mainNavigation = [
  { path: '/home', label: '首页', icon: homeOutline, dockIcon: grid },
  { path: '/category', label: '分类', icon: compassOutline, dockIcon: compass },
  { path: '/favorite', label: '收藏', icon: heartOutline, dockIcon: heart },
  { path: '/download', label: '下载', icon: downloadOutline, dockIcon: cloudDownload },
  { path: '/history', label: '历史', icon: timeOutline, dockIcon: null },
  { path: '/setting', label: '设置', icon: settingsOutline, dockIcon: null },
] as const

export function mainDestinationFor(path: string): string {
  if (path === '/search' || path === '/') return '/home'
  return path
}
