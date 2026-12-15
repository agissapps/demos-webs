"""Arma una copia de Agistudio que se puede ver sin internet (abriendo index.html desde archivos)."""
import os, re, shutil, subprocess, urllib.request, pathlib, sys
# Uso: python3 armar-paquete.py <repo> <salida/agistudio> <carpeta con node_modules>
SRC=pathlib.Path(sys.argv[1]); OUT=pathlib.Path(sys.argv[2]); T=pathlib.Path(sys.argv[3])
if OUT.exists(): shutil.rmtree(OUT)
shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns(".git",".github","CNAME","sw.js","sw-archivos.js","manifest.webmanifest","_headers","robots.txt","llms.txt","*.md","google*.html","Bing*.xml","BingSiteAuth.xml"))
lib=OUT/"assets/offline"; lib.mkdir(parents=True)
nm=T/"node_modules"
shutil.copy(nm/"qrcode-generator/qrcode.js", lib/"qrcode.min.js")
shutil.copy(nm/"html-to-image/dist/html-to-image.js", lib/"html-to-image.js")
shutil.copy(nm/"@oddbird/popover-polyfill/dist/popover.iife.min.js", lib/"popover.js")
# Google fonts for presidio
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
furl="https://fonts.googleapis.com/css2?family=Gloock&family=Hanken+Grotesk:wght@400;500;600&display=swap"
css=urllib.request.urlopen(urllib.request.Request(furl,headers={"User-Agent":UA})).read().decode()
fdir=OUT/"presidio/fuentes"; fdir.mkdir()
def grab(m):
    u=m.group(1); name=re.sub(r"[^A-Za-z0-9._-]","_",u.split("/s/")[-1])
    (fdir/name).write_bytes(urllib.request.urlopen(u).read()); return f"url(fuentes/{name})"
css=re.sub(r"url\((https://[^)]+)\)",grab,css)
(OUT/"presidio/fuentes.css").write_text(css)
def rel(frm, to): return os.path.relpath(to, frm.parent).replace(os.sep,"/")
# nav.js: popover polyfill local (classic script inject)
nav=OUT/"assets/nav.js"; t=nav.read_text()
t=t.replace('import("https://unpkg.com/@oddbird/popover-polyfill@0.4.4/dist/popover.min.js");',
 '/* polyfill cargado localmente en la página */')
nav.write_text(t)
menus=OUT/"herramientas/menus.js"; t=menus.read_text()
t=t.replace("https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js","../assets/offline/html-to-image.js"); menus.write_text(t)
ESB=str(nm/".bin/esbuild")
def bundle(entry, outfile):
    subprocess.run([ESB, str(entry), "--bundle", "--format=iife", "--target=es2020", "--log-level=error", f"--outfile={outfile}"], check=True)
n=0
def POLY(h): return f'<script src="{rel(h, OUT/"assets/offline/popover.js")}" defer></script>\n'
for html in OUT.rglob("*.html"):
    t=html.read_text(); orig=t
    def ext(m):
        global n
        src=(html.parent/m.group(1)).resolve(); n+=1
        out=html.parent/f"_offline_{src.stem}.js"; bundle(src,out)
        return POLY(html)+f'<script src="{out.name}" defer></script>'
    t=re.sub(r'<script type="module" src="([^"]+)"></script>', ext, t)
    def inl(m):
        global n
        n+=1; entry=html.parent/f"_entry_{html.stem}_{n}.mjs"; entry.write_text(m.group(1))
        out=html.parent/f"_offline_{html.stem}_{n}.js"; bundle(entry,out); entry.unlink()
        return POLY(html)+f'<script src="{out.name}" defer></script>'
    t=re.sub(r'<script type="module">(.*?)</script>', inl, t, flags=re.S)
    t=t.replace('src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"', 'src="../assets/offline/qrcode.min.js"')
    if "fonts.googleapis.com/css2" in t:
        t=re.sub(r'\s*<link rel="preconnect"[^>]*fonts\.g[^>]*>', "", t)
        t=re.sub(r'<link href="https://fonts.googleapis.com/css2[^"]*" rel="stylesheet">','<link href="fuentes.css" rel="stylesheet">',t)
    # directory links -> index.html
    t=re.sub(r'href="((?:\.\./|\./)*(?:[\w-]+/)*)"', lambda m: f'href="{m.group(1) if m.group(1) not in ("./",) else ""}index.html"' if not m.group(1).startswith(("http","#")) and (m.group(1)=="" or m.group(1).endswith("/")) and m.group(1)!="" else m.group(0), t)
    t=t.replace('href="${d.id}/"','href="${d.id}/index.html"')
    if t!=orig: html.write_text(t)
print("bundled",n)
av=OUT/"assets/herr-avisos.js"; t=av.read_text()
t='var __agisBase=(document.currentScript&&new URL("agis/",document.currentScript.src).href)||"";\n'+t.replace('src="/assets/agis/checador.png"','src="${__agisBase}checador.png"')
av.write_text(t)

shutil.copy(pathlib.Path(__file__).with_name("LEEME.txt"), OUT/"LEEME.txt")
