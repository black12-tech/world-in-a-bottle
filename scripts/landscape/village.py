"""Build the Asahimachi panorama. Python 3.10+, Pillow. No photographs.

R is projected coverage. G stores sunlit plaster, timber and ceramic values,
B the window lights. Cylinder radius and coordinates match the runtime lens.
Usage: python scripts/landscape/village.py [destination.png]
"""
import sys
import math
from pathlib import Path
from random import Random
from PIL import Image, ImageChops, ImageDraw

rng = Random(19790212)
detail = Random(19790410)
uniform, pick, dice = rng.uniform, rng.choice, rng.random
W, H, R, MID = 8192, 2048, 8192 / math.tau, 1024
TOP, BOTTOM, AA, MARGIN = 620, 1536, 2, 12
image = Image.new('RGB', ((W + 2 * MARGIN) * AA, (BOTTOM - TOP) * AA))
paint = ImageDraw.Draw(image)
haze = 0


def ink(shade, glow=0):
    return 255, int(max(5, min(255, shade * (1 - haze) + 128 * haze))), int(glow)


def stroke(points, color, width=0):
    a = [(round((x + MARGIN) * AA), round((y - TOP) * AA)) for x, y in points]

    def mark(b):
        if width:
            paint.line(b, color, width=max(1, round(width * AA)), joint='curve')
        else:
            paint.polygon(b, color)

    mark(a)
    # Draw across the wrap, including the reconstruction filter's footprint.
    if min(x for x, _ in a) < (MARGIN * 2 + 6) * AA:
        mark([(x + W * AA, y) for x, y in a])
    if max(x for x, _ in a) > (W - 6) * AA:
        mark([(x - W * AA, y) for x, y in a])


def bar(x, y, u, v, shade, thickness=1, glow=0):
    stroke([(x, y), (u, v)], ink(shade, glow), thickness)


def box(x, y, u, v, shade, glow=0):
    stroke([(x, y), (u, y), (u, v), (x, v)], ink(shade, glow))


def evergreen(x, y, height, thin=False):
    """Light and shade on the uneven pads of clipped pines and cedars."""
    radius = height * (uniform(.075, .13) if thin else uniform(.18, .3))
    tilt = uniform(-.1, .1)
    bar(x, y, x + height * tilt, y - height * .93, 39, height * .029)
    for i in range(27):
        h = (i + 2) / 29
        p = radius * (.075 + (1 - h) ** .77 if thin else math.sin(h * 2.84) ** .48)
        u = x + h * height * tilt + uniform(-p * .8, p * .8)
        v = y - h * height
        bar(x + tilt * height * h, v + height * .055, u, v, 51, height * .014)
        for _ in range(4):
            d = p * uniform(.24, .78)
            cx, cy = u + uniform(-p, p) * .37, v + uniform(-.03, .03) * height
            points = []
            for j in range(18):
                angle = math.tau * j / 18
                f = d * uniform(.68, 1.38)
                points.append((cx + math.cos(angle) * f, cy + math.sin(angle) * f * .55))
            lit = 31 + 55 * h + uniform(-17, 16) - (u - x) / radius * 28
            stroke(points, ink(lit))
            stroke(points[10:15], ink(lit + 28), .7)


def chimney(x, base, height):
    """A brick sento stack with a ring ladder and weathered stripes."""
    w = height * .039
    for j in range(32):
        a, b = base - height * j / 32, base - height * (j + 1) / 32
        r = w * (1 - j * .013)
        value = (100 if 20 <= j <= 24 or j > 28 else 188) + uniform(-9, 9)
        box(x - r, a, x + r, b, value)
        box(x + .04 * r, a, x + r, b, value * .61)
        box(x + .62 * r, a, x + r, b, value * .39)
        bar(x - r - 1, b, x - r + 1, b, 38)
    box(x - w * .76, base - height, x + w * .76, base - height + 2.4, 46)
    bar(x - w - 1, base, x - .59 * w - 1, base - height, 55, .95)


def temple(x, y, scale):
    """Three hipped copper roofs with swept eaves."""
    s = scale
    bar(x, y, x, y - 170 * s, 56, 2.1 * s)
    for i in range(9):
        w = (.045 * i + .7) * 2 * s
        v = y - (132 + 3.7 * i) * s
        bar(x - w, v, x + w, v, 120, 1.6 * s)
    for k in range(3):
        r = (63 - 6 * k) * s
        v = y - 42 * k * s
        box(x - .45 * r, v + s, x + .45 * r, v - 33 * s, 69)
        for i in range(-3, 4):
            a = x + i * r * .12
            box(a - r * .043, v - 24 * s, a + r * .043, v - 7 * s, 161, 93)
        for side in [-1, 1]:
            line = [(x + side * r * t, v - s * (23 + 29 * (1 - t) ** 2 + 8 * t ** 7)) for t in [j / 16 for j in range(17)]]
            stroke(line + [(x + side * r, v - 23 * s), (x, v - 17 * s)], ink(47 if side == 1 else 83))
            stroke(line, ink(133), 1.7 * s)
            bar(x + side * .67 * r, v - 13 * s, x, v - 13 * s, 70, 2.1 * s)


def antenna(x, y, size):
    u = x + uniform(-.13, .13) * size
    v = y - size
    bar(x, y, u, v, 61, .9)
    angle = uniform(-.15, .15)
    bar(u - size * .45, v - angle * size, u + size * .45, v + angle * size, 54)
    for i in range(-2, 3):
        a, b = u + i * size * .18, v + i * size * angle * .4
        bar(a - 2, b + size * .08, a + 2, b - size * .08, 66, .55)


def house(x, floor, span, depth, yaw, storeys, story):
    """A 3D timber frame in a local tangent basis, projected to the cylinder."""
    cs, sn = math.cos(yaw), math.sin(yaw)
    def project(u, v, z):
        a, b = cs * u - sn * z, sn * u + cs * z
        return x + R * math.atan2(a, R + b), MID + (v - MID) * R / math.hypot(a, R + b)

    whitewash = detail.random() < .28
    wall = pick([168, 157, 142, 213, 206, 172, 79, 93])
    if whitewash: wall = 226
    eave = floor - storeys * story
    rise = depth * uniform(.187, .315)
    half, side = span * .5, depth * .5
    hipped = 0 if dice() < .54 else min(side * .72, half * .76)
    roof = uniform(48, 113)
    roof *= detail.uniform(.72,1.28)
    if dice() < .25:
        u, v = project(uniform(-.6, .6) * (half - hipped), eave - rise, 0)
        antenna(u, v, story * uniform(.56, 1.24))
    # End elevation first, then the long facade. Local coordinates run along
    # each wall. For oblique lots only one gable is visible.
    for end in [True, False]:
        sign = -1 if sn > 0 else 1
        def point(t, v, off=0):
            return project(sign * (half + off), v, t) if end else project(t, v, -side - off)

        def panel(a, b, top, low, shade, light=0, off=0):
            stroke([point(a, top, off), point(b, top, off), point(b, low, off), point(a, low, off)], ink(shade, light))

        def line(a, b, v, shade, w=1, off=0):
            stroke([point(a, v, off),point(b, v, off)],ink(shade),w)

        extent = side if end else half
        light = (.54 if sign > 0 else .82) if end else (.73 + .24 * math.sin(yaw + 1))
        panel(-extent, extent, eave, floor + 4, wall * light)
        if wall < 152:
            for j in range(5 * storeys):
                line(-extent, extent, floor - story * (j + .5) / 5, wall * light * .64, .78)
        # Weather under eaves, falloff towards the sunlit sill.
        for j in range(storeys):
            v = eave + j * story
            for k in range(4):
                panel(-extent, extent, v + story * .046 * k,
                      v + story * .046 * (k + 1), wall * light * (.31 + k * .124))
        if end and not hipped:
            stroke([point(-extent, eave), point(extent, eave),point(0, eave - rise)], ink(wall * light * .76))
            line(-extent, extent, eave, 48, 1.6)
            panel(-span * .045, span * .045, eave - rise * .45, eave - 1, 44)
        divisions = max(2, int(2 * extent / story * uniform(.75, 1.42)))
        bay = 2 * extent / divisions
        for j in range(storeys):
            top = eave + j * story
            line(-extent, extent, top + 2, 42, 2.6)
            for i in range(divisions):
                a = -extent + i * bay
                panel(a, a + span * .012, top, top + story, 49)
                if dice() < (.52 if end else .17):
                    for k in range(1, 6):
                        p = a + k * bay / 6
                        panel(p, p + .7, top + 3, top + story - 2, wall * light * .72)
                    continue
                p, q = a + .108 * bay, a + .932 * bay
                c, d = top + .19 * story, top + story * (.94 if not j else .82)
                lit = uniform(105, 255) if dice() < .4 else 0
                panel(p - 1, q + 1, c - 1, d + 1, 38)
                panel(p, q, c, d, uniform(50, 132) * light, lit)
                if detail.random() < .59:
                    a1 = detail.uniform(.05, .32)
                    panel(p, p + a1 * bay, c, d, wall * .84, lit * .47)
                    panel(q - .49 * a1 * bay, q, c, d, wall * .77, lit * .38)
                for k in range(1, 4):
                    v = p + (q - p) * k / 4
                    panel(v, v + (.8 if k != 2 else 1.2), c, d, 57)
                line(p, q, c + .205 * story, 45, .8)
                line(p, q, d, 49, 1.6)
            if j:
                # Short projecting roof above the lower shopfront.
                u = top + story * .1
                stroke([point(a, b, z) for a,b,z in [(-extent,top,0),(extent,top,0),(extent,u,story*.25),(-extent,u,story*.25)]], ink(roof*.84))
                line(-extent, extent, u, 42, 1.6, story*.25)
                if not end and detail.random() < .34:
                    # Recessed veranda and timber balusters on the upper floor.
                    ledge = story * .23
                    edge = extent * detail.uniform(.46,.96)
                    sill = top - story * .11
                    rail = top - story * .36
                    for count in range(17):
                        a = edge * (count/8-1)
                        panel(a-.5,a+.5,rail,sill,45,0,ledge)
                    line(-edge, edge, rail, 71, 1.3, ledge)
                    line(-edge, edge, sill, 42, 2.4, ledge)
                    if detail.random() < .24:
                        for k in [-.64,-.14,.39]:
                            panel(edge*k,edge*(k+.34),rail,sill+2,detail.uniform(118,212),0,ledge)
                if not end and detail.random() < .24:
                    # Striped awning.
                    for k in range(14):
                        shade = 196 if k%2 else 85
                        p = extent * (k/7-1)
                        q = p + extent/7
                        v = u + story * .16
                        stroke([point(p,u),point(q,u),point(q,v,story*.4),point(p,v,story*.4)],ink(shade))
                        panel(p,q,v,v+story*.11,shade*.79,0,story*.4)
                if not end and detail.random() < .43:
                    # Small paper lamps hanging by a shop entrance.
                    for k in range(detail.randint(1,3)):
                        a = (-.81+.245*k)*extent
                        lamp = u + story * .32
                        stroke([point(a,u),point(a,lamp,story*.23)],ink(40),.95)
                        circle = [point(a+story*.072*math.cos(t*math.pi/9),
                                  lamp+story*.108*math.sin(t*math.pi/9),story*.23) for t in range(18)]
                        stroke(circle,ink(194,250))

    half += story * .19
    side += story * .2
    ridge = half - hipped
    top = eave - rise
    eave += story * .055
    def tile(u, t):
        # t runs from the ridge to the gutter, u across a roof slope.
        return project(u, top + (eave - top) * t ** .82, -side * t)
    if hipped:
        s = -1 if sn > 0 else 1
        stroke([project(s*ridge,top,0),project(s*half,eave,-side),project(s*half,eave,side)], ink(roof*(.7 if s>0 else 1.25)))
    stroke([tile(-ridge,0),tile(ridge,0),tile(half,1),tile(-half,1)],ink(roof))
    for t in [k / 7 for k in range(7)]:
        w = ridge + hipped*t
        q = ridge + hipped*(t+1/7)
        stroke([tile(-w,t),tile(w,t),tile(q,t+1/7),tile(-q,t+1/7)],ink(roof*uniform(.89,1.16)))
        stroke([tile(-w,t),tile(w,t)],ink(roof*.72),.65)
    step = max(1.9, story*.084)
    for k in range(int(2*half/step)):
        u = -half + step*k
        t = max(0,(abs(u)-ridge)/hipped) if hipped else 0
        stroke([tile(u,t), tile(u,(t+1)*.5),tile(u,1)],ink(roof*uniform(.82,1.52)),.85)
    for sign in [-1,1]:
        stroke([tile(sign*(ridge+hipped*t),t) for t in (0,.2,.4,.6,.8,1)],ink(roof*1.56),1.6)
    stroke([tile(-half,1),tile(half,1)],ink(28),2.6)
    stroke([tile(-ridge,0),tile(ridge,0)],ink(roof*.62),2.7)
    stroke([tile(-ridge,0),tile(ridge,0)],ink(roof*1.59),1.2)


def poles(count, height, foot, scale):
    pos = []
    for i in range(count):
        x = (i + uniform(-.21, .21)) * W / count
        y = foot + uniform(-14,14)
        u = x + uniform(-7,7)
        v = y - height * uniform(.87, 1.11)
        pos.append((u,v))
        bar(x,y,u,v,50,4*scale)
        bar(x-1,y,u-1,v,116,scale)
        for k in range(2):
            arm = (18-5*k)*scale
            b = v + scale*(7+21*k)
            bar(u-arm,b,u+arm,b,54,2.6*scale)
            for off in [-1,0,1]:
                a=u+arm*off*.88
                bar(a,b,a,b-6*scale,97,2*scale)
        if dice()<.56:
            box(u+2,v+41*scale,u+13*scale,v+56*scale,97)
            box(u+9*scale,v+41*scale,u+13*scale,v+56*scale,69)
            bar(u+2,v+42*scale,u+13*scale,v+42*scale,52,2)
        if dice()<.68:
            cy=v+68*scale
            bar(u,cy,u-18*scale,cy+4,51,1.8)
            box(u-24*scale,cy+4,u-12*scale,cy+8,63)
            box(u-23*scale,cy+8,u-13*scale,cy+12,196,252)
    for i,(x,y) in enumerate(pos):
        u,v = pos[(i+1)%count]
        if u<x: u+=W
        for wire in range(4):
            offx = scale*[-15,0,15,7][wire]
            offy = scale*[1,1,1,22][wire]
            sag = uniform(12,26)*scale
            stroke([(x+offx+(u-x)*t, y+offy+(v-y)*t+4*sag*t*(1-t)) for t in [j/32 for j in range(33)]],ink(66), .8*scale)


def contour(x):
    a=x*math.tau/W
    return 31*math.cos(a*6+.91)+15*math.sin(a*11-.2)+10*math.cos(a*23)


def build():
    global haze
    for i,(base,span) in enumerate([(1039,75),(1093,98),(1154,115),(1234,145),(1332,182),(1454,216)]):
        haze=[.43,.28,.20,.13,.08,.04][i]
        if i==1:
            for x in [1230,4322,7054]:
                chimney(x,1080+contour(x),uniform(202,254))
        if i==2:
            for x in [1680,3451,6180]:
                temple(x,1036+contour(x),uniform(.91,1.16))
        if i in (2,4):
            poles(25 if i==2 else 15,238 if i==2 else 269,base,.77 if i==2 else 1.06)
        count=round(W/span)
        for j in range(count):
            x=(j+uniform(-.42,.42))*W/count
            y=base+contour(x)+uniform(-8,8)
            if dice()<.59:
                evergreen(x,y,span*uniform(.6,1.39),dice()<.6)
        for j in range(count):
            x=(j+uniform(-.1,.1))*W/count
            w=span*uniform(.92,1.26)
            d=span*uniform(.55,1.02)
            y=base+contour(x)+uniform(-17,17)
            box(x-w*.6,y-23,x+w*.6,BOTTOM,32)
            house(x,y,w,d,pick([-1,1])*uniform(.06,1.16),1 if dice()<.18 else 2,w*uniform(.27,.36))
    # Leave room for both sides of the kernel before cropping the seam.
    small=image.resize((W+2*MARGIN,BOTTOM-TOP),Image.Resampling.LANCZOS)
    out=Image.new('RGB',(W,H))
    out.paste(small.crop((MARGIN,0,MARGIN+W,BOTTOM-TOP)), (0,TOP))
    out.paste((255,24,0),(0,BOTTOM,W,H))
    r,g,b=out.split()
    return Image.merge('RGB',(r,ImageChops.darker(r,g),ImageChops.darker(r,b)))


if __name__=='__main__':
    target=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[3]/'landscape-review'/'village.png'
    target.parent.mkdir(parents=True,exist_ok=True)
    build().save(target)
