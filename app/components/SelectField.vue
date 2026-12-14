<script setup lang="ts">
type Option = string | { value: string; label: string };

// A labelled dropdown. Options can be plain strings or { value, label } pairs.
withDefaults(defineProps<{ label: string; options: Option[]; name?: string; placeholder?: string }>(), {
  name: undefined,
  placeholder: undefined,
});
const controlId = useId();
const model = defineModel<string>({ required: true });

const valueOf = (option: Option) => (typeof option === "string" ? option : option.value);
const labelOf = (option: Option) => (typeof option === "string" ? option : option.label);
</script>

<template>
  <label>{{ label }}<select v-model="model" :id="controlId" :name="name">
      <option v-if="placeholder" disabled value="">{{ placeholder }}</option>
      <option v-for="option in options" :key="valueOf(option)" :value="valueOf(option)">{{ labelOf(option) }}</option>
    </select></label>
</template>
