# What makes a Pokémon Legendary?

[Open the interactive analysis](https://juliettegudknecht-code.github.io/PokemonProject/) · [Original class notebook](JulietteGudknecht_final_project.ipynb) · [Original write-up](ORIGINAL.md)

I started this project in my Python for Data Science class. My original question was whether I could predict Legendary status from Pokémon stats. For this version I wanted to know how well those predictions hold up when the model has never seen an entire generation.

Slaking and Mewtwo each have 680 base stat points. Compare them on the site, adjust the cutoff, filter model errors and export the predictions. My party keeps six favorites in local browser storage. The analysis runs in Python and the website displays its saved results.

## Results

Across 800 entries, only 65 carry the Legendary label. Predicting the majority class always gives 91.9% accuracy and zero recall. I used average precision (AP) to evaluate the ranking, then looked at how many Legendaries each model found at a cutoff of 0.50.

| Model | Pooled AP | Found out of 65 | False positives |
| --- | ---: | ---: | ---: |
| Logistic regression on total alone | 0.665 | 27 | 5 |
| Logistic regression on six stats | 0.725 | 19 | 2 |
| Nearest neighbors | 0.729 | 23 | 7 |
| Decision tree | 0.542 | 41 | 28 |
| Random forest | 0.693 | 26 | 10 |

The tree caught more Legendaries and also had the most false positives. The two highest AP values are close. I would not read this as evidence of a statistically reliable winner.

## Validation

Each outer fold tests one generation. Five inner folds select settings by mean AP using only the other generations. All forms with the same Pokédex number stay together. Scaling is fit inside the training pipeline. The six features are HP, Attack, Defense, Special Attack, Special Defense and Speed. The total appears only in the benchmark. The updated model set replaces XGBoost with a random forest.

Scores are uncalibrated and pooled across different fits. Each row receives equal weight, so species with more forms contribute more. Related species can still cross generations. With only six generations, the results describe this file and are not a forecast of future releases. Choosing a cutoff after viewing these results is exploratory. Original notebook results use a different evaluation design.

## Reproduce

Use Python 3.12 in a fresh virtual environment.

```sh
python -m pip install -r requirements.txt
python analysis.py
python -m unittest
python -m http.server 8000 --directory docs
```

Open http://localhost:8000. The build reads the existing Pokemon.csv and writes docs/data.js. No Python server is needed on GitHub Pages. Publish main from /docs.

## Sources

[Pokémon with stats](https://www.kaggle.com/datasets/abcsds/pokemon) by abcsds, original CSV included in the class project. Display names are cleaned for readability. Labels remain as supplied. Illustrations load from [PokéAPI sprites](https://github.com/PokeAPI/sprites) by species number, including for alternate forms. Independent fan analysis by Juliette Gudknecht. Pokémon and associated artwork belong to their respective owners.
