"""Compare weighting choices using fixed, out-of-fold predictions."""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score as ap

ROOT = Path(__file__).resolve().parents[1]


def summarize(data):
    rows = data['rows']
    ids, generation, y = (np.array([r[i] for r in rows]) for i in (0, 4, 5))
    _, inverse, counts = np.unique(ids, return_inverse=True, return_counts=True)
    weights = 1 / counts[inverse]
    scores = np.array([r[12:] for r in rows]).T
    totals = np.array([sum(r[6:12]) for r in rows])
    groups = np.unique(generation)
    result = []
    for label, score in zip([*data['models'], 'Raw stat total'], [*scores, totals], strict=True):
        by_gen = []
        for g in groups:
            mask = generation == g
            by_gen.append(ap(y[mask], score[mask]))
        result.append(dict(model=label, pooled=round(float(ap(y, score)), 6),
                           generation=round(float(np.mean(by_gen)), 6),
                           species=round(float(ap(y, score, sample_weight=weights)), 6)))
    return result


if __name__ == '__main__':
    out = ROOT / 'docs/data'
    data = json.loads((out/'data.js').read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';'))
    df = pd.read_csv(ROOT / 'Pokemon.csv')
    assert df.groupby('#').Legendary.nunique().max() == 1
    assert df[['#', 'Generation', 'Legendary']].astype(int).values.tolist() == [
        [r[0], r[4], r[5]] for r in data['rows']]
    results = summarize(data)
    (out/'robustness.js').write_text('const ROBUSTNESS=' + json.dumps(results) + ';\n', encoding='utf8')
