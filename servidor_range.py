"""Servidor estático com suporte a Range (para o vídeo poder ser arrastado pela rolagem).
Uso: python servidor_range.py PORTA PASTA"""
import os, re, sys, http.server, socketserver

class H(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        if not rng or os.path.isdir(path) or not os.path.exists(path):
            return super().send_head()
        m = re.match(r'bytes=(\d*)-(\d*)', rng)
        if not m:
            return super().send_head()
        size = os.path.getsize(path)
        ini = int(m.group(1)) if m.group(1) else max(0, size - int(m.group(2)))
        fim = int(m.group(2)) if m.group(1) and m.group(2) else size - 1
        fim = min(fim, size - 1)
        if ini > fim:
            self.send_error(416)
            return None
        f = open(path, 'rb')
        f.seek(ini)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {ini}-{fim}/{size}')
        self.send_header('Content-Length', str(fim - ini + 1))
        self.end_headers()
        self._restante = fim - ini + 1
        return f

    def copyfile(self, src, dst):
        n = getattr(self, '_restante', None)
        if n is None:
            return super().copyfile(src, dst)
        while n > 0:
            b = src.read(min(65536, n))
            if not b:
                break
            try:
                dst.write(b)
            except (BrokenPipeError, ConnectionResetError):
                break
            n -= len(b)
        self._restante = None

    def end_headers(self):
        if not self.headers.get('Range'):
            self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def log_message(self, *a):
        pass

if __name__ == '__main__':
    porta, pasta = int(sys.argv[1]), sys.argv[2]
    os.chdir(pasta)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(('0.0.0.0', porta), H) as s:
        s.serve_forever()
