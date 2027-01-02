from pathlib import Path
import base64,re,json,html
p=Path('index.html').read_text()
ver=json.load(open('version.json'))['build']
def data(typ,buf):return 'data:'+typ+';base64,'+base64.b64encode(buf).decode('ascii')
mods={}
for f in Path('game').glob('*.js'):
 # A local file may share a browser storage origin with earlier downloaded builds.
 # Use an isolated bank, album and preferences. Leave JSON interchange identifiers intact.
 s=f.read_text().replace('gongqiang-chunxin.', 'gongqiang-chunxin.local'+ver+'.').replace("'cx.'", "'cx.local"+ver+".'")
 s=re.sub(r"'\./([\w-]+\.js\?v=\d+)'",r"'cx/\1'",s)
 s=s.replace('import.meta.url',"new URL('game/'+ 'album-view.js',document.baseURI)")
 mods['cx/'+f.name+'?v='+ver]=data('text/javascript;charset=utf-8',s.encode())
p=p.replace("'cx.upright'", "'cx.local"+ver+".upright'")
p=p.replace('<script type="module">', '<script type="importmap">'+json.dumps({'imports':mods})+'</script>\n<script type="module">')
p=p.replace("import('./game/app.js?v="+ver+"')","import('cx/app.js?v="+ver+"')")
p=p.replace('if (installed &&','if (false && installed &&')
p=re.sub('<link[^>]+(manifest|preload[^>]+song.woff)[^>]*>','',p)
p=p.replace('<link rel="stylesheet" href="game/style.css?v='+ver+'">','<style>'+Path('game/style.css').read_text().replace('url(song.woff?v='+ver+')','url('+data('font/woff',Path('game/song.woff').read_bytes())+')').replace('url(art/','url(game/art/')+'</style>')
p=p.replace('宫墙春信</title>','宫墙春信 · 0.30.0 本地试玩</title>')
Path('本地试玩.html').write_text(p)
