"""Generate small local, transparent tab icons without runtime dependencies."""
import binascii
import math
from pathlib import Path
import struct
import zlib

ROOT = Path(__file__).resolve().parent.parent / 'src/assets/tabbar'

def segment(x, y, a, b, width):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) <= width / 2

def rounded(x, y, inset, radius):
    dx = max(inset + radius - x, 0, x - (81 - inset - radius))
    dy = max(inset + radius - y, 0, y - (81 - inset - radius))
    return dx * dx + dy * dy <= radius * radius

def symbol(kind, x, y):
    if kind == 'verdict':
        return (abs(math.hypot(x-40.5,y-40.5)-21) < 2 or
                abs(math.hypot(x-40.5,y-40.5)-16) < 1 or
                segment(x,y,(40.5,20),(40.5,61),2.5) or
                segment(x,y,(45,33),(51,39),3) or
                segment(x,y,(51,39),(58,30),3))
    bowl = 35 <= y <= 60 and ((x-40.5)/20)**2 + ((y-35)/25)**2 <= 1
    steam = any(segment(x,y,(cx+math.sin((y-20)/4)*1.2,23),(cx+math.sin((y-19)/4)*1.2,30),2.5)
                for cx in (29,41,53)) if 22 <= y <= 31 else False
    return bowl or steam

def color(kind, active, x, y):
    ink = (24,31,30)
    orange = (245,162,87) if active else (247,246,241)
    if not rounded(x,y,2,18): return (0,0,0,0)
    if not rounded(x,y,5,15): return (*ink,255)
    if not rounded(x,y,9,12): return (*orange,255)
    if symbol(kind,x,y): return (*orange,255)
    return (*(ink if active else (61,65,62)),255)

def chunk(kind, data):
    return struct.pack('!I', len(data)) + kind + data + struct.pack('!I', binascii.crc32(kind+data)&0xffffffff)

def generate(kind, active):
    raw = bytearray()
    for y in range(81):
        raw.append(0)
        for x in range(81):
            samples = [color(kind, active, x+(sx+.5)/3, y+(sy+.5)/3)
                       for sy in range(3) for sx in range(3)]
            alpha = sum(c[3] for c in samples)
            rgb = [round(sum(c[k]*c[3] for c in samples)/alpha) if alpha else 0 for k in range(3)]
            raw.extend((*rgb,round(alpha/9)))
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR',struct.pack('!IIBBBBB',81,81,8,6,0,0,0))
    data += chunk(b'IDAT',zlib.compress(raw,9)) + chunk(b'IEND',b'')
    (ROOT / f'{kind}{"-active" if active else ""}.png').write_bytes(data)

if __name__ == '__main__':
    ROOT.mkdir(parents=True, exist_ok=True)
    for name in ('verdict','eat'):
        for selected in (False,True): generate(name,selected)
