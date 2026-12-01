<script setup>
import { computed, ref, watchPostEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from '../../ui/Button/Button.vue';
import ControlGroup from '../../ui/ControlGroup/ControlGroup.vue';
import RadioCard from '../../ui/RadioCard/RadioCard.vue';

const props = defineProps({
  history: { type: Object, required: true },
  matchesCurrent: { type: Boolean, required: true },
});
const emit = defineEmits(['select']);
const { t } = useI18n();
const strip = ref(null);
const backIndex = computed(() => (props.matchesCurrent ? props.history.index - 1 : props.history.index));

watchPostEffect((onCleanup) => {
  const element = strip.value;
  const card = element?.children[props.history.index];
  if (!card) return;

  function revealCard() {
    const left = card.offsetLeft;
    const right = left + card.offsetWidth;
    if (left < element.scrollLeft) {
      element.scrollLeft = left;
    } else if (right > element.scrollLeft + element.clientWidth) {
      element.scrollLeft = right - element.clientWidth;
    }
  }

  revealCard();
  if (globalThis.ResizeObserver) {
    const observer = new ResizeObserver(revealCard);
    observer.observe(element);
    onCleanup(() => observer.disconnect());
  }
});
</script>

<template>
  <ControlGroup v-if="history.entries.length" :title="t('randomHistory.title')">
    <template #actions>
      <div class="random-history__actions">
        <Button
          view="outlined"
          :disabled="backIndex < 0"
          :aria-label="t('randomHistory.back')"
          :title="t('randomHistory.back')"
          @click="emit('select', backIndex)"
          >←</Button
        >
        <Button
          view="outlined"
          :disabled="history.index + 1 >= history.entries.length"
          :aria-label="t('randomHistory.forward')"
          :title="t('randomHistory.forward')"
          @click="emit('select', history.index + 1)"
          >→</Button
        >
      </div>
    </template>
    <div ref="strip" class="random-history__strip" role="radiogroup" :aria-label="t('randomHistory.title')">
      <RadioCard
        v-for="(entry, index) in history.entries"
        :key="index"
        name="random-history"
        :value="String(index)"
        :checked="matchesCurrent && index === history.index"
        :title="t('randomHistory.result', { number: index + 1, name: entry.meta.displayName })"
        @select="emit('select', index)"
      >
        <span class="random-history__swatch" aria-hidden="true">
          <span
            v-for="key in ['background', 'foreground', 'headings', 'link', 'hover']"
            :key="key"
            :style="{ backgroundColor: entry.palette[key] }"
          ></span>
        </span>
        <span class="random-history__name hb-text hb-text_typography_caption-2">
          {{ t('randomHistory.result', { number: index + 1, name: entry.meta.displayName }) }}
        </span>
      </RadioCard>
    </div>
  </ControlGroup>
</template>

<style scoped>
.random-history__actions {
  display: flex;
  gap: var(--hb-gap-1);
}

.random-history__strip {
  position: relative;
  display: grid;
  grid-auto-columns: calc((100% - 4 * var(--hb-gap-1)) / 5);
  grid-auto-flow: column;
  gap: var(--hb-gap-1);
  padding: var(--hb-gap-1);
  overflow-x: auto;
}

.random-history__swatch {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  height: var(--hb-size-control-height-m);
  overflow: hidden;
  border-radius: var(--hb-radius-m);
}

.random-history__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
