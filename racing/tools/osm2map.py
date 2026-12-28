#!/usr/bin/env python3
"""OpenStreetMap → poyga xaritasi (JSON).

Shahar ko'chalari va binolarini yuklab, o'yin uchun yengil formatga o'giradi.

    python3 osm2map.py --name andijan \
        --bbox 40.765,72.320,40.800,72.375 --out ../maps/andijan.json

Ma'lumot: © OpenStreetMap contributors, ODbL 1.0 (CREDITS.md ga yoziladi).
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
import urllib.parse
import urllib.request

UA = "StreetRacingUZ/1.0 (OSM import; contact: bot)"
ENDPOINTS = [
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]

# yo'l kengligi (m) — OSM klassiga qarab
ROAD_W = {
    "motorway": 15, "trunk": 14, "primary": 13, "secondary": 11, "tertiary": 9,
    "unclassified": 8, "residential": 7.5, "living_street": 6.5, "service": 5,
    "pedestrian": 5, "footway": 3, "path": 2.5, "cycleway": 2.5, "track": 3,
    "steps": 2,
}
MAJOR = {"motorway", "trunk", "primary", "secondary", "tertiary"}


def overpass(query: str) -> dict:
    data = urllib.parse.urlencode({"data": query}).encode()
    last = None
    for url in ENDPOINTS:
        try:
            req = urllib.request.Request(url, data=data, headers={
                "User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:            # keyingi serverga o'tamiz
            last = e
            print(f"  ! {url.split('/')[2]}: {type(e).__name__}", file=sys.stderr)
    raise RuntimeError(f"Overpass ishlamadi: {last}")


def simplify(points: list[tuple[float, float]], eps: float) -> list[tuple[float, float]]:
    """Douglas-Peucker (metrda)."""
    if len(points) < 3:
        return points

    def d(p, a, b):
        ax, ay = a
        bx, by = b
        px, py = p
        dx, dy = bx - ax, by - ay
        if dx == dy == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

    dmax, idx = 0.0, 0
    for i in range(1, len(points) - 1):
        dist = d(points[i], points[0], points[-1])
        if dist > dmax:
            dmax, idx = dist, i
    if dmax > eps:
        return simplify(points[:idx + 1], eps)[:-1] + simplify(points[idx:], eps)
    return [points[0], points[-1]]


def polygon_area(pts: list[tuple[float, float]]) -> float:
    s = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def project(lat: float, lon: float, lat0: float, lon0: float) -> tuple[float, float]:
    """lat/lon → metr (markazga nisbatan, X — sharq, Z — janub)."""
    k = math.cos(math.radians(lat0))
    x = (lon - lon0) * 111320.0 * k
    z = -(lat - lat0) * 110540.0
    return x, z


def build(args) -> dict:
    lat0 = (args.bbox[0] + args.bbox[2]) / 2
    lon0 = (args.bbox[1] + args.bbox[3]) / 2
    bb = ",".join(str(v) for v in args.bbox)

    q = f"""[out:json][timeout:180];
(
  way["highway"]["highway"!~"steps|platform|construction|proposed"]( {bb} );
  way["building"]( {bb} );
  way["natural"="water"]( {bb} );
  way["waterway"~"river|canal|stream"]( {bb} );
  way["leisure"="park"]( {bb} );
  way["landuse"~"grass|forest|recreation_ground"]( {bb} );
);
out geom;"""
    print("Overpass so'rovi…", file=sys.stderr)
    raw = overpass(q)
    els = raw.get("elements") or []
    print(f"  elementlar: {len(els)}", file=sys.stderr)

    roads, buildings, water, parks = [], [], [], []

    for el in els:
        tags = el.get("tags") or {}
        geom = el.get("geometry") or []
        if len(geom) < 2:
            continue
        pts = [project(g["lat"], g["lon"], lat0, lon0) for g in geom]

        if "highway" in tags:
            cls = tags["highway"]
            width = ROAD_W.get(cls, 6)
            name = tags.get("name", "")
            major = cls in MAJOR
            pts = simplify(pts, 1.2 if major else 2.0)
            if len(pts) < 2:
                continue
            roads.append({
                "p": [[round(x, 1), round(z, 1)] for x, z in pts],
                "w": width, "c": cls, "n": name,
            })
            continue

        if "building" in tags:
            pts = simplify(pts, 1.0)
            if len(pts) < 4:
                continue
            if polygon_area(pts) < args.min_building:
                continue
            lv = tags.get("building:levels")
            try:
                h = float(str(tags.get("height", "")).replace("m", "").strip() or 0)
            except ValueError:
                h = 0
            if not h:
                try:
                    h = float(lv) * 3.0 if lv else 0
                except ValueError:
                    h = 0
            if not h:
                h = 8.0 if tags.get("building") in ("house", "hut") else 12.0
            h = max(3.0, min(h, 90.0))
            buildings.append({
                "p": [[round(x, 1), round(z, 1)] for x, z in pts],
                "h": round(h, 1),
            })
            continue

        if "natural" in tags or "waterway" in tags:
            pts = simplify(pts, 2.0)
            if len(pts) >= 3 and polygon_area(pts) > 200:
                water.append({"p": [[round(x, 1), round(z, 1)] for x, z in pts]})
            continue

        if "leisure" in tags or "landuse" in tags:
            pts = simplify(pts, 2.5)
            if len(pts) >= 3 and polygon_area(pts) > 300:
                parks.append({"p": [[round(x, 1), round(z, 1)] for x, z in pts]})

    # spawn: markazga yaqin, uzun va yirik yo'l (yo'nalishi bilan)
    spawn, spawn_dir = [0.0, 0.0], [0.0, -1.0]
    best = None
    for r in roads:
        if r["c"] not in ("primary", "secondary", "tertiary"):
            continue
        p = r["p"]
        if len(p) < 2:
            continue
        # yo'lning markazga eng yaqin nuqtasi
        bidx, bd = 0, 1e18
        for i, (x, z) in enumerate(p):
            d = math.hypot(x, z)
            if d < bd:
                bidx, bd = i, d
        length = sum(math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])
                     for i in range(len(p) - 1))
        # baho: markazga yaqinlik birinchi o'rinda (200 m RadiusPriority)
        if bd > 450:
            continue
        score = -bd + min(length, 400) * 0.6
        if best is None or score > best:
            i2 = min(bidx + 1, len(p) - 1)
            i1 = max(i2 - 1, 0)
            dx = p[i2][0] - p[i1][0]
            dz = p[i2][1] - p[i1][1]
            n = math.hypot(dx, dz) or 1
            best = score
            spawn = [round(p[bidx][0], 1), round(p[bidx][1], 1)]
            spawn_dir = [round(dx / n, 3), round(dz / n, 3)]

    out = {
        "name": args.name,
        "center": [round(lat0, 6), round(lon0, 6)],
        "bbox": args.bbox,
        "spawn": spawn,
        "spawnDir": spawn_dir,
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "roads": roads,
        "buildings": buildings,
        "water": water,
        "parks": parks,
    }
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", default="andijan")
    ap.add_argument("--bbox", required=True,
                    help="lat_min,lon_min,lat_max,lon_max")
    ap.add_argument("--out", required=True)
    ap.add_argument("--min-building", type=float, default=45.0,
                    help="eng kichik bino maydoni (m²)")
    a = ap.parse_args()
    a.bbox = [float(v) for v in a.bbox.split(",")]

    t0 = time.time()
    data = build(a)
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(js)
    print(f"\n✅ {a.out}: {len(js) / 1048576:.2f} MB · "
          f"yo'l {len(data['roads'])}, bino {len(data['buildings'])}, "
          f"suv {len(data['water'])}, park {len(data['parks'])} · "
          f"{time.time() - t0:.0f}s", file=sys.stderr)


if __name__ == "__main__":
    main()
