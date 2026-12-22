<script setup>
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { importThemeUrl } from '../../theme/importUrl.js';
import Button from '../../ui/Button/Button.vue';
import Field from '../../ui/Field/Field.vue';
import TextInput from '../../ui/TextInput/TextInput.vue';

defineProps({
  pending: Boolean,
  error: { type: String, default: '' },
});
const emit = defineEmits(['import', 'invalidate']);
const { t } = useI18n();
const open = ref(false);
const address = ref('');
const form = ref(null);
const helperCommand = '"$(brew --prefix php@8.3)/bin/php" -S 127.0.0.1:8787 -t local';

function submitImport() {
  const url = address.value.trim();
  emit('import', (signal) => importThemeUrl(url, undefined, signal));
}

async function toggleForm() {
  open.value = !open.value;
  emit('invalidate');
  if (open.value) {
    await nextTick();
    form.value.querySelector('input').focus();
  }
}
</script>

<template>
  <Button view="outlined" :aria-expanded="open" aria-controls="blog-import" @click="toggleForm">
    {{ t('blogImport.open') }}
  </Button>
  <form v-if="open" id="blog-import" ref="form" class="blog-import" @submit.prevent="submitImport">
    <Field :label="t('blogImport.address')" label-for="blog-address">
      <TextInput
        id="blog-address"
        :value="address"
        inputmode="url"
        autocomplete="url"
        autocapitalize="none"
        spellcheck="false"
        placeholder="example.org"
        required
        @input="
          address = $event.target.value;
          emit('invalidate');
        "
      />
    </Field>
    <Button type="submit" view="action" :disabled="pending">{{ t('blogImport.submit') }}</Button>
    <span v-if="pending" role="status">{{ t('blogImport.loading') }}</span>
    <div v-if="error" role="alert" class="hb-field__message hb-field__message_view_error">
      {{ t(error) }}
      <code v-if="error === 'blogImport.helperUnavailable'">{{ helperCommand }}</code>
    </div>
  </form>
</template>

<style scoped>
.blog-import {
  display: grid;
  gap: var(--hb-gap-2);
  overflow-wrap: anywhere;
}
</style>
