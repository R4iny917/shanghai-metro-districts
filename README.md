# 上海轨交地图

把上海轨交线路、车站和行政区划放在同一张离线地图上。可以按线路查看沿途各区，也可以从区、街镇或车站进入详情。

本仓库包含安卓离线版、桌面版和手机网页版。安卓 v1.7 在车站和街镇详情中加入线路联动。比如从江湾镇站点进 3 号线，地图和列表会突出江湾镇站，可点「全线」查看整条线路。从陆家嘴街道点进 2 号线，列表只显示该街道的两站。图层选择保存在本机，查询期间临时显示的图层会在返回时恢复。

安卓支持从区名进入线路，地图和站点列表一起定位。比如在虹口区点 3 号线，列表从东宝兴路开始。搜索「十五号线闵行」后可以点「另一段」在吴中路和虹梅南路一带切换。搜索支持「上海站」「虹桥 T1」「浦东机场 T2」等常用叫法，同名站用彩色线路标识区分。搜「昆山」可选择 11 号线昆山段或松江区的小昆山镇。

## 目录

| 路径 | 用途 |
| --- | --- |
| `制作/atlas.json` | 可直接使用的地图数据 |
| `制作/renderer.js`、`制作/app.js`、`制作/page.html` | 地图渲染、交互和桌面页面 |
| `手机版/程序/` | 手机网页模板、样式、交互、构建脚本和测试 |
| `安卓版/工程/` | Android WebView 容器、离线适配、资源和签名构建 |
| `制作/mobile/test-apk/` | 对 APK 内嵌页面进行自动化检查 |

## 本地构建

在 Windows 下从仓库根目录执行。以下命令使用 Bash 和 Python 3，使用 UTF-8 读取中文源文件。构建网页只需要 Python 标准库。

### 手机网页版

```bash
export PYTHONUTF8=1
python 手机版/程序/build.py
```

打开生成的 `手机版/程序/网页/index.html` 即可查看。局域网分发服务、网络标识、扫码页和安装包留在部署机器上。

### 安卓离线版

先构建手机网页。准备 JDK 21、Android SDK 平台 36.1 和 Build Tools 36.0.0，并设置 `ANDROID_HOME` 或 `ANDROID_SDK_ROOT`。在新检出的仓库中运行下方命令可生成 v1.7。

```bash
python -X utf8 安卓版/工程/build.py 1.7 17
```

输出位于 `安卓版/`。后续发版需提高版本号和版本代码。首次在新环境打包时，脚本可生成本机专用签名。覆盖更新需要使用原签名，请先恢复安全备份。签名文件、密码和签名校验值不要提交到仓库。

### 桌面版和测试

在独立 Python 环境中安装 Playwright 和 Pillow，测试使用已安装的 Microsoft Edge。桌面脚本会生成根目录下的单文件地图和本地测试截图。

```bash
export PYTHONUTF8=1
python -m pip install playwright pillow
(cd 制作 && python test.py && python verify.py)
(cd 手机版/程序 && python check.py)
(cd 制作/mobile/test-apk && python qa_apk.py && python qa_navigation.py && python qa_location.py && python qa_motion.py && python qa_glide.py)
```

手机网页测试和 APK 测试分别需要完成上面的对应构建。打包新版本后同步更新 `qa_apk.py` 中的版本号。浏览器测试覆盖页面交互，安装、离线启动和升级保留收藏仍需在安卓设备或模拟器上验证。可选运行 `(cd 制作 && python poster.py)` 导出全景图。

## 数据与来源

线网数据日期为 2026 年 12 月 13 日，包含 21 条线路、418 个去重站点、16 个区和 219 个街镇。站台所在区划及直线距离为估算值，乘车信息以运营方公告为准。

站名参考上海地铁、高德地铁图。轨道、区划和水系使用 [© OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 的数据，遵循 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)，数据来源包括 [Geofabrik](https://download.geofabrik.de/) 和 [OpenFreeMap](https://openfreemap.org/)。数据许可与源码许可应分开看待。

常规开发直接使用仓库中的 `atlas.json`。`制作/` 下保留了提取、整理和投影脚本。重新生产地图数据还需另行准备原始地理数据、瓦片、线路资料、补充道路数据及 D3 7.9.0 等依赖。原始下载、第三方库和中间文件未纳入仓库。

## 版本管理

`.gitignore` 默认忽略新文件。增加源码时先检查内容，再按现有格式登记目录和文件。提交前用 `git diff --cached --stat` 和 `git diff --cached` 检查实际变更，并核对提交身份使用 GitHub 隐私邮箱。不要强制加入本机设置、日志、安装包、二维码或签名材料。
