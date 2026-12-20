"""Explain existing held-out scores without choosing new model settings."""
import json

import numpy as np
from sklearn.metrics import average_precision_score as ap
from sklearn.inspection import permutation_importance

from analysis import ROOT, STATS, settings

OUT = ROOT / 'docs/data'
REPEATS = 20


def explain(data):
    rows = data['rows']
    x = np.array([r[6:12] for r in rows])
    y = np.array([r[5] for r in rows])
    g = np.array([r[4] for r in rows])
    models, _ = settings()
    assert list(models) == data['models'] and STATS == data['stats']
    importance = np.zeros((len(models), 6, 6))
    weights = []
    for gen in range(1, 7):
        test = g == gen
        for j, model in enumerate(models.values()):
            params = next(a['params'] for a in data['audit'] if a['gen'] == gen and a['model'] == j)
            features = x if j else x.sum(axis=1, keepdims=True)
            model.set_params(**params).fit(features[~test], y[~test])
            score = model.predict_proba(features[test])[:, 1]
            np.testing.assert_allclose(score, [r[12+j] for r in rows if r[4] == gen], atol=6e-9)
            if j == 1:
                scale, logit = model.steps[0][1], model.steps[1][1]
                weights.append(dict(mean=scale.mean_.tolist(), slope=(logit.coef_[0]/scale.scale_).tolist(),
                                    intercept=float(logit.intercept_[0])))
            if j:
                imp = permutation_importance(model, x[test], y[test], scoring='average_precision',
                                             n_repeats=REPEATS, random_state=2026+gen)
                importance[j,gen-1] = imp.importances_mean
            else:
                # Shuffle one component and recalculate the sum before scoring.
                for k in range(6):
                    rng = np.random.default_rng(2026+gen)
                    points = x[test, k]
                    scores = []
                    for _ in range(REPEATS):
                        changed = features[test, 0] - points + rng.permutation(points)
                        scores.append(ap(y[test], model.predict_proba(changed[:, None])[:, 1]))
                    importance[j,gen-1,k] = ap(y[test], score) - np.mean(scores)
    return dict(importance=importance.round(7).tolist(), weights=weights, repeats=REPEATS)


if __name__ == '__main__':
    data = json.loads((OUT/'data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
    result = explain(data)
    (OUT/'diagnostics.js').write_text('const DIAG='+json.dumps(result)+';\n', encoding='utf8')
    print(np.mean(result['importance'], axis=1).round(3))
