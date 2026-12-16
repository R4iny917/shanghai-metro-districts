<p align="center">
  <img src="手机版/程序/网页/icon.png" width="76" height="76" alt="">
</p>

<h1 align="center">上海轨交地图</h1>

<p align="center">
  在同一张图上看上海轨交和行政区划。
</p>

<p align="center">
  <strong>21</strong> 条线 · <strong>418</strong> 站 · <strong>16</strong> 区 · <strong>219</strong> 个街镇
</p>

<p align="center">
  <strong><a href="https://r4iny917.github.io/shanghai-metro-map/">打开在线地图</a> · <a href="https://github.com/R4iny917/shanghai-metro-map/releases/latest/download/shanghai-metro-map.apk">下载安卓 APK</a></strong>
</p>

<p align="center">
  <a href="#试着查一查">示例</a> · <a href="#本地构建">快速开始</a> · <a href="#开发与测试">开发测试</a> · <a href="#数据与来源">数据来源</a>
</p>

<p align="center">
  <a href="docs/images/overview.png"><img src="docs/images/overview.png" width="32%" alt="上海市中心线网，彩色线路叠在不同底色的行政区上"></a>
  <a href="docs/images/hongkou.png"><img src="docs/images/hongkou.png" width="32%" alt="3 号线虹口区段，从东宝兴路到江湾镇共五站"></a>
  <a href="docs/images/jinghong.png"><img src="docs/images/jinghong.png" width="32%" alt="景洪路站的两个站台分别落在徐汇区和闵行区"></a>
</p>

<p align="center"><sub>安卓 v1.7 · 市中心 / 虹口段 / 景洪路 · 点图放大</sub></p>

## 试着查一查

**3 号线往北，哪一站进入宝山？**

在网页或安卓版搜索 `三号线虹口`，地图和列表会一起定位到虹口区的 5 站。沿黄色线路从东宝兴路往北看，最后一站是**江湾镇**。再往北一站，**殷高西路**已经在宝山区高境镇。点「全线」就能接着看。

| 还想知道 | 这样查 | 地图上的答案 |
| --- | --- | --- |
| 同一个换乘站能跨两个区吗？ | 搜 `景洪路`，展开车站详情 | 15 号线站台在徐汇区华泾镇，市域机场线站台在闵行区梅陇镇。 |
| 2 号线在陆家嘴街道有几站？ | 搜 `陆家嘴街道`，点「2 号线」 | 列表只保留陆家嘴和浦东南路两站。 |
| 一条线会两次进入同一个区吗？ | 搜 `十五号线闵行`，点「另一段」 | 在吴中路和虹梅南路一带的两段线路之间切换。 |
| 地图上这个位置离哪站近？ | 按住地图约半秒，电脑也可右键 | 蓝点标出所选位置，下方列出区、街镇、图内最近站和直线距离。 |

常去的站可以收藏到「常用站」。在「设置」里打开「特大字」，或只保留想看的图层。查询时临时显示的图层会在返回后恢复。

**电脑操作**　按 `/` 搜索，方向键选择结果，回车打开，`Esc` 返回。鼠标悬停可查看站点归属，滚轮缩放。地图获得焦点后也可以用方向键平移、加减键缩放。窄屏会自动切换到触控布局。

**离线使用**　GitHub Pages 首次联网打开并完成缓存后，支持 Service Worker 的浏览器可以断网重开。清除网站数据会移除离线缓存和偏好。需要长期保存时，可以下载[单文件网页](https://github.com/R4iny917/shanghai-metro-map/raw/refs/heads/main/index.html)。网页与 APK 的收藏分别保存在各自设备和浏览器中。

## 本地构建

在 Windows 的 Git Bash 中进入仓库根目录，准备好 Python 3。仓库已包含[地图数据](制作/atlas.json)，日常使用无需重新下载底图。

### 家庭手机网页

最快的体验方式，只用 Python 标准库。

```bash
python -X utf8 手机版/程序/build.py
```

用浏览器打开生成的 `手机版/程序/网页/index.html`。也可以把整个 `网页/` 目录交给静态文件服务。网页与安卓应用各自保存收藏。局域网更新提示依赖额外的 `/version` 服务，直接打开文件时跳过检查。

### 安卓离线版

适用于 Android 8.0 及以上，使用系统 WebView。地图与搜索数据随 APK 提供，首次启动即可离线使用，无需联网或定位权限。电脑版、手机网页和安卓共用查询与地图交互逻辑。

<details>
<summary><strong>构建 v1.7 APK</strong> · JDK 21 与 Android SDK</summary>

安装 Android SDK Platform 36.1 和 Build Tools 36.0.0，设置 `ANDROID_HOME` 或 `ANDROID_SDK_ROOT`，确保能在终端执行 `java`、`javac` 和 `keytool`。

```bash
python -X utf8 安卓版/工程/build.py 1.7 17
```

输出为 `安卓版/上海轨交地图-1.7.apk`。两个参数分别是版本名和版本代码。发布新版时递增版本代码，同步更新[页面测试](制作/mobile/test-apk/qa_apk.py)中的版本名。

**覆盖安装前请核对签名。** 首次在全新环境打包时，脚本会生成本机签名。要更新已安装的版本，需事先恢复原签名备份。安装包通过 Releases 分发。私钥、密码和本机签名校验文件不入库。

</details>

### 桌面单文件版

用 Python 标准库生成自适应网页。公开站点使用同一份 HTML，不请求家庭服务。

```bash
python -X utf8 手机版/程序/build.py --desktop
```

之后直接打开仓库根目录的 `上海轨交地图.html`。发布到 GitHub Pages 时将它命名为 `index.html`，并将 [sw.js](制作/sw.js) 放在同一目录。可选的 [poster.py](制作/poster.py) 用于导出全景图，需要 Edge、Playwright 和 Pillow。

## 开发与测试

先从[开发指引](AGENTS.md)按任务找到对应代码。检查工具在临时目录生成页面和测试截图，不会覆盖已部署的网页、签名或安装包。

```bash
python tools/check.py
python -m pip install playwright
python tools/check.py web
python tools/check.py all
```

第一条只用标准库，检查地图索引和三端页面生成。安装 Playwright 并准备好 Microsoft Edge 后，用 `web` 在网页版复测安卓交互，或用 `all` 运行三端完整回归。

| 修改范围 | 先读 | 检查命令的参数 |
| --- | --- | --- |
| 数据、标注、渲染和桌面交互 | [共享地图](制作/AGENTS.md) | `desktop` 或 `all` |
| 触控、面板和字号 | [手机网页](手机版/程序/AGENTS.md) | `mobile` |
| 线路联动、长按、平移和惯性 | [安卓离线版](安卓版/工程/AGENTS.md) | `android` 或 `navigation`、`location`、`motion`、`glide` |
| 核对已打包的离线页面 | [测试说明](制作/mobile/test-apk/AGENTS.md) | `android --apk 安卓版/上海轨交地图-1.7.apk` |

默认用当前源码生成页面。提供 `--apk` 后还会逐字节比对包内页面。安装、断网冷启动、覆盖升级和系统返回键需在安卓设备或模拟器上另测。

## 数据与来源

线网快照日期为 **2026 年 12 月 13 日**。站点按换乘站去重，区和街镇归属按各线站台位置估算。经过某区的线路可能在该区没有车站。图上距离为直线估算，实际运营信息请以运营方公告为准。

- 站名参考上海地铁和高德地铁图。
- 轨道、区划和水系使用 [© OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 的数据，遵循 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)。数据来源包括 [Geofabrik](https://download.geofabrik.de/) 和 [OpenFreeMap](https://openfreemap.org/)。数据许可与源码许可分别适用。
- [数据处理脚本](制作/)保留了提取、整理和投影流程。重新生成地图还需另备原始地理数据、瓦片、线路资料、补充道路数据和 D3 7.9.0 等依赖。原始下载、第三方库和中间文件未入库。
