<template>
  <nav class="mobile-dock jq-glass" aria-label="底部导航">
    <div class="dock-items">
      <span
        class="dock-indicator"
        :class="{
          'dock-indicator-hidden': activeIndex < 0,
          'dock-indicator-pressed': pressedIndex !== null,
        }"
        :style="{ '--dock-index': pressedIndex ?? Math.max(0, activeIndex) }"
        aria-hidden="true"
      />
      <RouterLink
        v-for="(item, index) in destinations"
        :key="item.path"
        :to="item.path"
        :aria-current="activeIndex === index ? 'page' : undefined"
        @pointerdown="setPressed($event, index)"
        @pointercancel="pressedIndex = null"
        @pointerleave="pressedIndex = null"
        @pointerup="pressedIndex = null"
      >
        <span class="dock-icon"><IonIcon :icon="item.dockIcon" aria-hidden="true" /></span>
        <span>{{ item.label }}</span>
      </RouterLink>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { mainDestinationFor, mainNavigation } from '@/constants/mainNavigation'

const route = useRoute()
const destinations = mainNavigation.filter((item) => item.dockIcon !== null)
const activeIndex = computed(() =>
  destinations.findIndex((item) => item.path === mainDestinationFor(route.path)),
)
const pressedIndex = ref<number | null>(null)

function setPressed(event: PointerEvent, index: number) {
  if (event.button === 0) pressedIndex.value = index
}
</script>

<style scoped>
.mobile-dock {
  --jq-glass-radius: 31px;
  width: min(100%, 410px);
  height: var(--jq-dock-height);
  margin-inline: auto;
  padding: 4px 6px;
  border-radius: var(--jq-glass-radius);
  z-index: 0;
}

.dock-items {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  height: 100%;
}

.dock-indicator {
  position: absolute;
  inset: 2px auto 2px 0;
  width: 25%;
  opacity: 1;
  transform: translate3d(calc(var(--dock-index) * 100%), 0, 0);
  transition:
    transform 390ms var(--jq-motion-spring),
    opacity 140ms ease-out;
  pointer-events: none;
}

.dock-indicator::before {
  position: absolute;
  inset: 0 2px;
  border-radius: 25px;
  background: var(--jq-dock-indicator-fill, var(--jq-inset));
  box-shadow: var(--jq-dock-indicator-shine, none);
  content: '';
  transition: transform 320ms var(--jq-motion-spring);
}

.dock-indicator-hidden {
  opacity: 0;
}

.dock-indicator-pressed::before {
  transform: scale(1.12, 0.9);
}

.mobile-dock a {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 3px;
  min-width: 0;
  border-radius: 19px;
  color: var(--jq-muted);
  font-size: 12px;
  line-height: 1.1;
  text-decoration: none;
  transition: color 190ms ease;
  -webkit-tap-highlight-color: transparent;
}

.dock-icon {
  display: grid;
  width: min(100%, 48px);
  height: 25px;
  place-items: center;
  border-radius: 14px;
  font-size: 24px;
  transition: transform 300ms var(--jq-motion-spring);
}

.mobile-dock a[aria-current] {
  color: var(--ion-color-primary);
  font-weight: 650;
}

.mobile-dock a[aria-current] .dock-icon {
  transform: translateY(-1px);
}

.mobile-dock a:active .dock-icon {
  transform: translateY(1px) scale(0.88);
}

@media (prefers-reduced-motion: reduce) {
  .dock-indicator,
  .dock-indicator::before,
  .mobile-dock a,
  .dock-icon {
    transition: none;
  }
}
</style>
