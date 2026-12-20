# Predicting Legendary Pokémon

[Open the interactive analysis](https://juliettegudknecht-code.github.io/PokemonProject/) · [Original 2022 notebook](JulietteGudknecht_final_project.ipynb) · [Original write-up](ORIGINAL.md)

I first analyzed Pokémon stats for my Python for Data Science class in 2022. In 2026, I picked it back up as a side project for fun. This time, I tested how well the models recognized Legendary Pokémon from a generation they had never seen.

Slaking and Kyogre each have 670 base stat points. Compare them on the site, adjust the cutoff, filter model errors and export the predictions. My party keeps six favorites in local browser storage. The analysis runs in Python and the website displays its saved results.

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

## Additional analysis

[Interactive results](https://juliettegudknecht-code.github.io/PokemonProject/#results) · [Python source](extensions.py)

I trained on earlier generations and tested on the next one. All tuning splits respect that ordering. The first test uses I to tune on II and then refits on I and II to predict III. I used the file’s species generations, which may predate the release of alternate forms.

| Test generation | Legendary / total | Total only AP | Logistic AP | Neighbors AP | Tree AP | Forest AP |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| III | 18 / 160 | .702 | .758 | .762 | .178 | .706 |
| IV | 13 / 121 | .734 | .819 | .830 | .366 | .723 |
| V | 15 / 165 | .800 | .771 | .715 | .416 | .707 |
| VI | 8 / 82 | .944 | .932 | .895 | .682 | .924 |

I also compared the original pooled predictions with a paired bootstrap. I sampled Pokédex numbers with replacement within generation 2,000 times, keeping all forms together and using the same sample for all five models. Logistic regression with six stats gained 6.0 AP points over the total alone. The 95% percentile interval runs from −1.6 to +14.1 points. This measures sensitivity to the observed sample with predictions held fixed. It does not capture retraining variation or uncertainty across future generations.

## Validation

Each outer fold tests one generation. Five inner folds select settings by mean AP using only the other generations. All forms with the same Pokédex number stay together. Scaling is fit inside the training pipeline. The six features are HP, Attack, Defense, Special Attack, Special Defense and Speed. The total appears only in the benchmark. The updated model set replaces XGBoost with a random forest.

Scores are uncalibrated and pooled across different fits. Each row receives equal weight, so species with more forms contribute more. Related species can still cross generations. With only six generations, the results describe this file and are not a forecast of future releases. Choosing a cutoff after viewing these results is exploratory. Original notebook results use a different evaluation design.

## Reproduce

Use Python 3.12 in a fresh virtual environment.

```sh
python -m pip install -r requirements.txt
python analysis.py
python extensions.py
python -m unittest
python -m http.server 8000 --directory docs
```

Open http://localhost:8000. The build reads the existing Pokemon.csv and writes docs/data.js and docs/extra.js. No Python server is needed on GitHub Pages. Publish main from /docs.

## Sources

[Pokémon with stats](https://www.kaggle.com/datasets/abcsds/pokemon) by abcsds, original CSV included in the class project. Display names are cleaned for readability. Labels remain as supplied. Illustrations load from [PokéAPI sprites](https://github.com/PokeAPI/sprites) by species number, including for alternate forms. Independent fan analysis by Juliette Gudknecht. Pokémon and associated artwork belong to their respective owners.
