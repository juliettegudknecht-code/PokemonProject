# Analysis notes

[Project overview](../README.md) · [Interactive results](https://juliettegudknecht-code.github.io/PokemonProject/#results)

## 2022 vs. 2026

My original notebook randomly set aside 25% of the rows. This time I tested whole generations, keeping alternate forms together. The two designs answer different questions, so I wouldn’t compare their accuracy directly. In a separate exploratory check on newer generations, the five models in the earlier comparison had lower average precision. The interactive analysis here covers Generations I–VI.

## Validation

Each outer fold tests one generation. Five inner folds select settings by mean AP using only the other generations. All forms with the same Pokédex number stay together. Scaling is fit inside the training pipeline. The six features are HP, Attack, Defense, Special Attack, Special Defense and Speed. The total appears only in the benchmark. The expanded comparison includes random forest, XGBoost and Gaussian Naive Bayes.

Scores are uncalibrated and pooled across different fits. In the main pooled analysis each row receives equal weight, so species with more forms contribute more. Related species can still cross generations. With only six generations, the results describe this file and are not a forecast of future releases. Choosing a cutoff after viewing these results is exploratory. Original notebook results use a different evaluation design.

## Alternate forms and model rankings

The file has 65 Legendary entries but only 46 distinct Legendary Pokémon. I [rescored the same predictions](robustness.py) three ways. Pooled AP gives every entry equal weight. Mean AP gives each held-out generation equal weight after scoring it separately. Species-weighted AP gives each form a weight of 1 divided by its species’ number of forms. Training still uses all forms.

| Ranking | Pooled AP | Mean AP by generation | Species-weighted AP |
| --- | ---: | ---: | ---: |
| Total only | .665 | .723 | .678 |
| Logistic regression | .725 | .741 | .737 |
| Nearest neighbors | .729 | .785 | .729 |
| Decision tree | .566 | .580 | .530 |
| Random forest | .700 | .741 | .700 |
| XGBoost | .683 | .752 | .676 |
| Gaussian NB | .681 | .726 | .689 |
| Raw stat total, no fitting | .690 | .723 | .707 |

Nearest neighbors led on pooled AP by 0.36 percentage points. Giving each species equal weight put logistic regression ahead by 0.78 points. For comparisons across generations, I prefer the mean of the six APs because it avoids ranking scores from separate fits against one another. You can see the effect in the two total-based rankings. They agree within every generation but differ when pooled.

## Predicting the next generation

[Interactive results](https://juliettegudknecht-code.github.io/PokemonProject/#results) · [Python source](extensions.py)

For the first round, I trained on Generation I, chose settings using Generation II, then refit on both to predict Generation III. I repeated that process through Generation VI, always tuning on earlier generations. I used the file’s species generations, which may predate the release of alternate forms. Later forms can therefore appear in earlier training groups. This is a species-generation test, not a reconstruction of the data available at each release.

| Test generation | Legendary / total | Total only AP | Logistic AP | Neighbors AP | Tree AP | Forest AP | XGBoost AP | Gaussian NB AP |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| III | 18 / 160 | .702 | .758 | .762 | .341 | .722 | .669 | .656 |
| IV | 13 / 121 | .734 | .819 | .830 | .366 | .742 | .708 | .752 |
| V | 15 / 165 | .800 | .771 | .715 | .414 | .755 | .746 | .793 |
| VI | 8 / 82 | .944 | .932 | .895 | .688 | .947 | .904 | .942 |

## Bootstrap intervals

For the six-generation comparison, I wanted to see how much the AP differences depended on which Pokémon were in the sample. I sampled Pokédex numbers with replacement within generation 2,000 times, keeping all forms together and using the same sample for all five models. Logistic regression with six stats gained 6.0 AP points over the total alone. The 95% percentile interval runs from −1.6 to +14.1 points. This measures sensitivity to the observed sample with predictions held fixed. It does not capture retraining variation or uncertainty across future generations.

## Pruning the trees

I went back to the two models with the biggest gaps between training and test scores. My first attempt capped the decision tree at seven leaves. The gap narrowed, but mean test AP fell from .578 to .483. That was too much of a tradeoff.

For the final tree I used cost-complexity pruning. Within two percentage points of the best mean inner validation AP, I favored a higher pruning penalty, then larger leaves, then a shallower depth limit. Two points is a tuning choice. The forest still has 150 trees. Each draws 80% of the training set with replacement, grows at most three or four levels deep and needs at least 8 or 14 observations per leaf, depending on the inner validation scores.

| Model | Mean training AP | Mean test AP | Gap in points | Mean forward AP |
| --- | ---: | ---: | ---: | ---: |
| Decision tree, original | .783 | .578 | 20.5 | .410 |
| Decision tree, pruned | .754 | .580 | 17.4 | .452 |
| Random forest, original | .917 | .741 | 17.5 | .765 |
| Random forest, smaller trees | .841 | .741 | 9.9 | .792 |

The gaps shrank mainly because training scores fell. Mean test AP barely changed across the six holdouts. The averages hide some big swings. The pruned tree gained 11.0 points on Generation III and lost 10.3 on V. The forward column averages the four later-generation tests below.

At a 50% cutoff, the forest made six fewer false positive predictions (10 to 4) and missed six more Legendaries (26 found before, 20 now). The single tree still found 41 and reduced false positives from 28 to 26.

I tried these changes after seeing the [previous results](https://github.com/juliettegudknecht-code/PokemonProject/tree/99429bee927d36cb04e7c80c707d41cbd032cef4). The inner folds select settings for each fit, but I reused the same six generations to compare approaches. I’d need fresh data to confirm an improvement.

## Pokémon that fooled my models

[See the votes and explore the mistakes](https://juliettegudknecht-code.github.io/PokemonProject/#fooled)

At the 50% cutoff, five models missed Articuno and all seven picked Mega Garchomp. Nearest neighbors had the highest average precision by a small margin. Gaussian NB found the most Legendaries, but it also made the most false alarms.

I wanted to know which stats the models leaned on. I [shuffled one stat at a time](diagnostics.py) inside each test generation, repeated that 20 times and averaged the drop in average precision. Special Attack had the biggest average effect for five models. The forest and XGBoost relied most on Speed. Shuffling changes which stats go together, so this measures model behavior and can create unusual combinations.

The score explanation for an individual Pokémon uses the largest absolute contribution to the logistic model’s log odds relative to its training averages. The precision-recall curve keeps tied scores together. The calibration plot groups predictions into five score ranges and compares average scores with the share actually labeled Legendary. Its Brier score is the average squared difference between score and label.
