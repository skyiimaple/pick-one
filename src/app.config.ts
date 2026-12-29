export default defineAppConfig({
  permission: { 'scope.userLocation': { desc: '用于查找您当前位置附近的餐馆' } },
  requiredPrivateInfos: ['getLocation'],
  pages: [
    'pages/skills/index',
    'pages/index/index',
    'pages/verdict/index',
  ],
  subPackages: [
    {
      root: 'subpackages/hearth',
      pages: ['index/index'],
    },
    {
      root: 'subpackages/christmas',
      pages: ['aurora/index', 'redgreen/index'],
    },
    {
      root: 'subpackages/newyear',
      pages: [
        'countdown/index',
        'wish/index',
        'bingo/index',
        'time-capsule/index',
      ],
    },
  ],
  window: {
    navigationBarTitleText: 'PickOne · 选一个就好',
    navigationBarBackgroundColor: '#f7f6f1',
    navigationBarTextStyle: 'black',
    backgroundColor: '#efeee9',
  },
})
