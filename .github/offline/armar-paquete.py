"""Arma una copia de Agistudio que se puede ver sin internet (abriendo index.html desde archivos)."""
import os, re, shutil, subprocess, pathlib, sys
# Uso: python3 armar-paquete.py <repo> <salida/agistudio> <carpeta con node_modules>
SRC=pathlib.Path(sys.argv[1]); OUT=pathlib.Path(sys.argv[2]); T=pathlib.Path(sys.argv[3])
if OUT.exists(): shutil.rmtree(OUT)
shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns(".git",".github","CNAME","sw.js","sw-archivos.js","manifest.webmanifest","_headers","robots.txt","llms.txt","*.md","google*.html","Bing*.xml","BingSiteAuth.xml","mediapipe"))
nm=T/"node_modules"
def rel(frm, to): return os.path.relpath(to, frm.parent).replace(os.sep,"/")
# nav.js: popover polyfill local (classic script inject)
nav=OUT/"assets/nav.js"; t=nav.read_text()
t=t.replace('import("./libs/popover.min.js");',
 '/* polyfill cargado localmente en la página */')
nav.write_text(t)
ESB=str(nm/".bin/esbuild")
def bundle(entry, outfile):
    subprocess.run([ESB, str(entry), "--bundle", "--format=iife", "--target=es2020", "--log-level=error", f"--outfile={outfile}"], check=True)
n=0
def POLY(h): return f'<script src="{rel(h, OUT/"assets/libs/popover.iife.min.js")}" defer></script>\n'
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
    # directory links -> index.html
    t=re.sub(r'href="((?:\.\./|\./)*(?:[\w-]+/)*)"', lambda m: f'href="{m.group(1) if m.group(1) not in ("./",) else ""}index.html"' if not m.group(1).startswith(("http","#")) and (m.group(1)=="" or m.group(1).endswith("/")) and m.group(1)!="" else m.group(0), t)
    t=t.replace('href="${d.id}/"','href="${d.id}/index.html"')
    if t!=orig: html.write_text(t)
print("bundled",n)
av=OUT/"assets/herr-avisos.js"; t=av.read_text()
t='var __agisBase=(document.currentScript&&new URL("agis/",document.currentScript.src).href)||"";\n'+t.replace('src="/assets/agis/checador.png"','src="${__agisBase}checador.png"')
av.write_text(t)

shutil.copy(pathlib.Path(__file__).with_name("LEEME.txt"), OUT/"LEEME.txt")
