# Plot Components

[![npm version](https://badge.fury.io/js/%40abi-software%2Fplotcomponents.svg)](https://badge.fury.io/js/%40abi-software%2Fplotcomponents)

This project is for providing plot interface components for plots driven by a Plotly-shaped layout (e.g. Plotly or the uPlot renderer in `@abi-software/plotdatahelpers/uplot`).

## Project installation

```
yarn add @abi-software/plotcomponents
```

`vue` and `element-plus` are peer dependencies: install them in your app. They are left out of the build, so the components use your app's copies (and, for Element Plus, its z-index and configuration); Element Plus styles are still included in `plotcomponents.css`. The devDependencies used to develop and build this package are kept at the versions used by [sparc-app-2](https://github.com/nih-sparc/sparc-app-2) (Vue 3.5.41, Element Plus 2.14.5): update them when it does.

### Compiles and minifies for production

```
yarn build-package
```

## How to use

Include the package in your script.

````javascript
<setup script>
import { ZoomManagement, DataFiltering } from '@abi-software/plotcomponents'
import '@abi-software/plotcomponents/dist/plotcomponents.css'
</setup>

You can now use the plotcomponents in your vue template as followed:

```html
<zoom-management
  v-model="plotly_layout"
  :ready="plot_ready"
  :fullRange="full_range"
></zoom-management>
<data-filtering
  v-model:selection-x="filteredx"
  v-model:selection-y="filteredy"
  :titles="titles"
  @filter-clicked="onFilterClicked"
></data-filtering>
````

`zoom-management` reads and writes `xaxis.range` / `yaxis.range` in the layout bound with `v-model`. The plot should write its visible ranges back into that layout when the user zooms, and `fullRange` (`{x: [min, max], y: [min, max]}`) should be set to the plot's un-zoomed range. With the uPlot renderer both come from `createChart`'s `onRangeChange` callback (`fullRange` when `auto` is true).

The `plotlyPlot`, `plotlyPlotReady` and `dataReset` props are deprecated; they still work with a Plotly plot, which reports zooming through its `plotly_relayout` event.

## Developer Documentation

The documentation is developed with `vitepress` and `vuese`. Documentation pages are in the `docs` folder.

### To run in local development mode

```bash
yarn docs:watch
```

This will start the documentation server with `vitepress` on port `:5173` and watch the components' changes.
