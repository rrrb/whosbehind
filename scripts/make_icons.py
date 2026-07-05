#!/usr/bin/env python3
"""Generate the WebOS app icons using only the stdlib.

We render three PNGs — icon (80x80), largeIcon (130x130), splash (1920x1080) —
by producing raw pixel data and wrapping it in a valid PNG container.
No Pillow/Cairo dependencies.
"""
import os, struct, zlib, math

OUT = os.path.join(os.path.dirname(__file__), '..', 'webos-meta')


def write_png(path, w, h, pixels_rgba):
    def chunk(tag, data):
        crc = zlib.crc32(tag + data)
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', crc)

    raw = bytearray()
    stride = w * 4
    for y in range(h):
        raw.append(0)
        raw.extend(pixels_rgba[y * stride:(y + 1) * stride])
    idat = zlib.compress(bytes(raw), 9)
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_icon(size, out_path):
    """A rounded gradient tile with a stylized 'S' arrow."""
    w = h = size
    pixels = bytearray(w * h * 4)
    r_bg = int(size * 0.18)
    for y in range(h):
        for x in range(w):
            # Rounded corners
            dx = max(r_bg - x, x - (w - 1 - r_bg), 0)
            dy = max(r_bg - y, y - (h - 1 - r_bg), 0)
            if dx * dx + dy * dy > r_bg * r_bg:
                idx = (y * w + x) * 4
                pixels[idx:idx+4] = b'\x00\x00\x00\x00'
                continue
            t = (x + y) / (w + h)
            c = lerp((26, 43, 62), (26, 159, 255), t)
            idx = (y * w + x) * 4
            pixels[idx] = c[0]; pixels[idx+1] = c[1]; pixels[idx+2] = c[2]; pixels[idx+3] = 0xff
    # White chevron ">"
    cx, cy = w / 2, h / 2
    thick = max(2, int(size * 0.09))
    arm = int(size * 0.28)
    for y in range(h):
        for x in range(w):
            # Two lines forming ">"
            dx1 = (x - (cx - arm)) - (y - (cy - arm))
            dx2 = (x - (cx - arm)) + (y - (cy + arm))
            close1 = abs(dx1) < thick and (cy - arm) <= y <= cy and (cx - arm) <= x <= cx + 2
            close2 = abs(dx2) < thick and cy <= y <= (cy + arm) and (cx - arm) <= x <= cx + 2
            if close1 or close2:
                idx = (y * w + x) * 4
                pixels[idx] = 0xff; pixels[idx+1] = 0xff; pixels[idx+2] = 0xff; pixels[idx+3] = 0xff
    write_png(out_path, w, h, pixels)


def make_splash(w, h, out_path):
    pixels = bytearray(w * h * 4)
    for y in range(h):
        t = y / h
        c = lerp((10, 15, 22), (23, 26, 33), t)
        row = bytes(bytearray([c[0], c[1], c[2], 0xff])) * w
        pixels[y * w * 4:(y + 1) * w * 4] = row
    # Center circle
    cx, cy = w / 2, h / 2
    r = int(min(w, h) * 0.08)
    for y in range(max(0, int(cy - r - 2)), min(h, int(cy + r + 2))):
        for x in range(max(0, int(cx - r - 2)), min(w, int(cx + r + 2))):
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                tt = d / r
                c = lerp((26, 159, 255), (102, 192, 244), tt)
                idx = (y * w + x) * 4
                pixels[idx] = c[0]; pixels[idx+1] = c[1]; pixels[idx+2] = c[2]; pixels[idx+3] = 0xff
    write_png(out_path, w, h, pixels)


def main():
    os.makedirs(OUT, exist_ok=True)
    make_icon(80, os.path.join(OUT, 'icon.png'))
    make_icon(130, os.path.join(OUT, 'largeIcon.png'))
    make_splash(1920, 1080, os.path.join(OUT, 'splash.png'))
    print('wrote icons to', OUT)


if __name__ == '__main__':
    main()
