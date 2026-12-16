from pathlib import Path
import runpy, argparse, csv, hashlib, json, os, re, secrets, shutil, subprocess, tempfile, zipfile

src = Path(__file__).resolve().parent
web = src.parents[1] / '手机版' / '程序' / 'build.py'
sdk = Path(os.getenv('ANDROID_HOME') or os.getenv('ANDROID_SDK_ROOT') or Path(src.anchor) / 'Android' / 'Sdk')
bt = sdk / 'build-tools/36.0.0'
android = sdk / 'platforms/android-36.1/android.jar'
signer = bt / 'lib/apksigner.jar'
keys = Path.home() / '.android' / 'shanghai-metro'
identity = src / 'signer.sha256'
def run(*args, **kw):
    subprocess.run(args, check=True, **kw)

def out(*args):
    return subprocess.check_output(args).decode('utf-8', 'replace')

def signing():
    store = keys / 'offline.p12'
    secret = keys / 'store.pass'
    if not keys.exists() and not identity.exists():
        sid = next(csv.reader([out('whoami','/user','/fo','csv','/nh').strip()]))[1]
        if not re.fullmatch('S-1-[0-9-]+',sid):
            raise RuntimeError('无法确认签名文件夹的访问权限')
        keys.mkdir(parents=True)
        run('icacls', keys, '/inheritance:r', '/grant:r', '*'+sid+':(OI)(CI)F', stdout=subprocess.DEVNULL)
        pwd = secrets.token_urlsafe(36)
        run('keytool','-genkeypair','-alias','offline','-keyalg','RSA','-keysize','3072',
            '-validity','15000','-dname','CN=Shanghai Family Transit Map',
            '-keystore',store,'-storetype','PKCS12','-storepass:env','APK_STORE_PWD',
            env=dict(os.environ, APK_STORE_PWD=pwd))
        secret.write_text(pwd, encoding='ascii')
    if not (store.is_file() and secret.is_file()):
        raise RuntimeError('签名文件不完整，请从备份恢复，不能更换签名')
    return store, secret

def offline(version):
    page = runpy.run_path(str(web))['assemble'](version=version)
    if any(k in page for k in ('checkUpdate','fetch(','/version','Wi-Fi','history.pushState','<a href=','icon.png')):
        raise ValueError('仍有网页依赖，请检查离线版')
    if not all(k in page for k in ('特大字', "put('big'", 'appBack()', 'const data=', 'bootPainter();view=')):
        raise ValueError('离线页面缺少必要功能')
    return page.encode('utf8')

def build(version, code, target):
    if not re.fullmatch(r'\d+(?:\.\d+){1,3}',version) or not 0 < code < 2100000000:
        raise ValueError('请指定数字版本号和递增的版本代码')
    data = offline(version)
    with tempfile.TemporaryDirectory(prefix='metro-build-') as wd:
        tmp = Path(wd)
        shutil.copytree(src / 'res',tmp / 'res')
        for name in ['AndroidManifest.xml','MapActivity.java']:
            shutil.copyfile(src / name,tmp / name)
        (tmp/'assets').mkdir()
        (tmp/'assets/index.html').write_bytes(data)
        (tmp/'classes').mkdir()
        run(bt/'aapt2.exe','compile','--dir','res','-o','res.zip',cwd=wd)
        run(bt/'aapt2.exe','link','-I',android,'-A','assets','--manifest','AndroidManifest.xml',
            '--version-name',version,'--version-code',str(code),'-o','raw.apk','res.zip',cwd=wd)
        run('javac','-J-Duser.language=en','-Xlint:-options','-encoding','UTF-8','--release','8','-classpath',android,'-d','classes','MapActivity.java',cwd=wd)
        run('java','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--release','--lib',android,
            '--min-api','26','--output','.',*sorted((tmp/'classes').rglob('*.class')),cwd=wd)
        with zipfile.ZipFile(tmp/'raw.apk','a',zipfile.ZIP_DEFLATED) as archive:
            archive.write(tmp/'classes.dex','classes.dex')
        run(bt/'zipalign.exe','-f','4','raw.apk','aligned.apk',cwd=wd)
        store, secret = signing()
        run('java','-jar',signer,'sign','--ks',store,'--ks-key-alias','offline',
            '--ks-pass','file:'+str(secret),'--v4-signing-enabled','false','--out','result.apk','aligned.apk',cwd=wd)
        result = tmp / 'result.apk'
        check = out('java','-jar',signer,'verify','--verbose','--print-certs',result)
        cert = re.search('certificate SHA-256 digest: ([0-9a-f]+)',check).group(1)
        if identity.exists() and identity.read_text().strip() != cert:
            raise RuntimeError('签名与旧版不一致')
        if 'Verified using v2 scheme (APK Signature Scheme v2): true' not in check:
            raise RuntimeError('签名检查失败')
        run(bt/'zipalign.exe','-c','4',result)
        info = out(bt/'aapt.exe','dump','badging',result)
        if 'uses-permission' in info or 'application-debuggable' in info or 'cn.shmetro.familymap.MapActivity' not in info:
            raise RuntimeError('权限或入口不正确')
        with zipfile.ZipFile(result) as archive:
            if archive.read('assets/index.html')!=data or not archive.read('classes.dex').startswith(b'dex'):
                raise RuntimeError('打包数据检查失败')
        if not identity.exists():
            identity.write_text(cert+'\n',encoding='ascii')
        print(info.splitlines()[0])
        print('已验证签名、权限、代码及地图内容，APK SHA256',hashlib.sha256(result.read_bytes()).hexdigest())
        target.parent.mkdir(exist_ok=True,parents=True)
        stage = target.with_suffix('.apk.part')
        shutil.copyfile(result,stage)
        stage.replace(target)
        print(target, target.stat().st_size, 'bytes')

if __name__=='__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('version')
    ap.add_argument('code',type=int)
    args = ap.parse_args()
    build(args.version,args.code,src.parent / f'上海轨交地图-{args.version}.apk')
