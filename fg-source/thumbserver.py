# Local helper: serves the site folder (the folder above this script) on 127.0.0.1 and saves the
# pictures that make-thumbs.html posts to /save/<id>.webp into ../thumbs/.
#   python thumbserver.py [port]      (default port 8766), then open
#   http://127.0.0.1:8766/fg-source/make-thumbs.html
import http.server, os, re, base64, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'thumbs')
os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def do_POST(self):
        m = re.fullmatch(r'/save/([a-z0-9_-]{1,40}\.webp)', self.path)
        n = int(self.headers.get('Content-Length', 0))
        if not m or n > 2_000_000:
            self.send_response(400); self.end_headers(); return
        body = self.rfile.read(n).decode()
        if not body.startswith('data:image/webp;base64,'):
            self.send_response(400); self.end_headers(); return
        open(os.path.join(OUT, m.group(1)), 'wb').write(base64.b64decode(body.split(',', 1)[1]))
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8766), H).serve_forever()
