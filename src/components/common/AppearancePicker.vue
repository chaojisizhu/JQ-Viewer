<template>
  <div class="appearance">
    <div class="appearance-text">
      <strong>主题模式</strong>
      <span>跟随系统，或固定使用浅色／深色</span>
    </div>
    <div class="appearance-options" role="group" aria-label="外观模式">
      <button
        v-for="option in options"
        :key="option.mode"
        type="button"
        :aria-pressed="appearanceMode === option.mode"
        @click="setAppearanceMode(option.mode)"
      >
        <span class="appearance-preview" :class="`preview-${option.mode}`" aria-hidden="true">
          <span class="preview-sidebar" />
          <span class="preview-content">
            <span class="preview-title" />
            <span class="preview-card" />
            <span class="preview-cards"><span /><span /></span>
          </span>
        </span>
        <span class="appearance-label">{{ option.label }}</span>
        <span class="appearance-check" aria-hidden="true">
          <IonIcon v-if="appearanceMode === option.mode" :icon="checkmarkOutline" />
        </span>
      </button>
    </div>
    <div class="appearance-glass">
      <div class="appearance-text">
        <strong>液态玻璃</strong>
        <span>底栏和悬浮控件显示下方内容、折射与高光</span>
      </div>
      <button
        class="jq-switch"
        type="button"
        role="switch"
        aria-label="液态玻璃"
        :aria-checked="glassEnabled"
        @click="setGlassEnabled(!glassEnabled)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { checkmarkOutline } from 'ionicons/icons'
import {
  appearanceMode,
  glassEnabled,
  setAppearanceMode,
  setGlassEnabled,
  type AppearanceMode,
} from '@/theme/appearance'

const options: Array<{ mode: AppearanceMode; label: string }> = [
  { mode: 'system', label: '跟随系统' },
  { mode: 'light', label: '浅色' },
  { mode: 'dark', label: '深色' },
]
</script>

<style scoped>
.appearance {
  display: grid;
  gap: 14px;
  padding: 16px;
  border-radius: var(--jq-radius-lg);
  background: var(--jq-card);
}

.appearance-text {
  display: grid;
  gap: 4px;
}

.appearance-text strong {
  font-size: 15px;
  font-weight: 600;
}

.appearance-text span {
  color: var(--jq-muted);
  font-size: 12px;
}

.appearance-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(6px, 1.4vw, 12px);
  width: min(100%, 500px);
}

.appearance-options button {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px 2px;
  min-width: 0;
  padding: 8px;
  border-radius: 16px;
  background: var(--jq-block);
  color: var(--jq-text);
  text-align: start;
  transition:
    background-color 180ms ease,
    transform 280ms var(--jq-motion-spring);
}

.appearance-options button:hover {
  background: var(--jq-inset);
}

.appearance-options button:active {
  transform: scale(0.96);
}

.appearance-preview {
  --preview-page: #efedef;
  --preview-chrome: #dedde4;
  --preview-card: #fffafc;
  --preview-ink: #464d68;
  --preview-blue: #0075eb;
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: 25% 1fr;
  gap: 6%;
  width: 100%;
  aspect-ratio: 1.9;
  padding: 5%;
  border-radius: 9px;
  background: var(--preview-page);
}

.preview-dark {
  --preview-page: #14161d;
  --preview-chrome: #343948;
  --preview-card: #272c37;
  --preview-ink: #c8cfe2;
  --preview-blue: #8abbff;
}

.preview-system {
  --preview-card: linear-gradient(108deg, #fffafc 46%, #272c37 46%);
  background: linear-gradient(108deg, #efedef 50%, #14161d 50%);
}

.preview-sidebar {
  border-radius: 3px;
  background: var(--preview-chrome);
}

.preview-content {
  display: grid;
  grid-template-rows: 12% 1fr 34%;
  gap: 10%;
}

.preview-title {
  width: 46%;
  border-radius: 4px;
  background: var(--preview-ink);
}

.preview-card,
.preview-cards > span {
  border-radius: 4px;
  background: var(--preview-card);
}

.preview-card::before {
  display: block;
  width: 32%;
  height: 45%;
  margin: 8% 0 0 9%;
  border-radius: 4px;
  background: var(--preview-blue);
  content: '';
}

.preview-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8%;
}

.appearance-label {
  font-size: 12px;
  font-weight: 650;
}

.appearance-check {
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border: 1px solid var(--jq-line);
  border-radius: 50%;
  font-size: 12px;
}

[aria-pressed='true'] .appearance-check {
  border-color: transparent;
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
}

.appearance-glass {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-block-start: 13px;
  border-block-start: 1px solid var(--jq-line);
}

@media (prefers-reduced-motion: reduce) {
  .appearance-options button {
    transition: none;
  }
}
</style>
