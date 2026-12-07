"""Mirror the published Webflow site (pages + every file they use) into webflow-mirror/.
Run by .github/workflows/mirror.yml (on push of this file), which has open internet access."""
import json, os, re, sys, urllib.parse, urllib.request, concurrent.futures as cf

BASE = "https://aurorashouse-a05d099b5f36d569ed83fa405a.webflow.io"
OUT = "webflow-mirror"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh) aurorashouse-mirror"}
ASSET = re.compile(r"""https?://[^"'\s()<>\\]+?\.(?:png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|woff2?|ttf|otf|ico|json|lottie|css|js)(?:\?[^"'\s()<>]*)?""", re.I)

def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.status, r.read()

def local(url):
    u = urllib.parse.urlsplit(url)
    path = urllib.parse.unquote(u.path)
    if u.query and "website-files" not in u.netloc:
        path += "_" + re.sub(r"[^A-Za-z0-9=]", "_", u.query)
    return os.path.join(OUT, "files", u.netloc + path)

def save(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)

pages = ["/"]
st, home = get(BASE + "/")
pages += sorted(set(re.findall(r'href="(/[a-z0-9\-]+)"', home.decode())))
pages += ["/404"]
html = {}
for p in dict.fromkeys(pages):
    try:
        st, body = get(BASE + p)
    except urllib.error.HTTPError as e:
        if p == "/404":
            body = e.read()
        else:
            print("page fail", p, e); continue
    html[p] = body.decode("utf-8")
    save(os.path.join(OUT, "pages", ("index" if p == "/" else p.strip("/")) + ".html"), body)

urls = set()
for h in html.values():
    urls.update(m.group(0) for m in ASSET.finditer(h.replace("&amp;", "&")))
# CSS files can reference more files (fonts, images)
for u in [u for u in list(urls) if u.split("?")[0].endswith(".css")]:
    try:
        st, b = get(u); urls.update(m.group(0) for m in ASSET.finditer(b.decode("utf-8", "replace")))
    except Exception as e:
        print("css fail", u, e)

mapping, fails = {}, []
def dl(u):
    try:
        st, b = get(u); p = local(u); save(p, b); return u, p, None
    except Exception as e:
        return u, None, str(e)
with cf.ThreadPoolExecutor(16) as ex:
    for u, p, err in ex.map(dl, sorted(urls)):
        if err: fails.append([u, err])
        else: mapping[u] = os.path.relpath(p, OUT)
save(os.path.join(OUT, "map.json"), json.dumps({"pages": list(html), "files": mapping, "fails": fails}, indent=1).encode())
print(len(html), "pages,", len(mapping), "files,", len(fails), "failed")
