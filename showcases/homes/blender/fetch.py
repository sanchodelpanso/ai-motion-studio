"""Fieldhouse Homes: the found furniture, from Poly Haven (CC0, polyhaven.com). Each model's glTF (1k) and its files into
data/polyhaven/<id>/ (not in git; kit.py reads them from there). A model already there is kept.
  python3 showcases/homes/blender/fetch.py"""
import json, os, sys, urllib.request
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'data', 'polyhaven')
IDS = ['sofa_03', 'modern_arm_chair_01', 'mid_century_lounge_chair', 'modern_coffee_table_01', 'dining_chair_02', 'round_wooden_table_02', 'modern_ceiling_lamp_01',
       'potted_plant_04', 'potted_plant_02', 'side_table_01', 'bar_chair_round_01', 'throw_pillows_01', 'wooden_display_shelves_01', 'ceramic_vase_03', 'planter_box_01', 'Ottoman_01']
def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'model-fetch/1.0'})
    return urllib.request.urlopen(req, timeout=60).read()
for i in (sys.argv[1:] or IDS):
    d = os.path.join(OUT, i)
    if os.path.exists(os.path.join(d, 'done')): continue
    files = json.loads(get(f'https://api.polyhaven.com/files/{i}'))
    g = files['gltf']['1k']['gltf']
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, i + '.gltf'), 'wb').write(get(g['url']))
    for rel, f in g.get('include', {}).items():
        p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(f['url']))
    open(os.path.join(d, 'done'), 'w').write('')
    print(i, 'fetched')
