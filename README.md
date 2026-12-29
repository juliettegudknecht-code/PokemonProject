# Predicting Legendary Pokémon with machine learning

[Live analysis](https://juliettegudknecht-code.github.io/PokemonProject/) · [Model mistakes](https://juliettegudknecht-code.github.io/PokemonProject/#fooled) · [Methods](analysis/README.md) · [Original notebook](JulietteGudknecht_final_project.ipynb)

I first analyzed Pokémon for a Python class in 2022. Four years later, I still love stats and Pokémon, so I revisited the project for fun. I wanted to see how well seven models could identify Legendaries from base stats alone.

## Data and approach

The [original dataset](Pokemon.csv) has 800 entries for 721 species from Generations I–VI. Only 65 entries are Legendary. For each test I held back one generation, chose model settings using the other five and scored the Pokémon I’d left out. That kept different forms of the same species together.

## Results

Nearest neighbors and six-stat logistic regression were nearly tied on average precision (AP), which measures how well the models ranked Legendaries. When I gave each species equal weight, the order flipped. I wouldn’t call either one a clear winner.

The counts below use a 50% cutoff across all six test generations.

| Model | Pooled AP | Found out of 65 | False positives |
| --- | ---: | ---: | ---: |
| Logistic regression on total alone | 0.665 | 27 | 5 |
| Logistic regression on six stats | 0.725 | 19 | 2 |
| Nearest neighbors | 0.729 | 23 | 7 |
| Decision tree | 0.566 | 41 | 26 |
| Random forest | 0.700 | 20 | 4 |
| XGBoost | 0.683 | 33 | 17 |
| Gaussian NB | 0.681 | 49 | 39 |

If I wanted a short list of likely Legendaries, I’d use logistic regression with all six stats. It got 19 of its 21 picks right. The decision tree found more than twice as many Legendaries, but I’d have to sort through 26 false alarms.

## Explore the analysis

- [Compare two Pokémon](https://juliettegudknecht-code.github.io/PokemonProject/#compare). Slaking and Kyogre both have 670 points. Only Kyogre is Legendary.
- [Change the cutoff](https://juliettegudknecht-code.github.io/PokemonProject/#models) to see how many false alarms come with each model’s picks.
- [Inspect the mistakes](https://juliettegudknecht-code.github.io/PokemonProject/#fooled). Only XGBoost and Gaussian NB identified Articuno at 50%. Select a Pokémon to see the votes.
- [Filter and download predictions](https://juliettegudknecht-code.github.io/PokemonProject/#explore) by model, type, generation or outcome.

## Project files

| File or folder | Purpose |
| --- | --- |
| [Original write-up](ORIGINAL.md) and [2022 notebook](JulietteGudknecht_final_project.ipynb) | Coursework and original analysis |
| [analysis](analysis/README.md) | Model fitting, validation, interpretation and limitations |
| [docs](docs) | GitHub Pages site and [generated results](docs/data) |
| [tests](tests) | Python and JavaScript checks run by [GitHub Actions](.github/workflows/checks.yml) |

## Run the analysis

From the repository root, run these commands in a fresh Python 3.12 virtual environment.

```sh
python -m pip install -r requirements.txt
python analysis/analysis.py
python analysis/extensions.py
python analysis/robustness.py
python analysis/diagnostics.py
python analysis/export_reader.py
python -m unittest
python -m http.server 8000 --directory docs
```

Run `node tests/notes.js` with Node 22 to check the interactive results.

For the [before and after comparison](analysis/compare_trees.py), run `python analysis/compare_trees.py` in a full Git clone. You can also pass a folder containing the earlier `data.js` and `extra.js` as the first argument.

Open http://localhost:8000. The scripts read `Pokemon.csv` and rebuild the five files in [docs/data](docs/data). GitHub Pages serves [docs](docs) directly from `main`.

## Sources

[Pokémon with stats](https://www.kaggle.com/datasets/abcsds/pokemon) by abcsds, original CSV included in the class project. Display names are cleaned for readability. Labels remain as supplied. All 721 species illustrations are stored in docs/assets so the site works offline. To rebuild docs/assets/dex, run `python analysis/bundle_art.py path/to/sprites` with Pillow and rsvg-convert. Illustrations come from [PokéAPI sprites](https://github.com/PokeAPI/sprites) by species number, including for alternate forms. Independent fan analysis by Juliette Gudknecht. Pokémon and associated artwork belong to their respective owners.

The [Pika Pika voice clip](https://www.myinstants.com/media/sounds/pikachu-pika-pika.mp3) is from Myinstants, adjusted for volume.
