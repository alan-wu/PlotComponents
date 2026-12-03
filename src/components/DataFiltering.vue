<template>
  <div class="container">
    <div class="controls">
      <!-- Virtualised selects: heatmaps can have tens of thousands of rows, which
           el-select (one el-option each) takes minutes to set up. -->
      <el-select-v2
        v-if="titles.x.length > 0"
        v-model="selectionX"
        class="channel-select"
        :options="optionsX"
        multiple
        filterable
        collapse-tags
        default-first-option
        placeholder="select"
      />
      <el-select-v2
        v-if="titles.y.length > 0"
        v-model="selectionY"
        class="channel-select"
        :options="optionsY"
        multiple
        filterable
        collapse-tags
        default-first-option
        placeholder="select"
      />
      <el-button v-if="titles.x.length > 0 || titles.y.length > 0" class="view-heatmap-button" @click="$emit('filter-clicked')"
        >Filter plot</el-button
      >
    </div>
  </div>
</template>

<script setup>
import {computed, markRaw} from 'vue'

defineEmits([
  /**
   * Emitted when the filter button is clicked.
   */
  'filter-clicked'
])
const selectionX = defineModel('selectionX')
const selectionY = defineModel('selectionY')

const props = defineProps({
  /**
   * An object with properties `x`, and `y`.
   * Where each property is an array (possibly empty) that contain strings.
   * Each entry in the array corresponds to a trace in the data.
   * In the case of a scatter plot the entries will only be in the `x` array.
   * In the case of the heatmap plot the entries will be in both the `x` array and `y` array.
   */
  titles: {
    type: Object,
    required: true,
    validator(value) {
      if (value.x && value.y) {
        return value.x.constructor === Array && value.y.constructor === Array
      }
      return false
    }
  }
})

// The selections are titles, so a title that repeats (e.g. a gene name) is
// listed once.
function toOptions(titles) {
  return markRaw([...new Set(titles)].map(title => ({label: String(title), value: title})))
}

const optionsX = computed(() => toOptions(props.titles.x))
const optionsY = computed(() => toOptions(props.titles.y))
</script>

<style scoped>
.channel-select {
  /* min-width: 220px; */
  width: fit-content;
  min-width: 21rem;
  margin: 8px;
  margin-left: 0px;
  margin-right: 16px;
  border-radius: 4px;
  box-shadow: 0 2px 4px 0 rgba(0, 0, 0, 0.12);
}

.controls {
  display: flex;
  flex-wrap: nowrap;
  gap: 1rem;
  align-items: center;
}
</style>
