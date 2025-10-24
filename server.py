import http.server
import socketserver
import os  # Import the os module to check for file existence

PORT = 8000

class SpaHttpRequestHandler(http.server.SimpleHTTPRequestHandler):
    """
    Custom request handler that serves /index.html for any
    path that doesn't correspond to an existing file.
    """
    def do_GET(self):
        # Get the filesystem path for the requested URL
        # self.translate_path() maps the URL path to a local filesystem path
        fs_path = self.translate_path(self.path)

        # If the requested path does not exist on the filesystem...
        if not os.path.exists(fs_path):
            # ...then rewrite the path to serve /index.html instead.
            self.path = '/index.html'
        
        # Let the base SimpleHTTPRequestHandler serve the file
        # (either the original file or the rewritten /index.html)
        return super().do_GET()

# Use your new custom handler instead of the default one
Handler = SpaHttpRequestHandler

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print("serving at port", PORT)
    print(f"Access it at: http://localhost:{PORT}")
    httpd.serve_forever()

