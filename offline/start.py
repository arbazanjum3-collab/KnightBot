import webbrowser,os
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
page=Path(__file__).with_name('KnightBot-Fixed.html').read_bytes()
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path!='/':return self.send_error(404)
  self.send_response(200)
  self.send_header('Content-Type','text/html; charset=utf-8')
  self.send_header('Content-Length',str(len(page)))
  self.end_headers()
  self.wfile.write(page)
try: server=ThreadingHTTPServer(('127.0.0.1',4173),Handler)
except OSError: server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
url='http://localhost:%d/'%server.server_port
print('KnightBot is running at',url,'Close this window to stop.',flush=True)
if not os.getenv('KB_TEST'):webbrowser.open(url)
server.serve_forever()
