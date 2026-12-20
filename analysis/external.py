"""Frozen I–VI models against new species from VII–IX. Run from the repo root."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import GridSearchCV, LeaveOneGroupOut

from analysis import ROOT, STATS, evaluate, refit_rule, settings

REV = 'b5b860c21d16c158c53cf5a26bc576fac17ea1e9'
SOURCE = f'https://raw.githubusercontent.com/PokeAPI/pokeapi/{REV}/data/v2/csv/'
DATA = ROOT / 'data'
SITE = ROOT / 'docs/data'


def prepare(folder):
    def read(name):
        return pd.read_csv((folder or SOURCE) + name + '.csv')

    species = read('pokemon_species').set_index('id')
    assert species.index.is_unique and set(species.index) == set(range(1, 1026))
    defaults = read('pokemon').query('is_default == 1').set_index('species_id')
    stats = read('pokemon_stats').pivot(index='pokemon_id', columns='stat_id', values='base_stat')
    assert read('stats').set_index('id').loc[1:6, 'identifier'].tolist() == [
        'hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed']
    assert defaults.index.is_unique
    data = species[['identifier','generation_id','is_legendary','is_mythical']].copy()
    data.columns = ['Name','Generation','Legendary','Mythical']
    data.index.name = '#'
    data['Form'] = defaults['identifier']
    data[STATS] = stats.loc[defaults.loc[data.index, 'id'], 1:6].to_numpy()
    assert not data.isna().any().any()
    data[STATS] = data[STATS].astype(int)
    DATA.mkdir(exist_ok=True)
    data.to_csv(DATA/'species.csv')


def train(df, labels):
    x, g = df[STATS].to_numpy(), df.Generation.to_numpy()
    assert set(g) == set(range(1, 7)) and df['#'].max() == 721
    models, grids = settings()
    fits = []
    for j, model in enumerate(models.values()):
        features = x if j else x.sum(axis=1, keepdims=True)
        search = GridSearchCV(model, grids[j], scoring='average_precision',
                              cv=LeaveOneGroupOut(), refit=refit_rule(model), error_score='raise')
        search.fit(features, labels, groups=g)
        fits.append(search)
    return fits


def training_cutoffs():
    """Exploratory rule. Use only earlier out-of-fold scores, breaking ties downward."""
    rows = json.loads((SITE/'data.js').read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';'))['rows']
    assert len(rows) == 800 and all(row[4] <= 6 for row in rows)
    y = np.array([r[5] for r in rows])
    thresholds = []
    for col in np.array([r[12:] for r in rows]).T:
        def f1(k):
            chosen = col >= k/100
            return 2*y[chosen].sum() / (y.sum()+chosen.sum())
        thresholds.append(max(range(1, 100), key=f1))
    return thresholds


def score(fits, test):
    x = test[STATS].to_numpy()
    scores = np.column_stack([fit.predict_proba(x if j else x.sum(axis=1, keepdims=True))[:, 1]
                              for j, fit in enumerate(fits)])
    y = test.Legendary.to_numpy()
    result = {}
    for gen in [0, 7, 8, 9]:
        mask = test.Generation.eq(gen).to_numpy() if gen else np.ones(len(test), dtype=bool)
        result[gen] = [evaluate(y[mask], col[mask]) for col in scores.T]
    return scores, result


if __name__ == '__main__':
    if '--prepare' in sys.argv:
        prepare('')
    old = pd.read_csv(ROOT/'Pokemon.csv')
    species = pd.read_csv(DATA/'species.csv').set_index('#')
    aligned = species.loc[old['#'], 'Legendary'].to_numpy()
    original = old.Legendary.astype(int).to_numpy()
    changed = sorted(map(int, old.loc[aligned != original, '#'].unique()))
    # Choose both sets of parameters before computing any external predictions.
    primary = train(old, original)
    sensitivity = train(old, aligned)
    thresholds = training_cutoffs()
    test = species.query('7 <= Generation <= 9').copy()
    assert len(test) == 304 and test.index.is_unique and set(test.index).isdisjoint(old['#'])
    scores, results = score(primary, test)
    alternative, aligned_results = score(sensitivity, test)
    for j, name in enumerate(settings()[0]):
        test[name] = scores[:, j]
        test[name+' (aligned)'] = alternative[:, j]
    test.to_csv(SITE/'predictions-vii-ix.csv')
    counts = {}
    y = test.Legendary.to_numpy()
    for gen in [0, 7, 8, 9]:
        mask = test.Generation.eq(gen).to_numpy() if gen else np.ones(len(test), dtype=bool)
        counts[gen] = []
        for col, threshold in zip(scores.T, thresholds, strict=True):
            picked = mask & (col >= threshold/100)
            counts[gen].append([int(y[picked].sum()), int((1-y[picked]).sum())])
    summary = dict(cutoffs=thresholds, exploratory=counts, metrics=results, aligned=aligned_results, changed=changed,
                   params=[s.best_params_ for s in primary],
                   alignedParams=[s.best_params_ for s in sensitivity], revision=REV)
    (SITE/'external.js').write_text('const EXTERNAL='+json.dumps(summary)+';\n', encoding='utf8')
    print('Saved external predictions and metrics')
