# 获取当前位置

地址栏的「获取当前位置」仅在点击后调用微信 getLocation（GCJ-02）。
现有 POST /api/v1/eat-what/places 增加可选 coordinates: { longitude, latitude }。
后台通过高德逆地理编码显示地址，并以原始坐标为中心搜索餐馆。
手动修改地址后清除坐标，恢复文字地址搜索；坐标不保存到本地。
定位或搜索失败保留原地址。

## 上线准备

1. 同步部署 `vork-api` 中 `apps/api/src/modules/eat-what/` 的后台改动，再上传新版小程序。
2. 微信公众平台确认 getLocation 接口权限，按平台要求申请开通。
3. 用户隐私保护指引声明位置信息及查找附近餐馆用途，说明地图服务处理。
4. app.config.ts 已配置 scope.userLocation 和 requiredPrivateInfos。
5. 真机验证授权同意/拒绝、手机定位关闭、手动修改地址和再次定位。

本地单元测试、类型检查与编译通过不能代替微信后台配置和真机验收。
