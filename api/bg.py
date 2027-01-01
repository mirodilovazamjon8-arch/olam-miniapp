"""ONE — fonni olib tashlash (serverless, ochiq manbali U2Net ONNX modeli).

Model (u2netp.onnx) funksiya bilan birga keladi va birinchi importdayoq BIR MARTA
yuklanadi; keyingi so'rovlar issiq konteynerda shu sessiyadan foydalanadi.
Pullik API ishlatilmaydi.
"""
import base64
import io
import json
import os
from http.server import BaseHTTPRequestHandler

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(HERE, "models", "u2netp.onnx")
MAX_INPUT = 4 * 1024 * 1024          # 4 MB (base64 bilan)
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

SESSION = None
INPUT_NAME = None


def _load_once():
    """Modelni bir marta yuklaymiz (startup)."""
    global SESSION, INPUT_NAME
    if SESSION is None:
        import onnxruntime as ort
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 2
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        SESSION = ort.InferenceSession(MODEL_PATH, sess_options=opts, providers=["CPUExecutionProvider"])
        INPUT_NAME = SESSION.get_inputs()[0].name
    return SESSION, INPUT_NAME


def _mask(rgb):
    sess, iname = _load_once()
    w, h = rgb.size
    small = rgb.resize((320, 320), Image.LANCZOS)
    arr = np.asarray(small, dtype=np.float32)[:, :, :3] / 255.0
    arr = (arr - MEAN) / STD
    arr = np.transpose(arr, (2, 0, 1))[None, ...].astype(np.float32)
    out = sess.run(None, {iname: arr})[0][0, 0]
    lo, hi = float(out.min()), float(out.max())
    if hi - lo < 1e-6:
        return Image.new("L", (w, h), 255)
    out = (out - lo) / (hi - lo)
    return Image.fromarray((out * 255).astype(np.uint8), "L").resize((w, h), Image.BILINEAR)


def _trim(rgba, pad_ratio=0.02):
    bbox = rgba.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        return rgba
    x0, y0, x1, y1 = bbox
    pad = int(round(max(x1 - x0, y1 - y0) * pad_ratio))
    return rgba.crop((max(0, x0 - pad), max(0, y0 - pad), min(rgba.width, x1 + pad), min(rgba.height, y1 + pad)))


def _fit(rgba, mode):
    if mode == "emoji":
        side = 100
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        k = min(side / rgba.width, side / rgba.height)
        s = rgba.resize((max(1, round(rgba.width * k)), max(1, round(rgba.height * k))), Image.LANCZOS)
        canvas.paste(s, ((side - s.width) // 2, (side - s.height) // 2), s)
        return canvas
    side = 512
    k = side / max(rgba.size)
    return rgba.resize((max(1, round(rgba.width * k)), max(1, round(rgba.height * k))), Image.LANCZOS)


def _encode(rgba, max_kb=500):
    buf = io.BytesIO()
    rgba.save(buf, "PNG", optimize=True)
    data = buf.getvalue()
    mime = "image/png"
    if len(data) > max_kb * 1024:
        for q in (95, 90, 82, 72):
            buf = io.BytesIO()
            rgba.save(buf, "WEBP", quality=q, method=4)
            data = buf.getvalue()
            mime = "image/webp"
            if len(data) <= max_kb * 1024:
                break
    return "data:%s;base64,%s" % (mime, base64.b64encode(data).decode()), len(data), mime


def process(payload):
    image = str(payload.get("image") or "")
    mode = "emoji" if payload.get("mode") == "emoji" else "sticker"
    if not image.startswith("data:"):
        raise ValueError("Rasm yuborilmadi")
    if len(image) > MAX_INPUT:
        raise ValueError("Rasm juda katta — 3 MB dan kichik rasm tanlang")
    try:
        raw = base64.b64decode(image.split(",", 1)[1], validate=False)
    except Exception:
        raise ValueError("Rasm o'qilmadi (noto'g'ri format)")
    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
    except Exception:
        raise ValueError("Fayl rasm emas yoki buzilgan")
    if max(img.size) > 2048:
        img.thumbnail((2048, 2048), Image.LANCZOS)
    rgb = img.convert("RGBA")
    rgb.putalpha(_mask(rgb))
    out = _fit(_trim(rgb), mode)
    url, size, mime = _encode(out)
    return {"dataUrl": url, "w": out.width, "h": out.height, "bytes": size, "mime": mime}


# modelni modul yuklanishida (startup) tayyorlaymiz
try:
    _load_once()
except Exception as e:  # pragma: no cover
    print("model yuklanmadi:", e)


class handler(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "content-type")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.end_headers()

    def do_POST(self):
        try:
            length = int(self.headers.get("content-length") or 0)
            if length <= 0:
                return self._send(400, {"ok": False, "error": "Bo'sh so'rov"})
            if length > MAX_INPUT + 4096:
                return self._send(413, {"ok": False, "error": "Rasm juda katta — 3 MB dan kichik rasm tanlang"})
            payload = json.loads(self.rfile.read(length) or b"{}")
            return self._send(200, {"ok": True, **process(payload)})
        except ValueError as e:
            return self._send(400, {"ok": False, "error": str(e)})
        except Exception as e:  # pragma: no cover
            print("bg xatosi:", e)
            return self._send(500, {"ok": False, "error": "Serverda xatolik — qaytadan urinib ko'ring"})
