export default defineAppConfig({
  permission: { 'scope.userLocation': { desc: '用于查找您当前位置附近的餐馆' } },
  requiredPrivateInfos: ['getLocation'],
  pages: ['pages/index/index', 'pages/verdict/index', 'pages/answers/index'],
  tabBar: {
    color: '#777777',
    selectedColor: '#111111',
    backgroundColor: '#f7f6f1',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '',
        iconPath: 'assets/tabbar/eat.png',
        selectedIconPath: 'assets/tabbar/eat-active.png',
      },
      {
        pagePath: 'pages/verdict/index',
        text: '',
        iconPath: 'assets/tabbar/verdict.png',
        selectedIconPath: 'assets/tabbar/verdict-active.png',
      },
      {
        pagePath: 'pages/answers/index',
        text: '',
        iconPath: 'assets/tabbar/book.png',
        selectedIconPath: 'assets/tabbar/book-active.png',
      },
    ],
  },
  window: {
    navigationBarTitleText: 'PickOne · 选一个就好',
    navigationBarBackgroundColor: '#f7f6f1',
    navigationBarTextStyle: 'black',
    backgroundColor: '#efeee9',
  },
})
