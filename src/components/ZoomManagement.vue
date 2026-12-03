<template>
  <div class="container">
    <map-svg-sprite-color />
    <div :class="{inactive: !enableControls}" class="controls">
      <el-popover
        v-model="hoverVisibilities[0].value"
        content="Zoom in"
        placement="left"
        :teleported="false"
        trigger="manual"
        popper-class="plot-popper"
      >
        <template #reference>
          <map-svg-icon
            icon="zoomIn"
            :class="{inactive: zoomInDisabled}"
            class="icon-button zoom-in"
            @click="zoomIn()"
            @mouseover="showTooltip(0)"
            @mouseout="hideTooltip(0)"
          />
        </template>
      </el-popover>
      <el-popover
        v-model="hoverVisibilities[1].value"
        content="Zoom out"
        placement="top-end"
        :teleported="false"
        trigger="manual"
        popper-class="plot-popper popper-zoomout"
      >
        <template #reference>
          <map-svg-icon
            icon="zoomOut"
            :class="{inactive: zoomOutDisabled}"
            class="icon-button zoom-out"
            @click="zoomOut()"
            @mouseover="showTooltip(1)"
            @mouseout="hideTooltip(1)"
          />
        </template>
      </el-popover>

      <el-select size="small" v-model="selectZoom" placeholder="100%" class="zoom-levels">
        <el-option v-for="item in zoomLevels" :key="item.value" :label="item.label" :value="item.value"> </el-option>
      </el-select>
      <!-- The commented part remains unchanged -->
      <el-popover
        v-model="hoverVisibilities[2].value"
        content="Reset"
        placement="top"
        :teleported="false"
        trigger="manual"
        popper-class="plot-popper"
      >
        <template #reference>
          <map-svg-icon
            icon="resetZoom"
            :class="{inactive: zoomResetDisabled}"
            class="icon-button reset-view"
            @click="resetView()"
            @mouseover="showTooltip(2)"
            @mouseout="hideTooltip(2)"
          />
        </template>
      </el-popover>
    </div>
  </div>
</template>

<script setup>
/**
 * A component to manage zooming a plot with interface elements external to the plot itself.
 *
 * It works through the plot's (Plotly-shaped) layout, bound with v-model: zooming writes
 * `xaxis.range` / `yaxis.range`, resetting sets `autorange`, and range changes made by the
 * plot itself (e.g. mouse wheel or drag zoom) are read back from the same layout.
 */
import {ElSelect, ElOption, ElPopover} from 'element-plus'
import {MapSvgSpriteColor, MapSvgIcon} from '@abi-software/svg-sprite'
import {computed, ref, toValue, watch} from 'vue'

const plotlyLayout = defineModel()

const props = defineProps({
  /**
   * Flag to indicate that the plot is ready to be interacted with, false by default.
   */
  ready: {
    type: Boolean,
    default: false
  },
  /**
   * The full (un-zoomed) range of the plot, `{x: [min, max], y: [min, max]}`.
   * Zoom levels are relative to this range. Update it whenever the plot re-ranges
   * automatically (new data or reset).
   */
  fullRange: {
    type: Object,
    default: null
  },
  /**
   * Deprecated, use `ready` and `fullRange`. The element a Plotly plot is created on;
   * when given, Plotly relayout events are also listened to.
   */
  plotlyPlot: {
    type: Element,
    default: null
  },
  /**
   * Deprecated, use `ready`. Flag to indicate that the Plotly plot is ready.
   */
  plotlyPlotReady: {
    type: Boolean,
    default: false
  },
  /**
   * Flag to indicate that the data has been fundamentally changed, false by default.
   * Only used when `fullRange` isn't given.
   */
  dataReset: {
    type: Boolean,
    default: false
  },
  /**
   * Flag to indicate that help should be enabled, off by defult.
   */
  helpModeOn: {
    type: Boolean,
    default: false
  }
})

const hoverVisibilities = ref([{value: false}, {value: false}, {value: false}])
const zoomLevels = ref([])
const selectZoom = ref('100%')
const zoom = ref(100)
const maxZoom = 800

let plotlyListenerAdded = false
let tooltipWait = null
const initialRange = ref([0, 0, 0, 0])

const isReady = computed(() => toValue(props.ready) || toValue(props.plotlyPlotReady))
const enableControls = computed(() => isReady.value && validRange(currentInitialRange()))
const zoomInDisabled = computed(() => zoom.value >= maxZoom)
const zoomOutDisabled = computed(() => zoom.value <= 100)
const zoomResetDisabled = computed(() => zoom.value == 100)

function validRange(arr) {
  return arr.length === 4 && arr.every(Number.isFinite) && arr[1] > arr[0] && arr[3] > arr[2]
}

function sameRange(a, b) {
  return a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1e-9 * Math.max(1, Math.abs(v)))
}

function fullRangeToArray() {
  const r = toValue(props.fullRange)
  if (!r?.x || !r?.y) return null
  return [Number(r.x[0]), Number(r.x[1]), Number(r.y[0]), Number(r.y[1])]
}

// Reading props.fullRange here keeps enableControls reactive to it.
function currentInitialRange() {
  return fullRangeToArray() ?? initialRange.value
}

function layoutRangeToArray() {
  const layout = toValue(plotlyLayout)
  let arr = [0, 0, 0, 0]
  if (layout?.xaxis?.range !== undefined) {
    arr[0] = Number(layout.xaxis.range[0])
    arr[1] = Number(layout.xaxis.range[1])
  }
  if (layout?.yaxis?.range !== undefined) {
    arr[2] = Number(layout.yaxis.range[0])
    arr[3] = Number(layout.yaxis.range[1])
  }
  return arr
}

function resetZoomLevel() {
  zoom.value = 100
  selectZoom.value = '100%'
}

watch(
  () => toValue(props.fullRange),
  () => {
    const full = fullRangeToArray()
    if (full && validRange(full)) {
      initialRange.value = full
      if (sameRange(layoutRangeToArray(), full) || toValue(plotlyLayout)?.xaxis?.range === undefined) {
        resetZoomLevel()
      }
    }
  },
  {immediate: true, deep: true}
)

watch(
  () => props.dataReset,
  () => {
    if (toValue(props.dataReset) && !fullRangeToArray()) {
      initialRange.value = layoutRangeToArray()
    }
  }
)

watch(
  isReady,
  () => {
    if (!isReady.value) return
    if (!fullRangeToArray()) {
      initialRange.value = layoutRangeToArray()
    }
    const plot = toValue(props.plotlyPlot)
    if (!plotlyListenerAdded && plot && typeof plot.on === 'function') {
      plot.on('plotly_relayout', plotLayoutChanged)
      plotlyListenerAdded = true
    }
  },
  {immediate: true}
)

// Range changes made by the plot itself (wheel / drag zoom) arrive through the layout.
let lastSeenRange = null
watch(
  () => layoutRangeToArray(),
  now => {
    if (lastSeenRange && sameRange(now, lastSeenRange)) return
    lastSeenRange = now
    if (validRange(now) && validRange(initialRange.value)) {
      plotLayoutChanged()
    }
  }
)

watch(selectZoom, () => {
  const selectZoomValue =
    typeof toValue(selectZoom) === 'number' ? toValue(selectZoom) : Number(toValue(selectZoom).replace('%', ''))
  if (selectZoomValue !== toValue(zoom)) {
    const positiveChange = selectZoomValue > toValue(zoom)
    const zoomOffset = toValue(zoom) % 100
    zoom.value -= zoomOffset
    while (selectZoomValue !== toValue(zoom)) {
      positiveChange ? zoomIn(true) : zoomOut(true)
    }
  }
})

function resetView() {
  resetZoomLevel()
  const layout = toValue(plotlyLayout) ?? {}
  const xaxis = {...layout.xaxis, autorange: true, showspikes: false}
  const yaxis = {...layout.yaxis, autorange: true, showspikes: false}
  delete xaxis.range
  delete yaxis.range
  // Assign once: a v-model's local value only updates after the parent re-renders.
  plotlyLayout.value = {...layout, xaxis, yaxis}
}

function calcZoom(level) {
  const xInterval = (initialRange.value[1] - initialRange.value[0]) / (2 * level)
  const xMidPoint = (initialRange.value[1] + initialRange.value[0]) / 2
  const yInterval = (initialRange.value[3] - initialRange.value[2]) / (2 * level)
  const yMidPoint = (initialRange.value[3] + initialRange.value[2]) / 2
  return [xMidPoint - xInterval, xMidPoint + xInterval, yMidPoint - yInterval, yMidPoint + yInterval]
}

function calcZoomPercentage(range) {
  return Math.round((100 * (initialRange.value[1] - initialRange.value[0])) / (range[1] - range[0]))
}

function applyZoomToLayout(newZoom) {
  if (sameRange(layoutRangeToArray(), newZoom)) return
  const layout = toValue(plotlyLayout) ?? {}
  let newLayout = {
    ...layout,
    ...{xaxis: {...layout.xaxis, range: [newZoom[0], newZoom[1]]}, yaxis: {...layout.yaxis, range: [newZoom[2], newZoom[3]]}}
  }
  delete newLayout.xaxis.autorange
  delete newLayout.yaxis.autorange
  lastSeenRange = newZoom
  plotlyLayout.value = newLayout
}

function zoomIn(suppress) {
  zoom.value += 100
  if (suppress !== true) {
    selectZoom.value = toValue(zoom)
  }
  const newZoom = calcZoom(zoom.value / 100)
  applyZoomToLayout(newZoom)
}

function zoomOut(suppress) {
  zoom.value -= 100
  if (suppress !== true) {
    selectZoom.value = toValue(zoom)
  }
  const newZoom = calcZoom(zoom.value / 100)
  applyZoomToLayout(newZoom)
}

function createZoomPercentages() {
  zoomLevels.value = []
  for (let i = 0; i < maxZoom / 100; i++) {
    zoomLevels.value.push({
      value: (i + 1) * 100,
      label: (i + 1) * 100 + '%'
    })
  }
}

function plotLayoutChanged() {
  const now = layoutRangeToArray()
  const limitedRange = [
    Math.max(now[0], initialRange.value[0]),
    Math.min(now[1], initialRange.value[1]),
    Math.max(now[2], initialRange.value[2]),
    Math.min(now[3], initialRange.value[3])
  ]
  applyZoomToLayout(limitedRange)
  zoom.value = calcZoomPercentage(limitedRange)
  selectZoom.value = `${toValue(zoom)}%`
}

createZoomPercentages()

function showTooltip(tooltipNumber) {
  if (toValue(props.helpModeOn)) {
    hoverVisibilities.value[tooltipNumber].value = true
    tooltipWait = setTimeout(() => {
      hoverVisibilities.value[tooltipNumber].value = true
    }, 1000)
  }
}

function hideTooltip(tooltipNumber) {
  if (!toValue(props.helpModeOn)) {
    hoverVisibilities.value[tooltipNumber].value = false
    clearInterval(tooltipWait)
  }
}
</script>

<style scoped>
.icon-button {
  width: 2rem;
}

.inactive {
  pointer-events: none;
  opacity: 0.4;
}

.controls {
  display: flex;
  flex-wrap: nowrap;
  gap: 1rem;
  align-items: center;
}

.zoom-levels {
  width: fit-content;
  min-width: 5rem;
}
</style>
