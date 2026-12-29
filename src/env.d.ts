/// <reference types="@tarojs/taro" />
declare const API_BASE_URL: string
declare const ASSETS_BASE_URL: string
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
