# LaserKit

Generator of models, boxes, lamps, puzzles and rulers for laser cutting. Adjust the settings, check the 3D preview built from the real parts, and export SVG or DXF sheets in real millimetres. The whole application is a single HTML file: no installation, no connection, nothing is uploaded.

### [Open LaserKit online](https://giacomopeli.github.io/laserkit/)

### [Download LaserKit-1.12.0.exe for Windows](https://github.com/giacomopeli/laserkit/releases/latest/download/LaserKit-1.12.0.exe)

To keep an offline copy for any system: [LaserKit-1.12.0.html](https://github.com/giacomopeli/laserkit/releases/latest/download/LaserKit-1.12.0.html). Earlier versions: [all releases](https://github.com/giacomopeli/laserkit/releases).

![T. rex skeleton made of 33 flat parts, with settings and automatic checks](docs/images/trex.png)

## Features

- **Slot-together models**: T. rex, Triceratops and Stegosaurus skeletons with a choice of poses, a sports car, a boxy 1980s city car and eight monuments (Eiffel Tower, Big Ben, Mole Antonelliana, Japanese pagoda, Arc de Triomphe, Parthenon, Colosseum, Tower of Pisa) with a choice of size and level of detail, made only of flat parts that slot into each other.
- **Boxes**: rectangular boxes with dividers and twelve kinds of lid (finger-jointed, slip-on, flush, book-style, sliding, pivoting, double doors, eyelet hinges, curved chest...), drawer cabinets, polygon, round, star, heart and letter shapes with finger, stave, flexible or stacked-ring walls, stackable bins, crossed-corner crates, display steps, trays with tilted walls, a box with a curved living-hinge back, houses with a lift-off roof, handled caddies, sloped consoles and book stands, dice towers, wall shelves, nested sets, lift-out trays, bottle cradles and plates with holes, and drawer dividers drawn on an editable plan.
- **Gridfinity baseplates**: 42 mm grids made of glued flat layers, sized in cells or to fit a drawer, with stepped openings checked against the bin foot, optional magnets, screws, half cells and hidden joints between tiles when the plate is larger than the machine. Gridfinity is an open system by Zack Freedman; this project is not affiliated with it.
- **Sliced solid**: load an STL or OBJ file and get a stack of numbered layers, each as tall as the material, ready to glue.
- **Layered pictures**: compose a scene on several layers of wood from a library of more than 350 shapes (trees, animals, landscapes, buildings, flowers, holidays, symbols) or start from a ready-made one. Pictures can also be Christmas baubles in nine shapes, with a cap and a ribbon hole. Your own images become silhouettes or multi-tone reliefs and stay in a personal library, which can be saved to a file.
- **Rulers**: straight rulers, set squares and protractors with an engraved scale in centimetres, millimetres, fractional or decimal inches, or metres to scale (1:50, 1:87...). Zero on the cut edge, after a margin or in the middle; long rulers can be divided into parts joined with dovetails.
- **Mandalas**: generated designs in seven styles, with adjustable symmetry, rings, detail and outline, cut as a single pierced part or stacked in 2 to 10 layers (carved, bowl or raised). The same design number always gives the same mandala.
- **Lamps**: five families of table and pendant lamps (radial fins, double shell, horizontal layers, pierced lantern, polyhedron) with adjustable profiles, waves and patterns, sized around the chosen lampholder and bulb, with a clearance check and a lit 3D preview. Electrical parts are not included: use certified ones and LED bulbs only.
- **Layered keychains**: a figure from the library or from your own image, a name in raised, cut or engraved letters, or both, on one to four layers with a ring that attaches itself. Several names give one keychain each.
- **Puzzles**: classic, hexagonal, circular, Celtic and Voronoi puzzles with four tab styles, frame, backing board, starter tabs and numbered pieces, with a 3D preview and exploded view. A drawing can become the outline of the puzzle, be engraved on it, or both. Projects can be saved and reopened, and one button looks for the best variant. The engine is the one of [Puzzlaser](https://github.com/giacomopeli/puzzlaser), and so is the project format.
- **Flexible hinges**: a sheet that bends to a chosen angle and radius, with six slit designs, a geometric check of the tightest radius and test strips for your material. The same designs can be used in the boxes that bend.

The assembly can be watched as an animation, one step at a time. A shopping list collects everything that has to be bought, and optional bridges hold the parts in the sheet while cutting.

Every work can be saved to a `.laserkit` file and reopened later or on another computer, with your images and 3D model inside; puzzles use the `.puzzlaser` format. In Chrome, Edge and the Windows program the file is then kept up to date automatically.

Includes kerf compensation, exploded view, parts numbering, nesting on one or more sheets, automatic checks (matching slots, overlaps, assembly order, balance) and printable assembly instructions, in English and Italian.

![Lamp with 24 radial slats](docs/images/lamp.png)

## Exported layers

| Colour | Layer | Operation |
|---|---|---|
| Orange | `DRAWING` | Image engraved on a puzzle, in fill mode |
| Black | `ENGRAVING` | Details and guide lines |
| Green | `NUMBERS` | Part numbers |
| Red | `INNER_CUT` | Holes |
| Blue | `OUTER_CUT` | Part outlines |

Before cutting, check that the imported size matches the one shown by LaserKit, and run a test on a scrap of the same material.

## Windows executable

The executable needs no installation and opens the application in a dedicated window, using Chrome or Edge. It is not digitally signed, so Windows may show a warning on first launch: choose *More info*, then *Run anyway*.

## Development

Requires Node.js; nothing to install.

```bash
npm run build   # rebuilds LaserKit.html
npm test        # geometry engine and browser tests
```

`windows/crea-exe.cmd` builds the Windows executable with the compiler included in Windows.

## Credits

The classic tab curve of the puzzles comes from [Draradech's jigsaw puzzle generator](https://github.com/Draradech/jigsaw), released under CC0.

## License

Copyright 2026 Giacomo Peli. Released under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE) for bundled software.
