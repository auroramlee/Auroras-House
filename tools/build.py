"""Turn webflow-mirror/ (raw copy of the published Webflow site) into the static site in public/.
Rewrites every Webflow CDN link to a local file, removes Webflow-only bits (badge, domain lock, SRI hashes)."""
import json, os, re, shutil, urllib.parse

SRC, OUT = "webflow-mirror", "public"
m = json.load(open(f"{SRC}/map.json"))
KEEP_REMOTE = ("use.typekit.net", "p.typekit.net", "fonts.googleapis.com", "fonts.gstatic.com")

def clean(name):
    for _ in range(3):
        name = urllib.parse.unquote(name)
    return re.sub(r"[^A-Za-z0-9._-]+", "-", name)

new, taken = {}, {}
for url, rel in m["files"].items():
    host = urllib.parse.urlsplit(url).netloc
    if host in KEEP_REMOTE:
        continue
    base = clean(os.path.basename(rel))
    ext = base.rsplit(".", 1)[-1].lower()
    if ext == "css": d = "css"
    elif ext == "js": d = "js" if "website-files" in host else "js/vendor"
    elif ext in ("otf", "ttf", "woff", "woff2"): d = "fonts"
    else: d = "assets"
    path = f"/{d}/{base}"
    if path in taken and taken[path] != rel:
        raise SystemExit(f"name clash {path}: {taken[path]} vs {rel}")
    taken[path] = rel
    new[url] = path
    new[url.replace("&", "&amp;")] = path

if os.path.exists(OUT): shutil.rmtree(OUT)
for path, rel in taken.items():
    dst = OUT + path
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(os.path.join(SRC, rel), dst)

URL = re.compile(r"""https?://[^"'\s()<>\\]+?\.(?:png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|woff2?|ttf|otf|ico|json|lottie|css|js)(?:\?[^"'\s()<>]*)?""", re.I)
missing = set()
def rewrite(text):
    def sub(mo):
        u = mo.group(0)
        if u in new: return new[u]
        if urllib.parse.urlsplit(u.replace("&amp;", "&")).netloc not in KEEP_REMOTE: missing.add(u)
        return u
    return URL.sub(sub, text)

# Extra pages copied separately (tools/mirror_pages.py), e.g. the unpublished Nokia draft.
EXTRA = "webflow-extra"
DRAFTS = {"nokia-copy-q8m3x7k2": "nokia"}
if os.path.exists(f"{EXTRA}/map.json"):
    xm = json.load(open(f"{EXTRA}/map.json"))
    for url, stored in xm["files"].items():
        base = clean(os.path.basename(urllib.parse.unquote(urllib.parse.urlsplit(url).path)))
        ext = base.rsplit(".", 1)[-1].lower()
        d = {"css": "css", "js": "js"}.get(ext, "fonts" if ext in ("otf", "ttf", "woff", "woff2") else "assets")
        path = f"/{d}/{base}"
        if path not in taken:
            taken[path] = None
            os.makedirs(os.path.dirname(OUT + path), exist_ok=True)
            shutil.copyfile(f"{EXTRA}/files/{stored}", OUT + path)
        new[url] = path; new[url.replace("&", "&amp;")] = path

for path in taken:
    if path.endswith((".css", ".js")):
        p = OUT + path
        t = rewrite(open(p, encoding="utf-8").read())
        t = t.replace("g('https://cdn.prod.website-files.com/'+F)", "g('/assets/'+F)")
        t = t.replace("F='6ae78455322a48c7c2aa43bf/", "F='")
        open(p, "w", encoding="utf-8").write(t)

jobs = [(f"{SRC}/pages/" + ("index" if p == "/" else p.strip("/")) + ".html", f"{OUT}/" + ("index" if p == "/" else p.strip("/")) + ".html") for p in m["pages"]]
# Drafts go to drafts/, which Vercel doesn't serve. To launch one, move it into public/.
jobs += [(f"{EXTRA}/{src}.html", f"drafts/{dst}.html") for src, dst in DRAFTS.items() if os.path.exists(f"{EXTRA}/{src}.html")]
os.makedirs("drafts", exist_ok=True)
for src, dst in jobs:
    h = open(src, encoding="utf-8").read()
    h = rewrite(h)
    h = h.replace("<!-- This site was created in Webflow. https://webflow.com -->", "")
    h = re.sub(r"<!-- Last Published:[^>]*-->", "", h)
    h = re.sub(r' data-wf-(?:domain|status)="[^"]*"', "", h)
    h = re.sub(r' integrity="[^"]*"', "", h)
    h = h.replace('<meta content="Webflow" name="generator"/>', "")
    h = h.replace('<link href="https://cdn.prod.website-files.com" rel="preconnect" crossorigin="anonymous"/>', "")
    h = h.replace("/nokia-copy-q8m3x7k2", "/nokia")
    open(dst, "w", encoding="utf-8").write(h)

print(len(taken), "files,", len(m["pages"]), "pages")
print("not rewritten:", sorted(missing)[:20], len(missing))
