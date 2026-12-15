"""Genera sw-archivos.js: la lista de archivos que la app guarda para verse sin internet.
Uso: python3 .github/offline/lista-archivos.py  (desde la raíz del repo)"""
import hashlib, json, pathlib, re
R = pathlib.Path(".")
FUERA = re.compile(r"^(\.|CNAME$|sw\.js$|sw-archivos\.js$)|(^|/)(_headers|robots\.txt|llms\.txt|sitemap\.xml|BingSiteAuth\.xml|google[\w-]*\.html|[^/]*\.md)$")
archivos, h = [], hashlib.sha256()
for p in sorted(R.rglob("*")):
    rel = p.as_posix()
    if not p.is_file() or rel.startswith((".git/", ".github/", ".claude/")) or FUERA.search(rel):
        continue
    h.update(rel.encode()); h.update(p.read_bytes())
    archivos.append("./" if rel == "index.html" else rel[:-len("index.html")] if rel.endswith("/index.html") else rel)
js = "// Generado por .github/offline/lista-archivos.py. No editar a mano.\n"
js += f"self.VERSION = {json.dumps(h.hexdigest()[:12])};\nself.ARCHIVOS = {json.dumps(archivos, ensure_ascii=False, indent=0)};\n"
pathlib.Path("sw-archivos.js").write_text(js, encoding="utf-8")
print(len(archivos), "archivos, versión", h.hexdigest()[:12])
