# 安卓页面回归

从仓库根目录运行 [tools/check.py](../../../tools/check.py)。脚本会在临时目录重建网页，结束后清理副本和测试截图。初次配置见 [README](../../../README.md#本地构建)。

| 命令末尾的检查名 | 入口 | 典型失败 |
| --- | --- | --- |
| `apk` | [qa_apk.py](qa_apk.py) | 8 组横竖屏尺寸、首屏与详情、字号和收藏重载、返回、缩放与拖动 |
| `navigation` | [qa_navigation.py](qa_navigation.py) | 别名、同名、共线、邻站、区段切换、站和街镇联动、图层恢复 |
| `location` | [qa_location.py](qa_location.py) | 长按、跨区站台、最近站、取消与返回 |
| `motion` | [qa_motion.py](qa_motion.py) | 连续定位、打断、返回、减少动态效果、有无 Worker 时的最终视口 |
| `glide` | [qa_glide.py](qa_glide.py) | 快滑减速、慢拖即停、再触停止、双指、取消与改选 |

## 明确在测什么

- `python tools/check.py navigation` 用当前源码组装页面。`python tools/check.py android` 跑全表。`web` 让同一组测试加载独立网页版。`all` 同时覆盖桌面、家庭网页、网页版和安卓页面。
- `python tools/check.py android --apk 安卓版/上海轨交地图-1.7.apk` 先将包内 `assets/index.html` 与 `offline(version)` 逐字节比对，再在 Edge 测试。发生差异时，先核对 APK、共享模板和 `qa_apk.py` 的版本值。原脚本在本目录无参数运行时仍会读取默认版本的 APK。
- Playwright 在固定 WebView 来源拦截请求，用页面字节响应。它不运行 Java、检查安装签名或测量真实手机帧率。升级保留收藏、首次断网启动和系统返回键需要模拟器或真机另测。

## 维护测试

1. v1.7 导航测试覆盖 418 站、21 线、88 组上海区与线路组合及昆山段。另在三种尺寸下检查 532 组车站与线路、289 组街镇与线路的联动。更新地图后要核实数量变化的原因，再调整断言。
2. `qa_motion.py` 通过 `exec` 复用 `qa_apk.py` 中 `for w,h in [` 之前的代码。其他三个专项脚本复用 `qa_motion.py` 中 `p=start()` 之前的代码。改这些标记或共享初始化时跑完整的 `android`。
3. 用 `ready(p)` 等绘制和移动完成。动画结束后用 `clean()` 核实位置、图层和临时画布，避免只把等待时间调大。新增专项时同步更新检查入口的 `SUITES` 和本表。
