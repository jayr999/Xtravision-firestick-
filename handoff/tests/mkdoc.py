import json,sys,math
D=sys.argv[1] if len(sys.argv)>1 else 'blueprint'
L=json.load(open(D+'/shop-layout.json')); Z=json.load(open(D+'/zone-distances.json'))
LEG={'#':'solid wall / perimeter','.':'open floor','|':'front window (glass, street visible)','^':'street strip behind the window','@':'front door (opens, slides)','$':'till / counter units (props)','§':'counter front','z':'concessions counter','k':'Coke fridge','j':'snack shelf','b':'bargain bin','a':'3D-glasses bin','?':'claw machine','m':'Movie Deal stand','g':'Games Deal stand','s':'cardboard stand-up (walk-through)','*':'wall display / speaker cabinet','&':'wall poster / speaker','!':'wall art','~':'floor mat / prop','U':'trailer TV','u':'trailer TV','v':'trailer TV','w':'trailer TV','q':'reviews screen','¤':'neon OPEN LATE sign','1':'aisle banner stack','2':'aisle banner stack','3':'aisle banner stack','4':'aisle banner stack','5':'aisle banner stack'}
o=[]
w=o.append
w('# Xtra-Vision shop blueprint\n')
w('Generated from the running game (`shopWorld.layout()` in `world.js`). Carry this to any new renderer: it is the single source of truth for where things stand. Files: `shop-layout.json` (everything), `zone-distances.json` (straight-line and walking distances), `shop-topdown.svg` (picture).\n')
w('## Coordinate system\n')
w(f'- Unit: 1 tile = 1 world unit. Grid is {L["width"]+L["OX"]} tiles wide (x from **-{L["OX"]}** to **{L["width"]-1}**) by {L["depth"]} deep (y from **0** to **{L["depth"]-1}**).')
w('- **+x runs along the shop towards the snack/till side, +y runs from the street (y=0) to the back wall (y=23).** The front window and door are at the top of the plan (y=1).')
w('- Facing angle `a` is in radians: direction = (cos a, sin a); `a = π/2` looks into the shop (+y), `a = -π/2` looks at the street.')
w('- Player: radius 0.15 tile (collision is a 0.3 box test against the tile grid). Walk speed and eye height live in `app.js`/`world.js`.')
w(f'- Door tile (x=11, y=1); the door is walkable only when open. Shop was widened by one bay on the low-x side: columns -4..-1 sit at negative x.\n')
w('## Projection used today (for matching the look)\n')
w('- Camera: position (x,y), direction (cos a, sin a), camera plane length `f = clamp(W/H*0.49, 0.58, 1.30)` (field of view = 2·atan f).')
w('- Wall height on screen = `H / distance * (1 + 0.12)` (roof raised by 12 %, extra height is the category banner band); horizon at H/2.')
w('- Floor/ceiling shading: floor light = clamp(1.18 − d·0.055, .34, 1), ceiling light = clamp(1.13 − d·0.041, .42, 1). Walls fade to fog colour rgb(13,13,19) by 0.058·distance (alpha .08–.77) and the side faces are darker.')
w('- Ceiling tiles 128×128 (a different tile every 3rd cell), floor 128×128 with carpet lanes and brass edging, shoe mat at x 10.5–12.5, y 2.05–3.05 and pay mat at x 20.5–22.5, y 4.15–5.15.')
w('- Fire TV caps the ray length at 20 tiles; the rest of the shop is hidden by fog.\n')
w('## Tile legend\n')
used=sorted({c for r in L['grid'] for c in r if c!=' '})
w('| tile | meaning | count |\n|---|---|---|')
cnt={}
for r in L['grid']:
    for c in r:
        if c!=' ': cnt[c]=cnt.get(c,0)+1
for c in used:
    nm=LEG.get(c) or (('shelf bay '+L['zones'][c]['name']) if c in L['zones'] else 'shelf / bay letter')
    w(f'| `{c}` | {nm} | {cnt[c]} |')
w('\n## Shelf rows (aisles)\n')
w(f'Bay x-starts: {L["bays"]}. Each bay is 3 tiles wide. Aisle rows (y) and their bays, left to right: ')
for y,ch in L['aisles'].items(): w(f'- y = {y}: `{ch}`')
w('\n## Viewing spots (zones)\n')
w('Where the player stands when a place is selected and which way they face.\n')
w('| code | name | x | y | facing (rad) |\n|---|---|---|---|---|')
for k,z in L['zones'].items():
    if z['x'] or z['y']: w(f'| `{k}` | {z["name"]} | {z["x"]:.2f} | {z["y"]:.2f} | {z["a"]:.2f} |')
w('\n## Fixtures (collision / hit boxes: x0, y0, x1, y1)\n')
for n,b in L['boxes'].items():
    if n=='popBoxes': w(f'- `{n}`: '+'; '.join(str(q) for q in b))
    else: w(f'- `{n}`: {b}')
w(f'- Speakers: {L["speakers"]}')
w('\n## Distances from the front door (11.5, 3.45)\n')
d0=None
door=[k for k,z in L['zones'].items() if z['name']=='Front Entrance']
if door:
    dk=door[0]; w('| place | straight | walking |\n|---|---|---|')
    rows=[]
    for c,v in Z['d'][dk].items():
        rows.append((v['walk'] if v['walk'] is not None else 1e9,c,v))
    for _,c,v in sorted(rows):
        nm=L['zones'][c]['name']; w(f'| {nm} | {v["straight"]} | {v["walk"]} |')
w('\nFull zone-to-zone matrix: `zone-distances.json`.\n')
w('## Rendering notes for the next renderer\n')
w('- All geometry is axis-aligned tiles, so a GPU version can ray-march this grid in a shader (a 2D map texture, one texel per tile) and shade walls from a texture atlas; the walkable mask in `shop-layout.json` (`walk`, 0.25-tile cells) matches the game\'s own collision.')
w('- Props (counter, bins, claw machine, TVs, fridge) are boxes inside a tile or tile pair: use the box table above for their footprint.')
w('- Shelves: 6 tiers per face (`TIERS` in `world.js`), cases the same size at any distance; Fire TV paints at most ~110 cases (`SHELLCAP`) at once.')
open(D+'/LAYOUT.md','w').write('\n'.join(o)+'\n')
print('ok',len(o))
