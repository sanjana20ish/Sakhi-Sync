"""Optional authoring utility; opening the shipped site does not require Python."""
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def csp_hash(source):
    digest = hashlib.sha256(source.encode('utf-8')).digest()
    return "'sha256-" + base64.b64encode(digest).decode('ascii') + "'"

def build():
    data = json.loads((ROOT / 'data/samples.json').read_text(encoding='utf-8'))
    # JSON is embedded once at build time: browsers need no file:// fetch or local server.
    payload = json.dumps(data, ensure_ascii=False, indent=2).replace('<', r'\u003c')
    entry = ROOT / 'index.html'
    source = entry.read_text(encoding='utf-8')
    block = '<script type="application/json" id="sample-data">' + payload + '</script>'
    source, count = re.subn(r'<script type="application/json" id="sample-data">.*?</script>', lambda _: block, source, count=1, flags=re.S)
    if count != 1:
        raise ValueError('Missing JSON data block')
    entry.write_text(source, encoding='utf-8')
    css = (ROOT / 'style.css').read_text(encoding='utf-8')
    for font in ('manrope', 'newsreader'):
        font_bytes = (ROOT / 'assets' / (font + '.woff2')).read_bytes()
        url = 'url(data:font/woff2;base64,' + base64.b64encode(font_bytes).decode('ascii') + ')'
        css = css.replace("url('assets/" + font + ".woff2')", url)
    js = (ROOT / 'app.js').read_text(encoding='utf-8')
    single = source.replace("script-src 'self'; style-src 'self';", 'script-src ' + csp_hash(js) + '; style-src ' + csp_hash(css) + ';')
    single = single.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
    single = single.replace('<script defer src="app.js"></script>', '')
    licenses = '\n\n'.join(p.read_text(encoding='utf-8') for p in sorted((ROOT/'licenses').glob('*.txt')))
    single = single.replace('</body>', '<!-- Bundled font notices:\n' + licenses.replace('--','—') + '\n-->\n<script>' + js + '</script>\n</body>')
    (ROOT / 'Sakhi-Sync_Basic-Demo.html').write_text(single, encoding='utf-8')

if __name__ == '__main__':
    build()
