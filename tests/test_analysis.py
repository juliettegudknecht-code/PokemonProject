"""Run with python -m unittest after regenerating docs/data/data.js."""
import json
import unittest
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix, average_precision_score

ROOT = Path(__file__).resolve().parents[1]


class PredictionChecks(unittest.TestCase):
    def test_export(self):
        raw = pd.read_csv(ROOT / 'Pokemon.csv')
        data = json.loads((ROOT / 'docs/data/data.js').read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';'))
        rows = data['rows']
        self.assertEqual(len(rows), 800)
        self.assertEqual(len(data['audit']), 30)
        self.assertEqual(raw.groupby('#').Generation.nunique().max(), 1)
        self.assertEqual(len(set(r[1] for r in rows)), 800)
        np.testing.assert_array_equal([r[6:12] for r in rows], raw[data['stats']])
        np.testing.assert_array_equal([r[5] for r in rows], raw.Legendary)
        np.testing.assert_array_equal([r[4] for r in rows], raw.Generation)
        for gen in range(7):
            idx = (raw.Generation == gen) | (gen == 0)
            y = raw.Legendary[idx]
            for j, result in enumerate(data['metrics'][str(gen)]):
                p = np.array([r[12+j] for r in rows])[idx]
                self.assertTrue(((p >= 0) & (p <= 1)).all())
                self.assertEqual(confusion_matrix(y, p >= .5).ravel().tolist(), result['counts'])
                self.assertAlmostEqual(average_precision_score(y, p), result['ap'], places=4)

    def test_opening_comparison(self):
        raw = pd.read_csv(ROOT / 'Pokemon.csv').set_index('Name')
        pair = raw.loc[['Slaking', 'Kyogre']]
        self.assertEqual(pair.Total.tolist(), [670, 670])
        self.assertEqual(pair.Generation.tolist(), [3, 3])
        self.assertEqual(pair.Legendary.tolist(), [False, True])
        self.assertIn('Slaking and Kyogre', (ROOT / 'docs/index.html').read_text(encoding='utf8'))

    def test_extended_results(self):
        def data(path):
            return json.loads((ROOT/'docs/data'/path).read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';'))
        extra, base = data('extra.js'), data('data.js')
        raw = pd.read_csv(ROOT/'Pokemon.csv')
        self.assertEqual([d['gen'] for d in extra['forward']], [3, 4, 5, 6])
        for d in extra['forward']:
            labels = raw.loc[raw.Generation == d['gen'], 'Legendary']
            self.assertEqual((d['n'], d['positives']), (len(labels), labels.sum()))
            self.assertEqual(len(d['scores']), 5)
            self.assertTrue(all(0 <= v <= 1 for v in d['scores']))
        metrics = base['metrics']['0']
        for j, (point, low, high) in enumerate(extra['differences'], 1):
            self.assertAlmostEqual(point, metrics[j]['ap'] - metrics[0]['ap'], places=4)
            self.assertLess(low, high)
