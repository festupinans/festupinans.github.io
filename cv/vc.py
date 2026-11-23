"""Cliente mínimo del servidor MCP de VectorCraft (vectorcraft-cli mcp --headless).

VectorCraft se instala como flatpak; el sandbox solo ve la carpeta cv/ gracias a --filesystem.
"""
import base64
import json
import subprocess

CV_DIR = "~/dev/festupinans.github.io/cv"


class VectorCraft:
    def __init__(self):
        self.p = subprocess.Popen(
            [
                "flatpak", "run", f"--filesystem={CV_DIR}",
                "--command=vectorcraft-cli", "ai.storyteller.vectorcraft",
                "mcp", "--headless",
            ],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            text=True, encoding="utf-8",
        )
        self._id = 0
        self._rpc("initialize", {
            "protocolVersion": "2025-06-18", "capabilities": {},
            "clientInfo": {"name": "cv-builder", "version": "1"},
        })
        self._send({"jsonrpc": "2.0", "method": "notifications/initialized"})

    def _send(self, msg):
        self.p.stdin.write(json.dumps(msg, ensure_ascii=False) + "\n")
        self.p.stdin.flush()

    def _rpc(self, method, params):
        self._id += 1
        self._send({"jsonrpc": "2.0", "id": self._id, "method": method, "params": params})
        while True:
            line = self.p.stdout.readline()
            if not line:
                raise RuntimeError("VectorCraft cerró la conexión")
            msg = json.loads(line)
            if msg.get("id") == self._id:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg["result"]

    def tool(self, name, args):
        res = self._rpc("tools/call", {"name": name, "arguments": args})
        if res.get("isError"):
            raise RuntimeError(f"{name} {json.dumps(args, ensure_ascii=False)[:300]}: {res['content']}")
        return res

    def cmd(self, command, params=None):
        res = self.tool("run_command", {"command": command, "params": params or {}})
        if "structuredContent" in res:
            return res["structuredContent"]
        for c in res.get("content", []):
            if c.get("type") == "text":
                try:
                    return json.loads(c["text"])
                except json.JSONDecodeError:
                    return c["text"]
        return res

    def preview_png(self, path, max_side=1600):
        res = self.tool("render_preview", {"max_side": max_side})
        for c in res["content"]:
            if c.get("type") == "image":
                with open(path, "wb") as f:
                    f.write(base64.b64decode(c["data"]))
                return path
        raise RuntimeError("render_preview no devolvió imagen")

    def close(self):
        self.p.stdin.close()
        self.p.wait(timeout=30)
