"""Open Global Routing 04 on a free local port in the system browser."""
import sys
import webbrowser
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from serve_site import PreviewHandler


def main():
    directory = Path(__file__).resolve().parent / "site"
    if not (directory / "index.html").is_file():
        sys.exit("Missing site/index.html beside this launcher.")
    handler = partial(PreviewHandler, directory=str(directory))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Silicon Studio - Global Routing 04\n{url}\nKeep this window open. Press Ctrl+C to stop.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
