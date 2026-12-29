import { defineConfig } from '@tarojs/cli'

const remoteOnly = process.env.TARO_APP_HEARTH_REMOTE_ONLY === '1'

export default defineConfig({
  projectName: 'pick-one',
  date: '2026-10-20',
  designWidth: 750,
  deviceRatio: { 750: 1 },
  sourceRoot: 'src',
  outputRoot: 'dist',
  framework: 'vue3',
  compiler: {
    type: 'webpack5',
    // Prebundle leaves a runtime require to a taro.core file absent from dist.
    prebundle: { enable: false },
  },
  plugins: ['@tarojs/plugin-platform-weapp'],
  defineConstants: {
    API_BASE_URL: JSON.stringify(process.env.TARO_APP_API_BASE_URL || 'https://api.vorkweb.cn'),
    ASSETS_BASE_URL: JSON.stringify(
      process.env.TARO_APP_ASSETS_BASE_URL ?? 'https://image.vorkweb.cn',
    ),
  },
  copy: {
    patterns: remoteOnly
      ? []
      : [{ from: 'src/assets/hearth/', to: 'dist/subpackages/hearth/assets/' }],
    options: {},
  },
  mini: {
    optimizeMainPackage: { enable: true },
    minifyXML: { collapseWhitespace: true },
    runtime: { enableInnerHTML: false },
    postcss: { pxtransform: { enable: false }, url: { enable: true, config: { limit: 1024 } } },
  },
})
