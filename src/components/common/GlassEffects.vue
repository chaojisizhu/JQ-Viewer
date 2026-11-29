<template>
  <svg class="glass-definitions" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <filter
        v-if="lensImage"
        id="jq-dock-refraction"
        x="0"
        y="0"
        width="100%"
        height="100%"
        primitiveUnits="objectBoundingBox"
        color-interpolation-filters="sRGB"
      >
        <feImage :href="lensImage" width="1" height="1" preserveAspectRatio="none" result="lens" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="lens"
          scale="0.044"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
  </svg>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { glassEnabled } from '@/theme/appearance'
import { makeGlassLensMap } from '@/theme/glassLens'

const lensImage = ref('')
const chromium = /(?:Chrome|Chromium)\//.test(navigator.userAgent)

function updateLens(enabled: boolean) {
  if (enabled && !lensImage.value && chromium) {
    lensImage.value = makeGlassLensMap()
  }
  document.documentElement.classList.toggle('jq-glass-refraction', enabled && !!lensImage.value)
}

onMounted(() => updateLens(glassEnabled.value))
watch(glassEnabled, updateLens)
onBeforeUnmount(() => document.documentElement.classList.remove('jq-glass-refraction'))
</script>

<style scoped>
.glass-definitions {
  position: fixed;
  pointer-events: none;
}
</style>
