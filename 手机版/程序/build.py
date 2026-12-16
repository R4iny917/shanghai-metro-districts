from pathlib import Path
import base64
import re
import argparse

mobile = Path(__file__).resolve().parent
root = mobile.parents[1]
shared = root / '制作'
android = root / '安卓版' / '工程'


def read(folder, name):
    return (folder / name).read_text(encoding='utf-8')


def assemble(version=None, family=False):
    app = version is not None
    style = read(mobile, 'phone.css') + read(android, 'offline.css')
    extra = browser = ''
    if app:
        head = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; worker-src blob:; img-src data:">'
        timeout = '<script>setTimeout(function(){var n=document.getElementById("loading");if(!n.hidden)n.textContent="地图未能打开，请更新手机的 Android 系统 WebView 后重试。"},15000)</script>'
        help_text = f'<h3>离线版 {version}</h3><p>不需要网络，出门也能查。切换地点时地图会平滑移动，轻触地图可以停下，拖动即可接手。快滑松手后会顺势减速，慢拖或按住再松手就停。点首页右上角的“设置”，可以打开或关闭“特大字”。常用站和字号保存在这部手机上。更新时直接安装新版本，卸载或清除应用数据会清空收藏。</p>'
        osm = '© OpenStreetMap 贡献者（openstreetmap.org/copyright）'
    else:
        icon = base64.b64encode((mobile / '网页/icon.png').read_bytes()).decode('ascii')
        head = f'<link rel="icon" href="data:image/png;base64,{icon}"><link rel="apple-touch-icon" href="data:image/png;base64,{icon}">'
        timeout = ''
        style += read(shared, 'browser.css')
        extra = read(shared, 'page.html')
        browser = read(shared, 'browser.js')
        help_text = '<h3>网页操作</h3><p>长按地图或单击鼠标右键可查位置。滚轮缩放，快速拖动后松手会顺势滑动，轻触可停下。按 / 搜索，方向键选择结果，回车打开，Esc 返回。地图获得焦点后可用方向键平移、加减键缩放。</p><p>在设置里可以开启特大字。收藏、最近查看和图层偏好只保存在当前浏览器，清除网站数据后会重置。与安卓应用分开保存。</p>'
        if family:
            help_text += '<p>家庭网页可添加到主屏幕。更新时请按提示刷新，重新打开需要连接提供地图的电脑。</p>'
            extra += '<button id="fresh" hidden>地图已更新，点此刷新</button>'
            browser += read(mobile, 'update.js')
        osm = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap 贡献者</a>'

    fields = dict(
        HEAD=head, STYLE=style, TIMEOUT=timeout, EXTRAS=extra,
        DATA=read(shared, 'atlas.json'), RENDER=read(shared, 'renderer.js'),
        ENGINE=read(shared, 'app.js'), TOP='18' if app else '(desktop()?80:18)',
        VIEW_TOP=('' if app else 'desktop()?Infinity:')+"$('.views').getBoundingClientRect().top",
        NAVIGATION=read(android, 'navigation.js'), LOCATION=read(android, 'location.js'),
        PLATFORM_HELP=help_text, OSM=osm, DEVICE='手机' if app else '浏览器',
        START="'center'" if app else "desktop()?'network':'center'",
        PRESET='' if app else "view==='network'?[-51,-22,46,38]:",
        OVERVIEW='' if app else 'if(home&&desktop())renderOverview();else ',
        SMALL='' if app else '!desktop()&&',
        INERT='true' if app else '!desktop()', CLEAR='' if app else "q.value='';",
        PUSH='' if app else 'pushPage()', BACK='back()' if app else 'backPage()',
        WEB=browser
    )
    page = read(mobile, 'phone.html').replace('__APP__', read(mobile, 'phone.js'))
    page = page.replace('__MOTION__', read(android, 'motion.js').rstrip('\n'))
    return re.sub(r'__([A-Z_]+)__', lambda m: fields[m[1]], page)


def build(desktop=False):
    target = root / '上海轨交地图.html' if desktop else mobile / '网页/index.html'
    page = assemble(family=not desktop)
    tmp = target.with_suffix('.part')
    tmp.write_bytes(page.encode('utf-8'))
    tmp.replace(target)
    return target


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='生成上海轨交地图单文件网页')
    parser.add_argument('--desktop', action='store_true', help='生成电脑版及 Pages 用的网页，默认生成家庭网页')
    print(build(parser.parse_args().desktop))
