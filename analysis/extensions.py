"""Forward validation and paired conditional uncertainty for the original scores."""
import json

import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score as ap
from sklearn.model_selection import GridSearchCV

from analysis import ROOT, STATS, settings, refit_rule


def forward(df):
    models, grids = settings()
    x = df[STATS].to_numpy()
    y = df.Legendary.astype(int).to_numpy()
    g = df.Generation.to_numpy()
    results = []
    for target in range(3, 7):
        train = g < target
        test = g == target
        assert set(df.loc[train, '#']).isdisjoint(df.loc[test, '#'])
        earlier = g[train]
        folds = [(np.flatnonzero(earlier < k), np.flatnonzero(earlier == k))
                 for k in range(2, target)]
        scores = []
        for i, model in enumerate(models.values()):
            features = x if i else x.sum(axis=1, keepdims=True)
            search = GridSearchCV(model, grids[i], cv=folds,
                                  scoring='average_precision', refit=refit_rule(model), error_score='raise')
            search.fit(features[train], y[train])
            pred = search.predict_proba(features[test])[:, 1]
            scores.append(round(float(ap(y[test], pred)), 6))
        results.append(dict(gen=target, n=int(test.sum()), positives=int(y[test].sum()), scores=scores))
    return results


def paired(rows, repeats=2000):
    # Same resampled Pokédex numbers for every model. Hold fitted scores fixed.
    ids, group, y = (np.array([r[i] for r in rows]) for i in (0, 4, 5))
    pred = np.array([r[12:] for r in rows])
    rng = np.random.default_rng(2022)
    strata = [np.unique(ids[group == g]) for g in np.unique(group)]
    boot = np.empty((repeats, pred.shape[1]))
    for j in range(repeats):
        sampled = np.concatenate([rng.choice(s, len(s), replace=True) for s in strata])
        weights = np.bincount(sampled, minlength=ids.max()+1)[ids]
        boot[j] = [ap(y, col, sample_weight=weights) for col in pred.T]
    base = np.array([ap(y, col) for col in pred.T])
    intervals = np.quantile(boot[:, 1:] - boot[:, :1], [.025, .975], axis=0)
    return np.column_stack([base[1:]-base[0], intervals.T]).round(6).tolist()


if __name__ == '__main__':
    df = pd.read_csv(ROOT / 'Pokemon.csv')
    rows = json.loads((ROOT/'docs/data/data.js').read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';'))['rows']
    assert df['#'].tolist() == [r[0] for r in rows]
    results = dict(forward=forward(df), differences=paired(rows))
    print(results)
    (ROOT/'docs/data/extra.js').write_text('const EXTRA='+json.dumps(results)+';\n', encoding='utf8')
