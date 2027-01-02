# Seattle Time Machine

Seattle on a still evening in May 1878, rebuilt from photographs, maps and prints as an open world to walk through, with a rule that carries the town from Dzidzilalich, the Duwamish village on the point in the summer of 1851, to 1903 and a magnifier on it that moves through the hours of the day. [Open the live site](https://bmander.github.io/seattle-1878/).

## Run the site

Use Node.js 22.12+ or 24 and Python 3.12+. The survey images are included. The tiles of the town are not: the third line bakes them into `public/coast/` in about three minutes.

```sh
npm ci
pip install -r requirements.txt
python3 -m seattle.town
npm run build
npm test
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open [the scene](http://127.0.0.1:3000/) or [Main Street at South Second](http://127.0.0.1:3000/?place=stable). Serve the contents of `dist/` to deploy the viewer. The location and comparison links in `docs/` use this local server. The external map layers need a network connection.

## Change the town

The Python in `seattle/` bakes the town of 1878 from the files in `data/` into `public/coast/`, which git ignores. The versions in `requirements.txt` give the same files byte for byte. Run every command from the root of the repository.

```sh
python3 -m seattle.town
npm run build
npm test
```

Bake again after pulling or switching to a branch that changes `seattle/` or `data/`. The build warns when a file there is newer than the bake. [Build and check](docs/development.md) says what else to run after which change.

## Where things are

| | |
|---|---|
| `src/` | the viewer, in Three.js. `mill/`, `piledriver/`, `lakeline/`, `express/`, `power/`, `lightworks/`, `firstmill/`, `exchange/`, `telegraph/`, `hotel/`, `studio/`, `courthouse/`, `school/`, `phonograph/`, `engines/` and the `machinery/` they share, `streetcars/` for the horse, cable and electric cars, `survey/` for photographs, fits and research, `precision/` for how precisely and how richly it is modelled, `later/` for the town after 1878, `pages/` for the study pages |
| `seattle/` | the Python. `town.py` is the bake, `ground.py` the ground and `pen.py` what the builders draw with. What else several parts share lies beside them |
| `seattle/builders/` | one module for each place or kind of thing in the town |
| `seattle/fits/` | measurements of buildings and cameras in the photographs |
| `seattle/maps/` | the Sanborn maps, Harris’s map, Glover’s and Koch’s views, and the streets |
| `seattle/studies/`, `seattle/tools/` | comparison pages, and the bakes of the distance, roads, sound and previews |
| `seattle/blender/` | scripts of the early Blender studies |
| `data/` | what people edit: the register, grades, buildings, houses, dates and the records of the later town. `orders/` holds bills of lumber that `seattle/orders.py` works out |
| `public/` | what the scene loads: scans, sounds, finished studies and, once baked, the tiles of the town |
| `test/` | the checks behind `npm test` |
| `docs/` | everything below |

## Read more

- [Exploring the scene](docs/walk.md): controls, the opening, the rule of years, views to share, photographs of a spot
- [Drive the engines](docs/engines.md) and [the street cars](docs/streetcars.md), [shunt the cars of any year](docs/rails.md), [work in Yesler’s mill](docs/mill.md) or [run the engine of his first one](docs/first-mill.md), of 1853, [drive piles for a wharf](docs/pile-driver.md) and be paid for them, [run the lake railway](docs/lake-line.md) as its owner, [take a passenger train to Smith Cove](docs/express.md), [climb the tower of the court house](docs/research/king-county-court-house.md) or [of the Central School](docs/research/central-school-1889.md#inside), [walk into the Hotel Denny](docs/research/hotel-denny.md) or [the gallery where Chief Seattle was photographed](docs/research/sammis-studio.md), [play the phonograph](docs/phonograph.md) under the roof of a tower and [look through the telescope](docs/phonograph.md#the-telescope) at its window, [light the neighborhood](docs/electric-light.md#run-the-station) from the first electric station, [tend the power house](docs/power-house.md) of the electric cars, and [work the switchboard](docs/telephone-exchange.md) of the first telephones, or take [the bicycle at Second and Cherry](docs/telegraph.md), which is there in every year, and carry telegrams on it in 1887
- [The electric light](docs/electric-light.md): the first station, of 1886, and who had its lamps
- [A still evening on May 1, 1878](docs/sound.md): the sounds and where they come from
- [The town after 1878](docs/later-town.md), and [the form of its records](docs/ERAS.md)
- [Fit a building to photographs](docs/fitting.md)
- [Build, check, publish and extend](docs/development.md)
- [Evidence and uncertainties](docs/evidence.md), with cartography and dating
- [Model quality](docs/precision.md): how precise and how detailed the scene is, where, in which year, and what to work on next
- [Research by place](docs/research/README.md): what is known of each building and block, and from what

## License

The software is under the [MIT License](LICENSE). The data and the writing are given to the public domain with [CC0 1.0](LICENSE-CC0). Neither covers what others made: the old photographs and maps, some of the sounds, the terrain and the lines taken from OpenStreetMap. [Copyright and licenses](docs/copyright.md) says what is whose and on what terms. The site has it as [a page](https://seattletimemachine.com/copyright.html).
