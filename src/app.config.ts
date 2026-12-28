export default defineAppConfig({
  permission: { 'scope.userLocation': { desc: '用于查找您当前位置附近的餐馆' } },
  requiredPrivateInfos: ['getLocation'],
  pages: [
    'pages/skills/index',
    'pages/christmas/index',
    'pages/redgreen-tree/index',
    'pages/countdown/index',
    'pages/newyear-wish/index',
    'pages/newyear-bingo/index',
    'pages/time-capsule/index',
    'pages/hearth/index',
    'pages/index/index',
    'pages/verdict/index',
  ],
  window: {
    navigationBarTitleText: 'PickOne · 选一个就好',
    navigationBarBackgroundColor: '#f7f6f1',
    navigationBarTextStyle: 'black',
    backgroundColor: '#efeee9',
  },
})
