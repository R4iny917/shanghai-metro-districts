# 上海轨交地图

## 长期设计原则

以下三条原则适用于整个项目，新增功能和修改现有体验时都要遵守。

1. **首页永远保持现在这么简洁。** 以安卓版 v1.1 的首页为参考，保留地图的主要展示空间和清晰易用的常用入口，避免堆叠按钮、面板和提示。
2. **所有核心功能永久支持完全离线。** 地图、线路、行政区划、搜索和收藏所需的数据与资源随应用提供。安卓应用首次启动也能在断网状态下使用，无需连接家里的电脑。
3. **任何新增功能，都必须有助于理解上海的地理空间关系。** 设计时先说明它能帮助用户理解哪些位置、距离、方向、边界或轨交联系。与这个目标无关的功能不加入项目。

## 接手时先定位任务

在仓库根目录运行 `git status -sb` 和 `git log -1 --oneline`。先看下表对应的目录指引，再搜索函数名。只读审查无需打包。不要把整份地图 JSON、离线 HTML、依赖目录或本地日志载入上下文。

| 任务 | 先读 | 接着定位 | 最小检查 |
| --- | --- | --- | --- |
| 三端搜索、同名站、区段、街镇、图层记忆 | [安卓指引](安卓版/工程/AGENTS.md) | `navigation.js`、`phone.js` | `navigation` 和 `web` |
| 地图飞行、返回、惯性、长按 | [安卓指引](安卓版/工程/AGENTS.md) | `motion.js`、`location.js` | `motion` / `glide` / `location` |
| Android 系统返回键、权限、离线加载、签名 | [安卓指引](安卓版/工程/AGENTS.md) | `MapActivity.java`、清单、`build.py` | 对应 APK 加设备验证 |
| 共用面板、字号、触控、网页构建 | [手机指引](手机版/程序/AGENTS.md) | `phone.*`、`build.py` | `mobile`，涉及共用逻辑跑 `all` |
| 站台归属、几何、配色、标注、桌面交互 | [地图指引](制作/AGENTS.md) | `renderer.js`、`app.js`、`browser.js` | 桌面独有改动跑 `desktop`，共享改动跑 `all` |
| 测试失败、验收新版本 | [测试指引](制作/mobile/test-apk/AGENTS.md) | `tools/check.py` 和对应 `qa_*.py` | 先复现单项，再扩大范围 |

## 修改前看清生成关系

```text
制作/atlas.json + renderer.js + app.js + 手机版/程序/phone.*
  + 安卓版/工程/{navigation,motion,location}.js + offline.css
  → 手机版/程序/build.py 的 assemble()
     ├─ page.html + browser.js/css → 上海轨交地图.html（Pages 同时发布 sw.js）
     ├─ 上述浏览器界面 + update.js → 手机版/程序/网页/index.html
     └─ 安卓版/工程/build.py → offline(version) → assets/index.html → APK
```

- 改生成器或源文件。三个版本共用搜索、命中、动画和面板。浏览器专有操作放在 `制作/browser.js`。只改网页时，用 `all --apk` 加原安装包路径核对离线页面未变。
- 不确定改动范围时，先运行 `python tools/check.py`。表中检查名放在命令末尾，例如 `python tools/check.py motion`。工具读取当前磁盘源码，临时生成页面和截图，不覆盖现用网页、不签名、不启停服务。
- 浏览器检查需要 Python Playwright 和 Microsoft Edge。依赖与打包命令见 [README](README.md#本地构建)。若引入新的运行时文件，同步维护 `tools/check.py` 的 `stage()`。
- 完成时说明改了哪端、跑了什么、哪些仅在浏览器验证。没有设备证据时，不声称已验证真机、安装升级或稳定帧率。

## 仓库边界

- `.gitignore` 默认拒绝新文件。用 `git ls-files` 看交付范围。新增源码或文档要逐项放行，用 `git check-ignore -v -- 路径` 排查；不要放行整个输出目录。
- 家庭服务、网络标识、二维码、签名、密码、APK、浏览记录、日志、本机路径和工具缓存留在本机。不要把本地目录整体归档上传。
- 提交前核对授权、暂存范围、差异与 GitHub 隐私邮箱。发布、改变仓库可见性和重启家庭服务都与普通开发分开处理。
