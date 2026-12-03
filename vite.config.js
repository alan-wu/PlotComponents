import path from 'path'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'

// https://vitejs.dev/config/
export default defineConfig(({command, mode}) => {
  const config = {
    resolve: {
      alias: [
        {find: '@', replacement: path.resolve(import.meta.dirname, './src')},
        {
          // this is required for the SCSS modules
          find: /^~(.*)$/,
          replacement: '$1'
        }
      ]
    },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler' // or "modern", "legacy"
        }
      }
    },
    plugins: [
      vue(),
      Components({
        // allow auto load markdown components under `./src/components/`
        extensions: ['vue', 'md'],
        // allow auto import and register components used in markdown
        include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
        resolvers: [
          ElementPlusResolver({
            importStyle: 'sass'
          })
        ]
      })

      // https://github.com/antfu/unocss
      // see unocss.config.ts for config
    ],
    build: {
      lib: {
        entry: path.resolve(import.meta.dirname, './src/index.js'),
        name: 'PlotComponents',
        fileName: 'plotcomponents'
      },
      build: {
        commonjsOptions: {transformMixedEsModules: true} // Change
      },
      rollupOptions: {
        // Vue and Element Plus are peer dependencies, left out so that the app's own copies
        // are used. Element Plus styles (its `style` and `theme-chalk` files) are still
        // bundled into plotcomponents.css.
        external: ['vue', /^element-plus(?!.*\/(style|theme-chalk)\/)/],
        output: {
          globals: {
            vue: 'Vue',
            'element-plus': 'ElementPlus',
            'element-plus/es': 'ElementPlus'
          }
        }
      }
    }
  }

  return config
})
