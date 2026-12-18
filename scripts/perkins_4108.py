"""Generate the illustrative 4.108(M) exterior GLB. Requires Python 3, NumPy and SciPy.

Coordinates in mm, Y up, front at negative X. Based on the silhouette and
photograph in the marine brochure. Accessory locations and geometry are
approximate. No manufacturer CAD, embedded images or external files.
"""
from collections import defaultdict
import json
from math import cos, sin, pi
from pathlib import Path
import struct

import numpy as np
from scipy.spatial import ConvexHull

paint, light, dark = '377fa7', '63a8c7', '204d71'
iron, metal, silver = '485966', '9eafba', 'dbe5e8'
black, brass, white, red = '232c38', 'dc9b43', 'f7f4df', 'dc5036'
groups = defaultdict(lambda: defaultdict(list))
X, Y, Z = np.eye(3)


def unit(v):
    return v / np.linalg.norm(v)


def loft(part, color, rings):
    # Counterclockwise profiles along the extrusion direction.
    n = len(rings[0])
    faces = []
    for k in range(len(rings)-1):
        for j in range(n):
            a, b = k*n+j, k*n+(j+1)%n
            faces.extend([(a, b, b+n), (a, b+n, a+n)])
    end = (len(rings)-1)*n
    for i in range(1, n-1):
        faces.extend([(0, i+1, i), (end, end+i, end+i+1)])
    groups[part][color].append((np.vstack(rings), np.array(faces)))


def box(part, color, center, size, bevel=3):
    x, y, z = np.array(size)/2
    b = min(bevel, x*.8, y*.8, z*.8)
    rings = []
    for h, r in [(-z, b*.8), (-z+b, 0), (z-b, 0), (z, b*.8)]:
        u, v = x-r, y-r
        rings.append(np.array([(u-b,-v,h),(u,-v+b,h),(u,v-b,h),(u-b,v,h),
                               (-u+b,v,h),(-u,v-b,h),(-u,-v+b,h),(-u+b,-v,h)])+center)
    loft(part, color, rings)


def cylinder(part, color, center, axis, radius, length, n=32):
    w = unit(np.array(axis))
    u = unit(np.cross(w, Y if abs(w[1]) < .9 else Z))
    v = np.cross(w, u)
    angles = np.arange(n)[:, None]*(2*pi/n)
    circle = np.cos(angles)*u + np.sin(angles)*v
    h = length/2
    b = min(2.5, radius*.13, h*.45)
    profile = [(-h,radius-b),(-h+b,radius),(h-b,radius),(h,radius-b)]
    loft(part, color, [center+t*w+r*circle for t,r in profile])


def bolts(part, center, axis, radius, count, size=6):
    u, v = (Y,Z) if axis is X else (X,Y)
    for i in range(count):
        t = 2*pi*i/count
        cylinder(part, silver, center+radius*(u*cos(t)+v*sin(t)), axis, size, 6, 6)


def pipe(part, color, radius, *points):
    # Round two passes of corner cuts and sweep a parallel-transported profile.
    path = np.array(points, dtype=float)
    for _ in range(2):
        a, b = path[:-1], path[1:]
        path = np.vstack([path[0], np.stack([.75*a+.25*b,.25*a+.75*b],axis=1).reshape(-1,3),path[-1]])
    rings = []
    angles = np.arange(12)[:,None]*(pi/6)
    for i, p in enumerate(path):
        w = unit(path[min(i+1,len(path)-1)]-path[max(0,i-1)])
        if not i:
            u = np.cross(w, Y if abs(w[1]) < .9 else X)
        u = unit(u-w*np.dot(u,w))
        rings.append(p+radius*(np.cos(angles)*u+np.sin(angles)*np.cross(w,u)))
    loft(part, color, rings)


# Four-cylinder casting, sump, head and rounded rocker cover.
block = 'Main engine'
box(block, paint, (0,106,0), (420,344,238), 16)
box(block, dark, (0,-62,0), (437,24,260), 7)
box('Oil pan', paint, (10,-106,0), (403,75,224), 16)
box('Oil pan', dark, (67,-171,0), (262,101,203), 20)
cylinder('Oil pan', brass, (150,-222,0), Y, 13, 10, 6)
for x in range(-180,181,60):
    for z in (-119,119):
        cylinder('Oil pan', metal, (x,-76,z), Y, 6, 7, 6)
for x in (-180,-90,0,90,180):
    box(block, light, (x,100,0), (14,308,251))
box(block, dark, (0,253,0), (439,15,251))
box(block, paint, (0,297,0), (445,80,248), 9)
cover = 'Rocker cover'
box(cover, black, (0,339,0), (416,9,159))
box(cover, light, (0,349,0), (415,13,156))
box(cover, paint, (0,379,0), (405,67,147), 21)
for z in (-46,46):
    box(cover, light, (0,411,z), (344,5,7))
for x in (-93,93):
    cylinder(cover, iron, (x,414,0), Y, 15, 6)
    cylinder(cover, silver, (x,421,0), Y, 9, 11, 6)
cylinder('Oil filler cap', black, (-149,424,0), Y, 29, 25)
cylinder('Oil filler cap', brass, (-149,438,0), Y, 32, 9)
box('Oil filler cap', iron, (-149,446,0), (43,10,10))
for x in (-173,163):
    for z in (-1,1):
        part = 'Engine mount'
        box(part, paint, (x,-15,z*174), (90,29,137), 7)
        cylinder(part, silver, (x,7,z*228), Y, 17, 19, 6)
        cylinder(part, black, (x,-56,z*228), Y, 37, 55)
        box(part, iron, (x,-88,z*228), (121,14,82))
        for dx in (-48,48):
            cylinder(part, silver, (x+dx,-78,z*228), Y, 7, 7, 6)

# Bell housing and representative reverse gear.
gear = 'Transmission'
for x,r,l,c in [(217,167,35,dark),(244,159,42,paint),(271,142,17,light),
                (291,114,34,paint),(358,77,55,paint),(398,39,40,metal),
                (422,65,17,iron),(434,33,9,silver)]:
    cylinder(gear,c,(x,0,0),X,r,l,48)
bolts(gear,(282,0,0),X,131,12)
bolts(gear,(433,0,0),X,52,6)
box(gear, paint, (328,0,0), (95,180,176), 16)
box(gear, light, (324,96,0), (89,17,132))
cylinder(gear, brass, (328,115,0), Y, 15, 23, 6)
for x in (302,321,340,359):
    box(gear,light,(x,0,0),(6,184,185))

# Timing chest, water pump, alternator and a continuous V belt.
box(block, paint, (-223,116,0), (47,348,228), 13)
cylinder(block, paint, (-228,0,0), X, 104, 57)
bolts(block,(-258,0,0),X,94,10)
water, alt = 'Water pump','Alternator'
cylinder(water,light,(-248,204,-21),X,65,76)
box(alt,iron,(-180,189,-156),(59,42,137))
for x,r,l,c in [(-171,69,118,iron),(-228,72,23,metal),(-110,71,20,metal),(-93,46,17,black)]:
    cylinder(alt,c,(x,185,-218),X,r,l)
for x in range(-210,-119,12):
    cylinder(alt,metal,(x,185,-218),X,70,5)
for i in range(12):
    a = i*pi/6
    cylinder(alt,silver,(-168,185+67*cos(a),-218+67*sin(a)),X,5,127,8)
bolts(alt,(-242,185,-218),X,56,6)
wheels = [('Crankshaft pulley',0,0,72),(water,204,-21,50),(alt,185,-218,34)]
for p,y,z,r in wheels:
    for x,rad,l,c in [(-265,r*.52,68,iron),(-291,r,10,metal),(-303,r-4,15,black),
                      (-313,r,7,iron),(-318,r*.74,6,metal),(-325,r*.34,12,iron)]:
        cylinder(p,c,(x,y,z),X,rad,l)
    cylinder(p,silver,(-333,y,z),X,11,10,6)
    if r>40:
        bolts(p,(-323,y,z),X,.55*r,4,5)
# Convex envelope of the pulley profiles, extruded as a narrow ribbon.
pts = np.array([(y+r*cos(a),z+r*sin(a)) for _,y,z,r in wheels
                for a in np.arange(64)*pi/32])
rim = pts[ConvexHull(pts).vertices]
for a,b in zip(rim,np.roll(rim,-1,axis=0)):
    n = unit(np.array([b[1]-a[1],a[0]-b[0]]))
    loft('Belt',black,[np.array([[-311,*p],[-296,*p],[-296,*(p+6*n)],[-311,*(p+6*n)]]) for p in [a,b]])

# Combined manifold/header tank, hose runs, cap and aft outlet.
heat = 'Heat exchanger'
box(heat,paint,(1,318,177),(401,142,123),15)
cylinder(heat,light,(0,358,175),X,71,411)
for sign in (-1,1):
    cylinder(heat,dark,(sign*205,358,175),X,73,14)
    cylinder(heat,metal,(sign*218,358,175),X,65,12)
    cylinder(heat,paint,(sign*238,358,175),X,43,41)
    bolts(heat,(sign*226,358,175),X,54,6,5)
cylinder(heat,iron,(-103,426,175),Y,27,23)
cylinder(heat,silver,(-103,442,175),Y,37,12)
box(heat,metal,(-103,448,175),(94,8,22))
box(heat,silver,(0,361,245),(301,50,5))
box(heat,dark,(0,361,248),(291,42,4))
# Raised lettering on the casting plate, readable without texture support.
glyphs = dict(P='1f050502',E='1f151511',R='1f050d12',K='1f040a11',I='111f11',
              N='1f02041f',S='12151509',D='1f11110e',L='1f101010')
cursor=-131
for char in 'PERKINS DIESEL':
    for bits in bytes.fromhex(glyphs.get(char,'00')):
        for row in range(5):
            if bits & (1<<row):
                box(heat,white,(cursor,373-6*row,251),(4,6,3),.3)
        cursor+=4.5
    cursor+=2.5
pipe('Exhaust elbow',iron,42,(241,358,175),(322,358,175),(373,275,175),(412,249,175))
cylinder('Exhaust elbow',metal,(393,262,175),[3,-2,0],46,17)
raw='Raw water pump'
cylinder(raw,brass,(-239,111,151),X,48,93)
cylinder(raw,metal,(-289,111,151),X,50,10)
bolts(raw,(-296,111,151),X,41,6,5)
pipe('Coolant hose',black,21,(-233,358,175),(-284,358,175),(-287,307,175),(-287,194,177),(-249,144,164))
pipe('Raw water hose',metal,13,(-251,111,137),(-275,107,92),(-349,100,63),(-358,113,-218),(-310,118,-260),(-199,118,-255))
for y in (210,317):
    cylinder('Coolant hose',metal,(-287,y,175),Y,23,12)

# Starter, solenoid, inclined spin-on filter and dipstick.
starter='Starter motor'
for x,r,l,c in [(120,56,169,metal),(39,52,16,iron),(195,61,32,dark),(219,52,20,iron)]:
    cylinder(starter,c,(x,58,171),X,r,l)
cylinder(starter,iron,(123,127,171),X,31,116)
for z in (158,184):
    cylinder(starter,brass,(56,126,z),X,6,21,6)
oil='Oil filter'
box(oil,iron,(-88,169,140),(90,55,65))
axis=unit(np.array([-.22,1,-.28]))
for t,r,l,c in [(0,48,22,iron),(-78,43,139,white),(-36,44,13,red),(-128,43.5,7,metal)]:
    cylinder(oil,c,[-81,169,177]+t*axis,axis,r,l)
pipe('Dipstick',brass,4,(-3,-54,128),(-3,124,155),(-8,198,170))
pipe('Dipstick',red,5,*[(-8+13*cos(t),211+13*sin(t),170) for t in np.linspace(-pi/2,1.5*pi,17)])

# Opposite face, fuel system and intake.
pump='Fuel injection pump'
box(pump,dark,(-99,132,-141),(149,102,69),8)
cylinder(pump,metal,(-107,130,-177),X,41,180)
cylinder(pump,iron,(-32,130,-177),X,46,27)
box(pump,metal,(-109,179,-181),(92,36,61),7)
for i,x in enumerate((-148,-51,51,148)):
    cylinder('Fuel injector',iron,(x,325,-107),Y,12,69,12)
    cylinder('Fuel injector',brass,(x,361,-107),Y,11,18,6)
    pipe('Injector lines',silver,3.5,(-15,128+9*i,-177),(12+i*9,131+9*i,-189),
         (17+i*8,231+i*11,-202),(x,232+i*11,-202),(x,386,-158),(x,383,-107),(x,360,-107))
fuel='Fuel filter'
box(fuel,iron,(140,218,-168),(115,30,119))
for y,r,l,c in [(155,41,104,white),(175,42,15,brass),(96,39,16,metal),(83,10,12,brass)]:
    cylinder(fuel,c,(141,y,-189),Y,r,l)
pipe('Fuel line',brass,5,(140,225,-190),(90,224,-228),(-90,224,-228),(-94,180,-185))
box('Intake manifold',paint,(26,303,-152),(378,65,60),13)
cylinder('Air filter',black,(113,343,-224),Z,76,67)
for z in (-258,-192):
    cylinder('Air filter',metal,(113,343,z),Z,78,7)
cylinder('Air filter',iron,(113,343,-264),Z,58,8)
cylinder('Air filter',brass,(113,343,-271),Z,10,9,6)


def export():
    # One named node per selectable assembly, one primitive per material.
    doc = dict(asset=dict(version='2.0', generator='aiNavLog 4.108(M) illustrative prototype'),
               scene=0, scenes=[dict(nodes=list(range(len(groups))))], nodes=[],
               meshes=[], materials=[], accessors=[], bufferViews=[])
    payload = bytearray()
    palette = {}
    triangles = 0

    def accessor(array, kind, component, target):
        info = dict(bufferView=len(doc['bufferViews']), componentType=component,
                    count=len(array), type=kind)
        if kind == 'VEC3':
            info.update(min=array.min(axis=0).tolist(), max=array.max(axis=0).tolist())
        doc['bufferViews'].append(dict(buffer=0, byteOffset=len(payload),
                                       byteLength=array.nbytes, target=target))
        payload.extend(array.tobytes())
        payload.extend(bytes(-len(payload) % 4))
        doc['accessors'].append(info)
        return len(doc['accessors'])-1

    for name, materials in groups.items():
        doc['nodes'].append(dict(name=name, mesh=len(doc['meshes'])))
        primitives = []
        for color, shapes in materials.items():
            if color not in palette:
                palette[color] = len(palette)
                rgb = [(x/255)**2 for x in bytes.fromhex(color)]
                doc['materials'].append(dict(doubleSided=True, pbrMetallicRoughness=dict(
                    baseColorFactor=rgb+[1], metallicFactor=.35, roughnessFactor=.55)))
            vertices, indices, offset = [], [], 0
            for v, f in shapes:
                vertices.append(v)
                indices.append(f+offset)
                offset += len(v)
                triangles += len(f)
            pos = np.asarray(np.vstack(vertices)/1000, dtype='<f4')
            idx = np.concatenate(indices).ravel().astype('<u4')
            assert np.isfinite(pos).all() and idx.max() < len(pos)
            primitives.append(dict(attributes=dict(POSITION=accessor(pos,'VEC3',5126,34962)),
                                   indices=accessor(idx,'SCALAR',5125,34963),material=palette[color]))
        doc['meshes'].append(dict(name=name, primitives=primitives))
    doc['buffers'] = [dict(byteLength=len(payload))]
    metadata = json.dumps(doc,separators=(',',':')).encode()
    metadata += b' '*(-len(metadata)%4)
    result = (struct.pack('<4sIII4s', b'glTF', 2, 28+len(metadata)+len(payload), len(metadata), b'JSON')
              + metadata + struct.pack('<I4s', len(payload), b'BIN\0') + payload)
    assert triangles <= 250000 and len(result) <= 32*1024**2
    path = Path(__file__).resolve().parents[1]/'docs/models/Perkins-4.108M-prototype.glb'
    path.write_bytes(result)
    print(path, len(groups), 'nodes,', triangles, 'triangles,', len(result), 'bytes')


if __name__ == '__main__':
    export()
