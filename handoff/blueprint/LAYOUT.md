# Xtra-Vision shop blueprint

Generated from the running game (`shopWorld.layout()` in `world.js`). Carry this to any new renderer: it is the single source of truth for where things stand. Files: `shop-layout.json` (everything), `zone-distances.json` (straight-line and walking distances), `shop-topdown.svg` (picture).

## Coordinate system

- Unit: 1 tile = 1 world unit. Grid is 31 tiles wide (x from **-4** to **26**) by 24 deep (y from **0** to **23**).
- **+x runs along the shop towards the snack/till side, +y runs from the street (y=0) to the back wall (y=23).** The front window and door are at the top of the plan (y=1).
- Facing angle `a` is in radians: direction = (cos a, sin a); `a = π/2` looks into the shop (+y), `a = -π/2` looks at the street.
- Player: radius 0.15 tile (collision is a 0.3 box test against the tile grid). Walk speed and eye height live in `app.js`/`world.js`.
- Door tile (x=11, y=1); the door is walkable only when open. Shop was widened by one bay on the low-x side: columns -4..-1 sit at negative x.

## Projection used today (for matching the look)

- Camera: position (x,y), direction (cos a, sin a), camera plane length `f = clamp(W/H*0.49, 0.58, 1.30)` (field of view = 2·atan f).
- Wall height on screen = `H / distance * (1 + 0.12)` (roof raised by 12 %, extra height is the category banner band); horizon at H/2.
- Floor/ceiling shading: floor light = clamp(1.18 − d·0.055, .34, 1), ceiling light = clamp(1.13 − d·0.041, .42, 1). Walls fade to fog colour rgb(13,13,19) by 0.058·distance (alpha .08–.77) and the side faces are darker.
- Ceiling tiles 128×128 (a different tile every 3rd cell), floor 128×128 with carpet lanes and brass edging, shoe mat at x 10.5–12.5, y 2.05–3.05 and pay mat at x 20.5–22.5, y 4.15–5.15.
- Fire TV caps the ray length at 20 tiles; the rest of the shop is hidden by fog.

## Tile legend

| tile | meaning | count |
|---|---|---|
| `!` | wall art | 2 |
| `#` | solid wall / perimeter | 49 |
| `$` | till / counter units (props) | 3 |
| `&` | wall poster / speaker | 7 |
| `*` | wall display / speaker cabinet | 13 |
| `.` | open floor | 487 |
| `1` | aisle banner stack | 2 |
| `2` | aisle banner stack | 2 |
| `3` | aisle banner stack | 2 |
| `4` | aisle banner stack | 2 |
| `5` | aisle banner stack | 2 |
| `6` | shelf / bay letter | 2 |
| `?` | claw machine | 1 |
| `@` | front door (opens, slides) | 1 |
| `A` | shelf bay Action | 3 |
| `B` | shelf bay History | 3 |
| `C` | shelf bay Comedy | 3 |
| `D` | shelf bay Drama | 3 |
| `E` | shelf bay Adventure | 3 |
| `F` | shelf bay Family | 3 |
| `G` | shelf bay Documentaries | 3 |
| `H` | shelf bay Horror | 3 |
| `I` | shelf bay Classics | 3 |
| `J` | shelf bay Westerns | 3 |
| `K` | shelf bay Short Films | 3 |
| `L` | shelf bay Letterboxd | 3 |
| `M` | shelf bay Music & Musicals | 3 |
| `N` | shelf bay Sci-Fi | 3 |
| `O` | shelf bay World Cinema | 3 |
| `P` | shelf bay TV Movies | 3 |
| `Q` | shelf bay War | 3 |
| `R` | shelf bay Romance | 3 |
| `S` | shelf bay Fantasy | 3 |
| `T` | shelf bay Trakt | 3 |
| `U` | trailer TV | 1 |
| `V` | shelf bay TV Box Sets | 3 |
| `W` | shelf bay Animation | 3 |
| `X` | shelf bay Crime | 3 |
| `Y` | shelf bay Mystery | 3 |
| `Z` | shelf bay Thrillers | 3 |
| `^` | street strip behind the window | 29 |
| `a` | 3D-glasses bin | 1 |
| `b` | bargain bin | 1 |
| `c` | shelf bay New Releases | 3 |
| `d` | shelf bay 2000s Hits | 3 |
| `e` | shelf bay 80s & 90s | 3 |
| `f` | shelf bay Top Rated | 3 |
| `g` | Games Deal stand | 1 |
| `i` | shelf bay Quick Watch | 3 |
| `j` | snack shelf | 2 |
| `k` | Coke fridge | 1 |
| `m` | Movie Deal stand | 1 |
| `q` | reviews screen | 5 |
| `s` | cardboard stand-up (walk-through) | 1 |
| `u` | trailer TV | 1 |
| `v` | trailer TV | 1 |
| `w` | trailer TV | 1 |
| `z` | concessions counter | 4 |
| `|` | front window (glass, street visible) | 24 |
| `~` | floor mat / prop | 1 |
| `¤` | neon OPEN LATE sign | 1 |
| `§` | counter front | 3 |

## Shelf rows (aisles)

Bay x-starts: [-2, 2, 6, 14, 18, 22]. Each bay is 3 tiles wide. Aisle rows (y) and their bays, left to right: 
- y = 6: `cITBLF`
- y = 9: `eDNEVW`
- y = 12: `dHSPAX`
- y = 16: `fZYRMQ`
- y = 20: `iJKCOG`

## Viewing spots (zones)

Where the player stands when a place is selected and which way they face.

| code | name | x | y | facing (rad) |
|---|---|---|---|---|
| `c` | New Releases | -0.52 | 8.38 | -1.57 |
| `I` | Classics | 3.48 | 8.38 | -1.57 |
| `T` | Trakt | 7.48 | 8.38 | -1.57 |
| `B` | History | 15.48 | 8.38 | -1.57 |
| `L` | Letterboxd | 19.48 | 8.38 | -1.57 |
| `F` | Family | 23.48 | 8.38 | -1.57 |
| `e` | 80s & 90s | -0.52 | 11.38 | -1.57 |
| `D` | Drama | 3.48 | 11.38 | -1.57 |
| `N` | Sci-Fi | 7.48 | 11.38 | -1.57 |
| `E` | Adventure | 15.48 | 11.38 | -1.57 |
| `V` | TV Box Sets | 19.48 | 11.38 | -1.57 |
| `W` | Animation | 23.48 | 11.38 | -1.57 |
| `d` | 2000s Hits | -0.52 | 14.38 | -1.57 |
| `H` | Horror | 3.48 | 13.40 | -1.57 |
| `S` | Fantasy | 7.48 | 14.38 | -1.57 |
| `P` | TV Movies | 15.48 | 14.38 | -1.57 |
| `A` | Action | 19.48 | 14.38 | -1.57 |
| `X` | Crime | 23.48 | 13.40 | -1.57 |
| `f` | Top Rated | -0.52 | 18.38 | -1.57 |
| `Z` | Thrillers | 3.48 | 18.38 | -1.57 |
| `Y` | Mystery | 7.48 | 18.38 | -1.57 |
| `R` | Romance | 15.48 | 18.38 | -1.57 |
| `M` | Music & Musicals | 19.48 | 18.38 | -1.57 |
| `Q` | War | 23.48 | 18.38 | -1.57 |
| `i` | Quick Watch | -0.52 | 22.38 | -1.57 |
| `J` | Westerns | 3.48 | 22.38 | -1.57 |
| `K` | Short Films | 7.48 | 22.38 | -1.57 |
| `C` | Comedy | 15.48 | 22.38 | -1.57 |
| `O` | World Cinema | 19.48 | 22.38 | -1.57 |
| `G` | Documentaries | 23.48 | 22.38 | -1.57 |
| `q` | Reviews screen | 11.50 | 21.40 | 1.57 |
| `U` | Trailer TV | 24.48 | 21.50 | 1.57 |
| `u` | Aisle Trailer TV | -1.95 | 10.50 | 3.14 |
| `v` | Front Trailer TV | 24.50 | 9.50 | 0.00 |
| `w` | Back Wall Trailer TV | -1.92 | 18.50 | 3.14 |
| `@` | Front Entrance | 11.50 | 3.45 | 1.57 |
| `$` | Concessions & terminal | 20.97 | 5.48 | -1.36 |
| `b` | Bargain Bin | 7.50 | 4.30 | -1.57 |
| `k` | Coke fridge | 24.50 | 4.30 | -1.57 |
| `j` | Snack shelf | 24.10 | 4.00 | 0.00 |
| `?` | Claw machine | 5.48 | 4.69 | -1.57 |
| `m` | Movie Deal | 15.50 | 3.37 | -1.57 |
| `g` | Games Deal | 18.50 | 3.38 | -1.57 |

## Fixtures (collision / hit boxes: x0, y0, x1, y1)

- `binBox`: [7.04, 2.06, 7.96, 2.94]
- `gBinBox`: [23.28, 2.07, 23.72, 2.5]
- `clawBox`: [5.08, 2.04, 5.92, 2.96]
- `comboBox`: [20.12, 3.18, 22.92, 3.82]
- `machineBox`: [20.32, 3.3, 20.74, 3.7]
- `regBox`: [21.3, 3.31, 21.68, 3.69]
- `termBox`: [22.16, 3.26, 22.8, 3.74]
- `ipodBox`: [21.86, 3.51, 21.98, 3.58]
- `ipodDock`: [21.83, 3.49, 22.01, 3.6]
- `spotBox`: [21.83, 3.285, 22.01, 3.425]
- `counterBox`: [20, 3.02, 23, 3.98]
- `AVBOX`: [11.34, 12.27, 11.86, 12.47]
- `concCounter`: [15.05, 2.08, 18.95, 2.56]
- `concRiser`: [15.3, 2.1, 17.12, 2.3]
- `slush`: [17.28, 2.2, 17.9, 2.5]
- `popBoxes`: [20.2, 3.24, 20.8, 3.78]; [21.2, 3.24, 21.8, 3.78]; [22.2, 3.24, 22.8, 3.78]
- Speakers: [[-3.55, 7.5], [26.55, 10.5], [-3.55, 21.5], [26.55, 21.5]]

## Distances from the front door (11.5, 3.45)

| place | straight | walking |
|---|---|---|
| Front Entrance | 0 | 0 |
| Movie Deal | 4 | 4 |
| Bargain Bin | 4.09 | 5 |
| Games Deal | 7 | 7 |
| Claw machine | 6.15 | 7.5 |
| History | 6.34 | 8.75 |
| Trakt | 6.36 | 9.25 |
| Concessions & terminal | 9.69 | 11.25 |
| Adventure | 8.87 | 11.75 |
| Sci-Fi | 8.89 | 12.25 |
| Letterboxd | 9.38 | 12.75 |
| Classics | 9.41 | 13.25 |
| Snack shelf | 12.61 | 13.75 |
| Coke fridge | 13.03 | 14 |
| TV Movies | 11.63 | 14.75 |
| Fantasy | 11.65 | 15.25 |
| TV Box Sets | 11.25 | 15.75 |
| Drama | 11.28 | 16.25 |
| Family | 12.95 | 16.75 |
| New Releases | 12.99 | 17.25 |
| Horror | 12.78 | 18.25 |
| Action | 13.53 | 18.75 |
| Romance | 15.45 | 18.75 |
| Mystery | 15.46 | 19.25 |
| Front Trailer TV | 14.34 | 19.25 |
| Reviews screen | 17.95 | 19.5 |
| Animation | 14.37 | 19.75 |
| 80s & 90s | 14.4 | 20.25 |
| Aisle Trailer TV | 15.19 | 20.75 |
| Crime | 15.57 | 21.75 |
| Comedy | 19.34 | 22.75 |
| Music & Musicals | 16.93 | 22.75 |
| Short Films | 19.35 | 23.25 |
| Thrillers | 16.95 | 23.25 |
| 2000s Hits | 16.25 | 23.25 |
| World Cinema | 20.54 | 26.75 |
| War | 19.14 | 26.75 |
| Westerns | 20.56 | 27.25 |
| Top Rated | 19.17 | 27.25 |
| Back Wall Trailer TV | 20.16 | 28.75 |
| Documentaries | 22.4 | 30.75 |
| Trailer TV | 22.23 | 31 |
| Quick Watch | 22.42 | 31.25 |

Full zone-to-zone matrix: `zone-distances.json`.

## Rendering notes for the next renderer

- All geometry is axis-aligned tiles, so a GPU version can ray-march this grid in a shader (a 2D map texture, one texel per tile) and shade walls from a texture atlas; the walkable mask in `shop-layout.json` (`walk`, 0.25-tile cells) matches the game's own collision.
- Props (counter, bins, claw machine, TVs, fridge) are boxes inside a tile or tile pair: use the box table above for their footprint.
- Shelves: 6 tiers per face (`TIERS` in `world.js`), cases the same size at any distance; Fire TV paints at most ~110 cases (`SHELLCAP`) at once.
