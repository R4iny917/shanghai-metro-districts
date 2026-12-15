from pathlib import Path
import argparse, csv, hashlib, json, os, re, secrets, shutil, subprocess, tempfile, zipfile

src = Path(__file__).resolve().parent
web = src.parents[1] / '手机版' / '程序' / '网页' / 'index.html'
sdk = Path(os.getenv('ANDROID_HOME') or os.getenv('ANDROID_SDK_ROOT') or Path(src.anchor) / 'Android' / 'Sdk')
bt = sdk / 'build-tools/36.0.0'
android = sdk / 'platforms/android-36.1/android.jar'
signer = bt / 'lib/apksigner.jar'
keys = Path.home() / '.android' / 'shanghai-metro'
identity = src / 'signer.sha256'
district_colors = {
    '黄浦区': '#ff7f78', '徐汇区': '#94e4db', '长宁区': '#69b760', '静安区': '#de84ce',
    '普陀区': '#f5b8ac', '虹口区': '#58e3ac', '杨浦区': '#e59263', '闵行区': '#b2a2f8',
    '宝山区': '#689cf8', '嘉定区': '#fdc85d', '浦东新区': '#e8d35c', '金山区': '#9eb8f6',
    '松江区': '#b8d77f', '青浦区': '#4eb6a6', '奉贤区': '#ec8991', '崇明区': '#aad195',
}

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
    html = web.read_text(encoding='utf-8')
    def edit(start, stop, replacement):
        nonlocal html
        a = html.index(start)
        b = html.index(stop, a)
        html = html[:a] + replacement + html[b:]
    edit('<link rel="icon"', '<style>', '')
    edit('<button id="fresh"', '<script id="atlas-code"', '\n')
    edit('let initialVersion=', 'bootPainter();view=', '')
    edit('<h3>家庭版</h3>', '<h3>地图说明</h3>',
         f'<h3>离线版 {version}</h3><p>不需要网络，出门也能查。切换地点时地图会平滑移动，轻触地图可以停下，拖动即可接手。快滑松手后会顺势减速，慢拖或按住再松手就停。点首页右上角的“设置”，可以打开或关闭“特大字”。常用站和字号保存在这部手机上。更新时直接安装新版本，卸载或清除应用数据会清空收藏。</p>')
    edit('<a href="https://www.openstreetmap.org/copyright"', '，使用 ODbL',
         '© OpenStreetMap 贡献者（openstreetmap.org/copyright）')
    edit(' try{history.pushState', '\n}', '')
    edit('function goBack(){', 'function home(', """function goBack(){back()}
function appBack(){
 if(!searching&&page==='home')return false
 cancelTap();back();return true
}
""")
    html = html.replace(" else if(b.id==='fresh')location.reload()", '').replace('浏览器无法保存','手机无法保存')
    html = html.replace('#toast,#fresh{','#toast{').replace('#fresh{top:calc(80px + var(--top));bottom:auto}', '')
    html = html.replace('r.at(-1)', 'r[r.length-1]').replace('.at(-1)||.1', '.pop()||.1')
    html = html.replace('ctx.roundRect(', '(ctx.roundRect||ctx.rect).call(ctx,')
    html = html.replace('routes[1].findLastIndex(j=>routes[0].includes(j))',
                        'routes[1].length-1-routes[1].slice().reverse().findIndex(j=>routes[0].includes(j))')
    html = html.replace("return [mode,sel,hover?.k", "return [mode,sel,big,hover?.k")
    for name, prop in [('hover','k'),('hover','i'),('t','n'),('focus','includes(i)'),('focus','length'),('activeLines','includes(j+1)')]:
        html = html.replace(f'{name}?.{prop}', f'({name}&&{name}.{prop})')
    html = html.replace('p.d!==groups[groups.length-1]?.d','!groups.length||p.d!==groups[groups.length-1].d')
    html = html.replace("return JSON.parse(localStorage.getItem('metro.'+name))??empty", "let value=JSON.parse(localStorage.getItem('metro.'+name));return value==null?empty:value")
    html = html.replace('ctx.resetTransform()', 'ctx.setTransform(1,0,0,1,0,0)')
    html = html.replace('l.parts=Object.fromEntries(Object.entries(l.pt).map(([d,p])=>[d,path(p)]))',
                        'l.parts={};for(let [d,p] of Object.entries(l.pt))l.parts[d]=path(p)')
    html = html.replace('placeholder="车站、线路、区名或街镇"', 'placeholder="站名、线路、区名"')
    wide = '(min-width:760px),(min-width:580px) and (max-height:550px)'
    html = html.replace('innerWidth>=760', f"matchMedia('{wide}').matches")
    html = html.replace('@media(min-width:760px)', '@media'+wide)
    html = html.replace('@media(max-height:550px) and (max-width:759px)', '@media(max-height:550px) and (max-width:579px)')
    html = html.replace('@media(max-width:759px)', '@media(max-width:579px),(max-width:759px) and (min-height:551px)')
    html = html.replace('inset:0;', 'top:0;right:0;bottom:0;left:0;').replace('inset:0 0 var(--home)', 'top:0;right:0;bottom:var(--home);left:0')
    html = html.replace('inset:auto 0 0;', 'right:0;bottom:0;left:0;').replace('inset:45% 0 auto;', 'top:45%;left:0;right:0;')
    html = html.replace('inset:0 0 0 400px', 'bottom:0;left:400px')
    html = html.replace('</style>', (src / 'offline.css').read_text(encoding='utf-8') + '</style>')
    html = html.replace('<style>', '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; worker-src blob:; img-src data:"><style>')
    html = html.replace('<div id="loading">正在打开上海轨交地图…</div>',
                        '<div id="loading">正在打开上海轨交地图…</div><script>setTimeout(function(){var n=document.getElementById("loading");if(!n.hidden)n.textContent="地图未能打开，请更新手机的 Android 系统 WebView 后重试。"},15000)</script>')
    motion = (src / 'motion.js').read_text(encoding='utf-8')
    edit('function back(){', 'function goBack()', '')
    edit('function fitCurrent(){', 'const camera=()=>', motion)
    def change(a, b):
        nonlocal html
        if html.count(a) != 1:
            raise ValueError('手机版已改变，请检查安卓适配 ' + a)
        html = html.replace(a,b)
    atlas, _ = json.JSONDecoder().raw_decode(html, html.index('const data=') + len('const data='))
    palette = [district_colors[a['n']] for a in atlas['areas']] + ['#bdc7ca']
    edit('const paint=', 'const mix=', f'const paint={palette}\n')
    change("stroke(A[i].path,'#ffffffc0',2.3)", "stroke(A[i].path,'#ffffffc0',2.7)")
    change("'#526f81',active?2.3:Z>18?1.45:1,active?[]:[5,3]",
           "'#3e5e73',active?2.5:Z>18?1.65:1.25,active?[]:[5,3]")
    change('painter.onmessage=({data:m})=>{', 'painter.onmessage=({data:m})=>{\n   if(m.job.overview){storeOverview(m);return}')
    change('painter.terminate();painter=null;', "if(flight)endMotion(false);worldKey='';painter.terminate();painter=null;")
    change('Object.assign(layers,state[3])','Object.assign(layers,{bare:false,section:-1,run:null,linked:null},state[3])')
    change('if(poster&&W===1260){','if(layers.bare){markers=[];labels=[];return}if(poster&&W===1260){')
    change('function setTiles(image){','function setTiles(image,dest=front){')
    start, stop = html.index('function setTiles('),html.index('function present(')
    html = html[:start]+html[start:stop].replace('front.', 'dest.')+html[stop:]
    change('function draw(){', 'function draw(){if(flight&&jobId>=flight.id)endMotion(false)')
    change('function present(m){', '''function present(m){
 if(receiveMotion(m))return
 front.style.opacity=''
 overview.style.display=''
 prepareOverview()''')
    change('setTiles(image);image.close()', 'setTiles(image);if(image.close)image.close()')
    change('paintMap();setTiles(C);C.width=1;C.height=1', 'paintMap()')
    change('present({job,markers,labels});return','present({job,markers,labels,image:C});C.width=1;C.height=1;return')
    change('stack=[];autoView=true;render();resize()', 'stack=[];autoView=true;render();resize(true)')
    change('if(searching){hideFind();resize()}else remember()', 'if(searching)hideFind();else remember()')
    change('if(autoView)fitCurrent()\n else{Y+=(lift-old)/2/Z;translatePicture();settle()}', '''if(level===2&&!wide()){lastOpenLift=old;return}
 if(autoView)fitCurrent()
 else moveMap(X,Y+(lift-old)/2/Z,Z)''')
    change('let old=lift,scroll=body.scrollTop','let old=level===2?lastOpenLift:lift,scroll=body.scrollTop')
    change('if(e.button!==0)return', 'if(e.button!==0)return;const stopped=closeProbe()||interruptMove()')
    change('points.set(e.pointerId,p)'+chr(10)+' if(points.size>1)', 'points.set(e.pointerId,p);startProbe(e,p)'+chr(10)+' if(points.size>1)')
    change('function appBack(){', 'function appBack(){if(closeProbe())return true;')
    change('bootPainter();view=', (src / 'location.js').read_text(encoding='utf-8') + chr(10) + 'bootPainter();view=')
    change('<h3>找车站</h3>', '<h3>长按查位置</h3><p>在地图上按住半秒，蓝点会标出按下的位置。下方显示估算的区和街镇，以及图内最近的轨交站。点站名可看详情，轻点地图即可关闭。距离按站台位置估算，步行距离和出入口位置会有差别。区界附近建议先放大再按。</p><h3>找车站</h3>')
    change('touchMoved=false;first=p','touchMoved=stopped;first=p;swipe=[];sampleSwipe(e)')
    change('if(points.size>1){touchMoved=true;', 'if(points.size>1){swipe=null;touchMoved=true;')
    change('else if(points.size===1){X-=', 'else if(points.size===1){if(swipe)sampleSwipe(e);X-=')
    change('if(touchMoved){settle();return}', 'if(touchMoved){if(!swipe||!glide(e))settle();return}')
    change('let [u,v]=geo(a,b)', 'interruptMove()\n let [u,v]=geo(a,b)')
    change("if(!k)return\n if(k==='big')", "if(!k)return\n interruptMove()\n if(k==='big')")
    edit('function hit(', 'const main=', '')
    edit('function searchList()', 'function refreshPanel()', (src / 'navigation.js').read_text(encoding='utf8') + '\n')
    change('if(item)select(item.k,item.i)', 'openHit(item)')
    change('function select(k,i){', 'function select(k,i,section=-1,linked=null){')
    edit("page='detail';level=1;mode=k;sel=i;slice=-1", '  let n=S[i].n', """page='detail';level=1;mode=k;sel=i;slice=section;activeRun=null;lineFocus=linked
 revealFor(k)
 if(k==='s'){
""")
    change('slice=-1;view=v', "slice=-1;activeRun=null;lineFocus=null;view=v;revealFor('')")
    change('level,slice,X,Y,Z,autoView,scroll:', 'level,slice,activeRun,lineFocus,revealed,X,Y,Z,autoView,scroll:')
    change("k==='big'?big:layers[k]", "k==='big'?big:preferred[k]")
    change('Object.assign(layers,{rail:true,district:true,town:true,names:true,ring:false})','saveLayers(defaultLayers)')
    edit('  layers[k]=e.target.checked', 'document.onkeydown', '  setLayer(k,e.target.checked)\n }\n}\n')
    change("d.go.split(':');select(k,+i)", "d.go.split(':');select(k,+i,d.section==null?-1:+d.section,'local'in d?localLine(+i):null)")
    change("const row=(k,i,hint='')=>{", "const row=(k,i,hint='',section=-1,local=false)=>{")
    change('class="row" ${act(k,i)}', '''class="row" ${act(k,i)}${local?' data-local':section<0?'':' data-section="'+section+'"'}''')
    change("row('l',i,'本区段 '+ss.length+' 站')", "row('l',i,(t?'本街镇 ':'本区段 ')+ss.length+' 站',t?-1:d,!!t)")
    change("row('l',p.l,area(p.d)+' · '+p.t)", "row('l',p.l,area(p.d)+' · '+p.t,-1,true)")
    change('const t=title(k,i)', "const twin=k==='s'&&stopName(i)!==S[i].n,t=twin?stopName(i):title(k,i)")
    change("const mark=k==='s'?nums(", "const mark=twin?lineTag(i):k==='s'?nums(")
    change(">${stopName(j)}</button>", ">${stationLabel(j)}</button>")
    change('class="grow">${stopName(j)}</span>', 'class="grow">${stationLabel(j)}</span>')
    station_row = html.split('   for(let j of ss)h+=', 1)[1].splitlines()[0]
    change('   for(let j of ss)h+=' + station_row, '   for(let j of ss)h+=lineStop(j)')
    change('function lineDetail(){', 'function lineStop(j){const l=L[sel-1];return ' + station_row +
           '}\nfunction lineDetail(){\n if(lineFocus&&lineFocus.town>=0)return townLine()')
    change("h+=band(d,ss.length+' 站')", 'h+=runHeading(d,ss)')
    change('if(sel===11)routes[1]', '''if(sel===4&&slice===pos(routes[0][0],sel).d){
  const start=routes[0].findIndex(j=>pos(j,sel).d!==slice)
  if(start>0)routes[0].push(...routes[0].splice(0,start))
 }
 if(sel===11)routes[1]''')
    change('下一站回到宜山路。', "下一站回到'+stopName(routes[0][0])+'。")
    change('if(slice<0)return l.box', 'if(lineFocus)return localBounds()\n  if(slice<0)return l.box')
    change('let [x,y,u,v]=bounds(l.ids.map', '''if(activeRun&&activeRun.ids.length===1){
   const [x,y]=pos(activeRun.ids[0],sel).p
   return [x-1.48,y-1.4,x+1.48,y+1.4]
  }
  let [x,y,u,v]=bounds((activeRun?activeRun.ids:l.ids).map''')
    edit('  let adj=unique(', ' for(let d of ds){', '  h+=adjacentStops(neighbors(p),p)\n }\n')
    change('</p>${nums(s.pos.map(p=>p.l))}</div>', '</p>${stationLines(s)}</div>')
    change("l:'沿线各站'", "l:mode==='l'&&(slice>=0||lineFocus)?L[sel-1].n:'沿线各站'")
    change('return [mode,sel,big,', 'return [mode,sel,slice,activeRun&&activeRun.ids,lineFocus&&lineFocus.station,lineFocus&&lineFocus.town,big,')
    change('hover,{...layers,big}', 'hover,{...layers,big,section:slice,run:activeRun,linked:lineFocus}')
    change('layers.big=big', 'layers.big=big;layers.section=slice;layers.run=activeRun;layers.linked=lineFocus')
    change(' let activeLines=hl?', ''' const linked=hl&&layers.linked
 const town=linked?linked.town:-1
 if(linked)hs=linked.station
 if(town>=0)hd=T[town].d
 let activeLines=hl?''')
    change('if(active)ps=s.pos','if(active&&!hl)ps=s.pos')
    change(' let areas=layers.district', ''' const section=hl&&layers.section>=0&&layers.section<16?layers.section:-1
 if(section>=0)focus=[section]
 if(town>=0)focus=[hd]
 const inSection=i=>town>=0?linked.ids.includes(i):section<0||(layers.run?layers.run.ids.includes(i):pos(i,hl).d===section)
 let areas=layers.district''')
    change("Z>=39||mode==='t'", "Z>=39||mode==='t'||town>=0")
    change("if(mode==='t'&&sel===j)fill", "if(town===j||mode==='t'&&sel===j)fill")
    change("if(mode==='t'&&areas)stroke(T[sel].path", "if((town>=0||mode==='t')&&areas)stroke(T[town>=0?town:sel].path")
    change("stroke(L[i-1].path,'white',lw+3.5);stroke(L[i-1].path,L[i-1].color,lw+1.6)", '''
   const l=L[i-1]
   let track=l.path
   if(town>=0){
    stroke(l.path,mix(l.color,.43),lw)
    ctx.save();ctx.clip(T[town].path,'evenodd')
   }
   if(section>=0&&l.parts[section]){
    stroke(l.path,mix(l.color,.43),lw)
    track=layers.run?path(layers.run.parts.map(j=>l.pt[section][j])):l.parts[section]
   }
   stroke(track,'white',lw+3.5);stroke(track,l.color,lw+1.6)
   if(town>=0)ctx.restore()
  ''')
    change('  for(let [a,b]of screens){', '''  if(!inSection(i))ctx.globalAlpha=.48
  for(let [a,b]of screens){''')
    change('  mset.push({i,x,y,r,active', '''  ctx.globalAlpha=1
  mset.push({i,x,y,r,active''')
    change("active?'white':'#20394d','s'", "active?'white':inSection(i)?'#20394d':'#657788','s'")
    change(' mset.sort((a,b)=>b.rank-a.rank)', ''' if(town>=0)for(const o of mset)if(inSection(o.i))o.rank+=1000
 if(hl&&layers.section>=0)for(const o of mset){
  const platform=pos(o.i,hl)
  if(platform&&platform.d===layers.section&&inSection(o.i))o.rank+=1000
 }
 mset.sort((a,b)=>b.rank-a.rank)''')
    change("body.scrollTop=0\n $$('.segments button')", "body.scrollTop=0\n if(detail&&mode==='l'&&slice>=0)alignRuns()\n if(detail&&lineFocus&&lineFocus.station>=0)alignStation()\n $$('.segments button')")
    edit(' else if(d.slice!=null){', " else if(b.id==='clear')", ' else if(d.slice!=null)chooseSlice(+d.slice)\n')
    change('输入站名的一部分即可。', '可输入站名、旧站名、“浦东机场T2”“虹桥T1”“三号线”或“3号线虹口”。搜“昆山”可查看 11 号线昆山段或选择松江区的小昆山镇。同名车站请按彩色线路标识选择。')
    change('<h3>看大图</h3>', '<p>在车站详情点线路，地图显示这一站和前后几站。在街镇详情点线路，列表只显示该街镇内的车站。点“全线”可恢复整条线路。</p><h3>看大图</h3><p>图层设置保存在本机。查站和查看街镇时会临时显示所需图层，返回后恢复原来的选择。</p>')
    change('再点彩色区名看这一段。', '再点彩色区名，或在区内点线路，地图和车站列表会一起定位。点“另一段”或“看支线”切换位置，点“全线”看整条线路。相邻站跨区时会标出所到的区。点地图上重叠的线路时，可以选择要看的线路。')
    if any(k in html for k in ('checkUpdate','fetch(','/version','Wi-Fi','history.pushState','<a href=','icon.png')):
        raise ValueError('仍有网页依赖，请检查离线版')
    if not all(k in html for k in ('特大字', "put('big'", 'appBack()', 'const data=', 'bootPainter();view=')):
        raise ValueError('手机版已改变，请检查安卓适配')
    return html.encode('utf8')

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
