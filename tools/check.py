"""在临时目录中检查工作区源码，不调用安卓签名或分发服务。"""
import argparse
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
DESKTOP = Path("制作")
WEB = Path("手机版/程序")
ANDROID = Path("安卓版/工程")
TESTS = DESKTOP / "mobile/test-apk"
SUITES = ("apk", "navigation", "location", "motion", "glide")


def stage(dest):
    sources = {
        DESKTOP: ["app.js", "renderer.js", "browser.css", "browser.js", "sw.js", "page.html", "atlas.json", "official", "test.py", "verify.py"],
        WEB: ["build.py", "phone.html", "phone.js", "update.js", "phone.css", "网页/icon.png", "qa.py", "check.py"],
        ANDROID: ["build.py", "navigation.js", "location.js", "motion.js", "offline.css"],
        TESTS: [f"qa_{suite}.py" for suite in SUITES],
    }
    for folder, names in sources.items():
        for name in names:
            target = dest / folder / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / folder / name, target)


def check_data(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    stations = data["stations"]
    lines = data["lines"]
    districts = range(len(data["areas"]))
    towns = {(t["d"], t["n"]) for t in data["towns"]}
    if not lines or not stations or not towns or any(d not in districts for d, _ in towns):
        raise ValueError("地图数据缺失或街镇的区索引无效")
    station_ids = set(range(len(stations)))
    for number, line in enumerate(lines, 1):
        stops = {j for route in line["routes"] for j in route}
        if not stops or stops != set(line["ids"]) or len(stops) != len(line["ids"]) or not stops <= station_ids:
            raise ValueError(f'{line["n"]} 的站序和站点索引不一致')
        platforms = {j for j, s in enumerate(stations) if any(p["l"] == number for p in s["pos"])}
        if stops != platforms:
            raise ValueError(f'{line["n"]} 的车站和站台信息不一致')
    for s in stations:
        if not s["pos"]:
            raise ValueError(f'{s["n"]} 没有站台')
        for p in s["pos"]:
            if not 1 <= p["l"] <= len(lines) or (p["d"] != 16 and (p["d"], p["t"]) not in towns):
                raise ValueError(f'{s["n"]} 站台的线路或街镇索引无效')
    print(f'{len(lines)} 条线路，{len(stations)} 个站点，{len(data["areas"])} 个区，{len(towns)} 个街镇')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    choices = ("quick", "desktop", "mobile", "web", "android", *SUITES, "all")
    parser.add_argument("scope", nargs="?", default="quick", choices=choices)
    parser.add_argument("--apk", type=Path, help="额外比对指定 APK 的 assets/index.html")
    args = parser.parse_args()
    if args.apk and (not args.apk.is_file() or args.scope in ("quick", "mobile", "desktop", "web")):
        parser.error("--apk 需要有效的安装包路径，且只适用于安卓相关检查和 all")
    env = dict(os.environ, PYTHONUTF8="1", PYTHONDONTWRITEBYTECODE="1", PYTHONOPTIMIZE="0")

    def run(folder, script, *flags):
        print(f"→ {folder.as_posix()}/{script}", flush=True)
        subprocess.run([sys.executable, "-X", "utf8", "-B", script, *flags],
                       check=True, cwd=dest / folder, env=env)

    with TemporaryDirectory(prefix="metro-check-") as work:
        dest = Path(work)
        stage(dest)
        check_data(dest / DESKTOP / "atlas.json")
        run(WEB, "build.py")
        run(WEB, "build.py", "--desktop")
        offline = runpy.run_path(str(dest / ANDROID / "build.py"))["offline"]
        page = offline("check")
        print(f"安卓离线模板组装通过，{len(page):,} 字节")
        if args.scope in ("desktop", "all"):
            run(DESKTOP, "verify.py")
        if args.scope in ("mobile", "all"):
            run(WEB, "check.py")
        if args.scope in ("web", "all"):
            print("在网页版复测安卓交互")
            for suite in SUITES:
                run(TESTS, f"qa_{suite}.py", "--web", str(dest / "上海轨交地图.html"))
        if args.scope in ("android", "all", *SUITES):
            flags = ("--apk", str(args.apk.resolve())) if args.apk else ("--source",)
            print("核对 APK 内嵌页面并测试" if args.apk else "使用源码生成的页面，未核对 APK")
            for suite in SUITES if args.scope in ("android", "all") else (args.scope,):
                run(TESTS, f"qa_{suite}.py", *flags)
    print(f"通过 · {args.scope}")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        raise SystemExit(error.returncode) from None
