"""Offline extraction specific to OpenROAD's gcd_sky130 regression test."""
import csv
from hashlib import sha256
import json
from math import floor
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT.parents[1] / 'site/challenge/chip.js'
REV = '7a07fa67566137560de0f48518db67da69303a95'
URL = 'https://github.com/The-OpenROAD-Project/OpenROAD/blob/' + REV + '/'
COLS, ROWS = 12, 10

def read(name, digest):
    content = (ROOT / name).read_bytes().replace(b'\r\n', b'\n')
    if sha256(content).hexdigest() != digest:
        raise ValueError('Source hash mismatch: ' + name)
    return content.decode('utf8')

def details(pat, body):
    found = re.search(pat, body)
    if not found:
        raise ValueError((pat, body[:60]))
    return found.groups()

def section(name):
    cnt, block = details(r'(?ms)^'+name+r' (\d+) ;\s*(.*?)^END '+name, data)
    items = [item.strip() for item in block.split(';') if item.strip()]
    if len(items) != int(cnt):
        raise ValueError((name, cnt, len(items)))
    return items

def xy(x, y):
    pt = [round(x, 5), round(y, 5)]
    assert 0 <= pt[0] <= W and 0 <= pt[1] <= H, pt
    return pt

def project(pt):
    return [max(0, min(count-1, floor(v / size * count))) for v, size, count in zip(pt, (W,H), (COLS,ROWS))]

def dist(net):
    return sum(abs(a-b) for a,b in zip(project(net['a']),project(net['b'])))

data = read('gcd_sky130.def', '23a8acb189a68248df1ae64f4893084bcfd518fa310407dacd8b470a3e387060')
lef = read('hs.lef', 'ffad7cf2383689149b511b27d1b059b56a3eaef49a0cfa3235aa9e8f5d14d56e')
license_text = read('LICENSE', '28cfc93cb2b552192bc316259d2c2a1aa5a980018cda1c5cd9b1143c9151aebb')
apache = read('Apache-2.0.txt', 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30')
units = int(details(r'UNITS DISTANCE MICRONS (\d+)', data)[0])
W,H = [int(v)/units for v in details(r'DIEAREA \( 0 0 \) \( (\d+) (\d+) \)', data)]
library = dict(re.findall(r'(?ms)^MACRO (\S+)\s+(.*?)^END \1$', lef))
masters, cells, instances, ports, nets = {}, [], {}, {}, []
placements, contacts = [], {}
for component in section('COMPONENTS'):
    name, model, x, y, orient = details(r'- (\S+) (\S+) \+ (?:FIXED|PLACED) \( (\d+) (\d+) \) (\S+)', component)
    if model not in masters:
        block=library[model]
        assert tuple(map(float,details(r'ORIGIN\s+(\S+)\s+(\S+)',block))) == (0,0)
        w,h = map(float,details(r'SIZE\s+(\S+) BY\s+(\S+)',block))
        pins = dict(re.findall(r'(?ms)^  PIN (\S+)\s+(.*?)^  END \1$', block))
        masters[model]=(w,h,pins)
    w,h,pins=masters[model]
    x,y = xy(int(x)/units,int(y)/units)
    xy(x+w,y+h)
    assert orient in ('N','S','FS','FN') and name not in instances
    instances[name]=(x,y,w,h,orient,pins)
    kind = 0 if '__tap_' in model else 1 if '__decap_' in model else 2 if '__df' in model else 3 if 'buf' in model or '__inv_' in model else 4
    cells.append([x,y,w,h,kind])
    placements.append([name,model,orient,x,y,w,h,kind])
for port in section('PINS'):
    name,direction = details(r'- (\S+) .*? DIRECTION (\S+)', port)
    x,y = details(r'\+ (?:FIXED|PLACED) \( (\d+) (\d+) \) N',port)
    # Use the top-level terminal's DEF placement point on the pad.
    ports[name]=(xy(int(x)/units,int(y)/units),direction=='INPUT')
    contacts['PIN/'+name]=['DEF placement', '', '', '', '', *ports[name][0]]
def pin(instance,terminal):
    if instance=='PIN':
        return ports[terminal]
    x,y,w,h,orientation,pins=instances[instance]
    block=pins[terminal]
    rects=[tuple(map(float, r)) for r in re.findall(r'RECT\s+(\S+) (\S+) (\S+) (\S+) ;', block)]
    x1,y1,x2,y2=max(rects,key=lambda r:(r[2]-r[0])*(r[3]-r[1]))
    dx,dy=(x1+x2)/2,(y1+y2)/2
    assert 0<=dx<=w and 0<=dy<=h
    def flip(u,v):
        return xy(x+(w-u if orientation in ('FN','S') else u),
                  y+(h-v if orientation in ('FS','S') else v))
    ll, ur = flip(x1,y1), flip(x2,y2)
    centre = flip(dx,dy)
    contacts[instance+'/'+terminal]=['LEF largest RECT', *map(min,ll,ur), *map(max,ll,ur), *centre]
    return centre, 'DIRECTION OUTPUT' in block
for record in section('NETS'):
    name = record.split()[1]
    ends = re.findall(r'\( (\S+) (\S+) \)', record)
    if len(ends)!=2 or '+ USE SIGNAL' not in record:
        continue
    points=[pin(*end) for end in ends]
    assert sum(int(driver) for _,driver in points)==1, name
    if points[1][1]:
        points.reverse()
        ends.reverse()
    nets.append(dict(name=name,a=points[0][0],b=points[1][0],pins=['/'.join(e) for e in ends]))
nets.sort(key=lambda n:(-dist(n),n['name']))
assert len(set(n['name'] for n in nets))==len(nets)
assert (len(cells), len(ports), len(nets), sum(dist(n)>0 for n in nets)) == (1360,54,246,110)
assert next(n for n in nets if n['name']=='_041_') == dict(name='_041_',a=[86.8875,80.99],b=[155.8375,151.615],pins=['_332_/Y','_335_/B'])
chip = dict(name='GCD · SKY130 HS',source=URL+'openroad/grt/test/gcd_sky130.def',
    library=URL+'test/sky130hs/sky130_fd_sc_hs_merged.lef',width=W,height=H,
    description='OpenROAD GCD placement. Cell terminals use the centre of their largest LEF pin rectangle. Top-level terminals use DEF positions. Grid, capacities and routing exercises are teaching overlays.',
    types=['Tap','Decap','Flip-flop','Buffer / inverter','Logic'],cells=cells,macros=[],nets=nets)
with (ROOT/'projection.csv').open('w',encoding='utf8',newline='') as fh:
    wr=csv.writer(fh)
    wr.writerow(['name','A','B','ax_um','ay_um','bx_um','by_um','ax','ay','bx','by','grid_distance'])
    for n in nets:
        wr.writerow([n['name'],*n['pins'],*n['a'],*n['b'],*project(n['a']),*project(n['b']),dist(n)])
with (ROOT/'rectangles.csv').open('w',encoding='utf8',newline='') as fh:
    wr=csv.writer(fh)
    wr.writerow(['instance','master','orientation','x_um','y_um','width_um','height_um','typeIndex'])
    wr.writerows(placements)
with (ROOT/'contacts.csv').open('w',encoding='utf8',newline='') as fh:
    wr=csv.writer(fh)
    wr.writerow(['terminal','method','left_um','bottom_um','right_um','top_um','centre_x_um','centre_y_um'])
    for n in nets:
        for pin_id in n['pins']:
            wr.writerow([pin_id,*contacts[pin_id]])
notice = ('/*\nOpenROAD GCD placement. Extracted as a teaching dataset.\n' + chip['source'] + '\n' + license_text +
          '\nSkyWater HS library. Pin rectangles and cell sizes reduced to geometry for teaching.\n'+chip['library']+
          '\nCopyright 2020 The SkyWater PDK Authors\n' + apache + '\n*/\n')
OUTPUT.write_bytes((notice + 'export const chip=' + json.dumps(chip,ensure_ascii=False,separators=(',',':'))+';\n').encode())
print('Die:',W,H,'cells:',len(cells),'pins:',len(ports),'nets:',len(nets),'inter-cell routes:',sum(dist(n)>0 for n in nets))
