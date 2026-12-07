"""Copy extra published Webflow pages (listed in tools/extra-pages.txt) plus any files they use
that public/ doesn't already have, into webflow-extra/. Run by .github/workflows/mirror-pages.yml."""
import json, os, re, urllib.parse, urllib.request
BASE = "https://aurorashouse-a05d099b5f36d569ed83fa405a.webflow.io"
OUT = "webflow-extra"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) aurorashouse-mirror"}
ASSET = re.compile(r"""https?://[^"'\s()<>\\]+?\.(?:png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|woff2?|ttf|otf|ico|json|lottie|css|js)(?:\?[^"'\s()<>]*)?""", re.I)
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120) as r: return r.read()
def clean(n):
    for _ in range(3): n = urllib.parse.unquote(n)
    return re.sub(r"[^A-Za-z0-9._-]+", "-", n)
have = {f for _, _, fs in os.walk("public") for f in fs}
pages = [l.strip() for l in open("tools/extra-pages.txt") if l.strip()]
files, fails = {}, []
os.makedirs(f"{OUT}/files", exist_ok=True)
for p in pages:
    h = get(BASE + p).decode()
    open(f"{OUT}/{p.strip('/')}.html", "w").write(h)
    for u in set(m.group(0) for m in ASSET.finditer(h.replace("&amp;", "&"))):
        if "website-files" not in u: continue
        name = clean(os.path.basename(urllib.parse.urlsplit(u).path))
        if name in have or name in files.values(): continue
        try:
            open(f"{OUT}/files/{name}", "wb").write(get(u)); files[u] = name
        except Exception as e: fails.append([u, str(e)])
json.dump({"pages": pages, "files": files, "fails": fails}, open(f"{OUT}/map.json", "w"), indent=1)
print(len(pages), "pages", len(files), "new files", len(fails), "fails")
