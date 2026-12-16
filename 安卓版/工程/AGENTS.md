# 安卓离线版

先看[根指引](../../AGENTS.md)。[build.py](build.py) 的 `offline(version)` 直接调用[三端生成器](../../手机版/程序/build.py) 的 `assemble(version=...)`。本目录下的三个 JS 模块和样式也用于网页。安卓构建不依赖已部署的 HTML，最终返回 APK 中 `assets/index.html` 的字节。

## 按症状查代码

| 任务 | 入口 | 验证重点 |
| --- | --- | --- |
| 搜索、同名站、共线点击 | [navigation.js](navigation.js) 的 `normalizeQuery`、`splitLine`、`searchList`、`hit`、`openHit` | 优先点站，再看最近线路。试「三号线虹口」「昆山」和机场别名。 |
| 从区、站、街镇进入线路 | `chooseSlice`、`alignRuns`、`localLine`、`localBounds`、`alignStation` | `activeRun` 记录选中的一段，`lineFocus` 记录站或街镇。对照 `phone.js` 的渲染和返回状态，核对高亮、列表和视口。 |
| 图层记忆 | `preferred`、`revealed`、`applyLayers` | 查询时临时显示的图层不能写入用户偏好。返回和重开都要试。 |
| 平移、缩放、返回、惯性 | [motion.js](motion.js) 的 `fitCurrent`、`moveMap`、`endMotion`、`back`、`glide` | 再次触摸能打断，结束后画面和命中位置一致。复测关闭 Worker 和减少动态效果。 |
| 长按、位置卡片 | [location.js](location.js) 的 `startProbe`、`pointInfo`、`closeProbe` 和 [offline.css](offline.css) | 以按下的地图坐标计算距离。拖动和双指缩放要取消长按。 |

## 构建边界

- 改动共享逻辑时同时测试网页和 APK 页面。浏览器专有功能只在网页内联，避免引入联网请求或浏览器历史依赖。保留源码 LF 和多行字符串的换行语义，避免全文件格式化。
- [MapActivity.java](MapActivity.java) 从固定来源 `https://appassets.androidplatform.net/assets/index.html` 拦截并加载本地资源，启用 DOM 存储，系统返回键调用 `appBack()`。改来源会影响已有收藏。保持禁用联网、定位和文件访问，复查[清单](AndroidManifest.xml)权限。
- 从根目录跑 `python tools/check.py navigation` 等[专项检查](../../制作/mobile/test-apk/AGENTS.md)。整套页面回归用 `python tools/check.py android`。两者均无需签名。
- 实际打包按 [README](../../README.md#本地构建) 运行。v1.7 的版本代码为 17。发版需递增版本代码并同步 `qa_apk.py` 的版本。覆盖安装必须沿用原签名，遇到不一致先核对备份。私钥、密码和 `signer.sha256` 均留在仓库外或忽略范围内。
