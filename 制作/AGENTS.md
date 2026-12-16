# 共享地图与桌面版

先读[根指引](../AGENTS.md)。改 APK 测试时直接去[测试指引](mobile/test-apk/AGENTS.md)。以下命令在仓库根目录执行。

## 从现象定位

| 现象 | 起点 | 容易遗漏的地方 |
| --- | --- | --- |
| 颜色、区界、标注重叠 | [renderer.js](renderer.js) 的 `paintMap`、`label` | 手机构建脚本调整字号和阈值，安卓的 `district_colors` 会单独替换区色。线路色取自数据。 |
| 缩放后错位、拖动后点不中 | [app.js](app.js) 的 `panFrame`、`settle`、`hit` | 区分当前视口和上次绘制的 `picture`。复测平移后立即点站。安卓另有 `hit`。 |
| 旧画面覆盖新选择 | `bootPainter`、`draw` → `submit` → `present` | 对照 Worker 的 `renderJob` 和主线程回退路径，核对任务编号、相机与图层快照。 |
| 仅桌面详情或定位异常 | `panel`、`go`、`target` 和 [page.html](page.html) | [手机构建脚本](../手机版/程序/build.py) 用文本边界提取部分共享函数，改名或调整顺序前先查 `section`。 |

## 查数据时只取相关记录

- `atlas.json` 的 `stations[j]`、`lines[i]`、`areas[d]` 均从 0 开始。站台的 `p.l` 从 1 开始，查线用 `lines[p.l-1]`。19、20、21 分别表示浦江线、磁浮线、市域机场线。
- `s.p` 是站点中心。归属按 `s.pos` 中各条线的站台判断，用 `pos(j,l)` 取站台，按 `p.d` 和 `p.t` 查区和街镇。区索引 16 代表江苏昆山，不能读 `areas[16]`。用景洪路复测跨区换乘。
- `ids` 统计去重站点，`routes` 决定先后和邻站。注意 4 号线首尾相接，5、10、11 号线有分支。`passby` 表示线路经过但未设站的区。
- 日常开发沿用现有数据。重做数据时，[make.py](make.py) 生成 `unprojected.json`，[geo.cjs](geo.cjs) 再投影为 `atlas.json`。先核实[原始资料和依赖](../README.md#数据与来源)。

## 验证

桌面改动跑 `python tools/check.py desktop`，共享改动跑 `python tools/check.py all`。`verify.py` 导入 `test.py` 时就会生成桌面 HTML、启动 Edge，并继续用 `official` 校对站名。检查入口把这些写入限制在临时副本内。
