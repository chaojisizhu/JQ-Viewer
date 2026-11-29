<template>
  <button
    v-if="!isWideMenu"
    type="button"
    class="menu-toggle-btn jq-glass"
    aria-label="打开侧边栏"
    @click="openMenu"
  >
    <IonIcon :icon="menuOutline" />
  </button>
</template>

<script setup lang="ts">
defineOptions({ name: 'MenuToggleButton' })

import { IonIcon } from '@ionic/vue'
import { menuOutline } from 'ionicons/icons'
import { isWideMenu, openLeftMenu } from '@/composables/useSideMenuState'

const openMenu = () => {
  openLeftMenu()
}
</script>

<style scoped>
.menu-toggle-btn {
  --jq-glass-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: var(--jq-glass-radius);
  background: var(--jq-card);
  color: var(--jq-text);
  font-size: 20px;
}
</style>
