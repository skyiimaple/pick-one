/// <reference types="@tarojs/taro" />
declare const API_BASE_URL: string
declare const DEV_SKIN_SWITCHER: boolean
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
