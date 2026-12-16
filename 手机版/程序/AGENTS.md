# 手机网页

先看[根指引](../../AGENTS.md)。本目录的网页也是安卓离线页面的输入。仅在 APK 复现的问题，先查[安卓指引](../../安卓版/工程/AGENTS.md)中的覆盖逻辑。

## 修改入口

- [phone.html](phone.html) 放页面骨架和资源占位符，[phone.css](phone.css) 管尺寸、底部面板、横屏布局和特大字。[phone.js](phone.js) 管交互。
- 查详情按 `select` → `render` 看状态和列表，定位看 `target`、`fitCurrent`。面板遮挡查 `sheetTo`、`resize` 和 `lift`。返回异常对照 `camera`、`remember`、`back` 的选择、视口与滚动位置。
- 检索查 `searchList`，手势查 `gesture` 和指针事件。安卓替换了搜索、命中、动画和部分返回逻辑。共享绘制看[地图指引](../../制作/AGENTS.md)。
- `read` / `put` 保存 `metro.stars`、`metro.recent`、`metro.big`。改变结构时兼容已有收藏和空数据。不同网页来源及安卓 WebView 的存储各自独立。

## 生成与验证

[build.py](build.py) 从 `制作/app.js` 截取几个区间，修改 `renderer.js` 的字号等参数，再把内容内联到模板。普通字符串替换未命中时可能静默跳过。改动共享代码后，检查目标片段和手机实际画面。

1. 从仓库根目录运行 `python tools/check.py mobile`，检查窄屏、横屏、特大字、搜索、收藏和手势。改动影响安卓输入时再跑 `python tools/check.py android`。
2. 需要更新实际网页时才运行 `python -X utf8 手机版/程序/build.py`。该命令会替换 `网页/index.html`，直接编辑生成物会丢失。
3. 本地文件打开时跳过 `checkUpdate`。局域网使用的 `/version`、服务脚本和网络配置留在部署机，普通开发和测试均不依赖它们。
