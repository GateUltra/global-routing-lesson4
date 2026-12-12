param(
    [Parameter(Mandatory=$true)][string] $Site,
    [int] $Port = 0,
    [switch] $NoBrowser
)
$ErrorActionPreference = 'Stop'
$sitePath = (Resolve-Path -LiteralPath $Site).Path
if (-not (Test-Path -LiteralPath (Join-Path $sitePath 'index.html'))) {
    throw "Missing site/index.html in $sitePath"
}

# Windows PowerShell 5.1 includes the .NET runtime used below.
Add-Type -TypeDefinition @'
using System;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

public static class RoutingAtelierPreview {
    static string TypeFor(string path) {
        switch (Path.GetExtension(path).ToLowerInvariant()) {
            case ".html": return "text/html; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".js": return "text/javascript; charset=utf-8";
            case ".json": return "application/json";
            case ".vtt": return "text/vtt; charset=utf-8";
            case ".webp": return "image/webp";
            case ".svg": return "image/svg+xml";
            case ".ttf": return "font/ttf";
            case ".txt": return "text/plain; charset=utf-8";
            case ".md": return "text/markdown; charset=utf-8";
            case ".png": return "image/png";
            case ".mp3": return "audio/mpeg";
            case ".mp4": return "video/mp4";
            default: return "application/octet-stream";
        }
    }

    static void Headers(Stream stream, string status, long size, string type, string extra) {
        string text = "HTTP/1.1 " + status + "\r\nConnection: close\r\nAccept-Ranges: bytes\r\n" +
            "Content-Length: " + size.ToString(CultureInfo.InvariantCulture) + "\r\nContent-Type: " + type +
            "\r\n" + extra + "\r\n";
        byte[] bytes = Encoding.ASCII.GetBytes(text);
        stream.Write(bytes, 0, bytes.Length);
    }

    static bool Range(string header, long length, out long start, out long end) {
        start = 0; end = length - 1;
        Match m = Regex.Match(header, @"^bytes=(\d*)-(\d*)$", RegexOptions.IgnoreCase);
        if (!m.Success || length == 0) return false;
        long n;
        if (m.Groups[1].Length == 0) {
            if (!long.TryParse(m.Groups[2].Value, out n) || n <= 0) return false;
            start = Math.Max(0, length - n);
        } else {
            if (!long.TryParse(m.Groups[1].Value, out start) || start >= length) return false;
            if (m.Groups[2].Length > 0) {
                if (!long.TryParse(m.Groups[2].Value, out n) || n < start) return false;
                end = Math.Min(n, length - 1);
            }
        }
        return true;
    }

    static void Serve(TcpClient client, string root) {
        using (client) {
            client.ReceiveTimeout = 5000; client.SendTimeout = 15000;
            NetworkStream stream = client.GetStream();
            var reader = new StreamReader(stream, Encoding.ASCII, false, 1024, true);
            string first = reader.ReadLine();
            if (first == null) return;
            string[] request = first.Split(' ');
            if (request.Length < 2 || (request[0] != "GET" && request[0] != "HEAD")) {
                Headers(stream, "405 Method Not Allowed", 0, "text/plain", "Allow: GET, HEAD\r\n"); return;
            }
            string raw = Uri.UnescapeDataString(request[1].Split('?')[0]);
            if (!raw.StartsWith("/") || raw.Contains("\\") || raw.Contains(":")) {
                Headers(stream, "400 Bad Request", 0, "text/plain", ""); return;
            }
            string path = Path.GetFullPath(Path.Combine(root, raw == "/" ? "index.html" : raw.TrimStart('/')));
            if (!path.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !File.Exists(path)) {
                Headers(stream, "404 Not Found", 0, "text/plain", ""); return;
            }
            string header, range = null;
            while (!string.IsNullOrEmpty(header = reader.ReadLine())) {
                if (header.StartsWith("Range:", StringComparison.OrdinalIgnoreCase)) range = header.Substring(6).Trim();
            }
            using (FileStream file = File.OpenRead(path)) {
                long start = 0, end = file.Length - 1;
                if (range != null && !Range(range, file.Length, out start, out end)) {
                    Headers(stream, "416 Range Not Satisfiable", 0, "text/plain", "Content-Range: bytes */" + file.Length + "\r\n"); return;
                }
                long count = end - start + 1;
                string extra = range == null ? "" : "Content-Range: bytes " + start + "-" + end + "/" + file.Length + "\r\n";
                Headers(stream, range == null ? "200 OK" : "206 Partial Content", count, TypeFor(path), extra);
                if (request[0] == "HEAD") return;
                file.Position = start;
                byte[] buffer = new byte[65536];
                while (count > 0) {
                    int received = file.Read(buffer, 0, (int)Math.Min(count, buffer.Length));
                    if (received == 0) break;
                    stream.Write(buffer, 0, received);
                    count -= received;
                }
            }
        }
    }

    public static void Run(string directory, int port, bool openBrowser) {
        string root = Path.GetFullPath(directory).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        var listener = new TcpListener(IPAddress.Loopback, port);
        listener.Start();
        try {
            string url = "http://127.0.0.1:" + ((IPEndPoint)listener.LocalEndpoint).Port + "/";
            Console.WriteLine(url);
            Console.WriteLine("Silicon Studio - Global Routing 04. Keep this window open. Press Ctrl+C to stop.");
            Console.Out.Flush();
            if (openBrowser) System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(url) { UseShellExecute = true });
            while (true) {
                TcpClient next = listener.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(x => {
                    try { Serve(next, root); }
                    catch (IOException) { next.Close(); }
                    catch (SocketException) { next.Close(); }
                    catch (ArgumentException) { next.Close(); }
                    catch (NotSupportedException) { next.Close(); }
                    catch (UnauthorizedAccessException) { next.Close(); }
                });
            }
        } finally { listener.Stop(); }
    }
}
'@
[RoutingAtelierPreview]::Run($sitePath, $Port, -not $NoBrowser)
