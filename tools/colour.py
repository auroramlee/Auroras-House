"""The ink that reads on a colour: near-white on a dark one, near-black otherwise (the same rule as
js/site.js and AM.darkOn in js/head.js)."""

def lum(h):
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def ink(h):
    L = lum(h)
    return '#f8fbf8' if 1.05 / (L + 0.05) > (L + 0.05) / 0.056 else '#0f0f0f'
