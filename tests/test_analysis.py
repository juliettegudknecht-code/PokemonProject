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
        self.assertEqual(len(data['audit']), 6 * len(data['models']))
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
            self.assertEqual(len(d['scores']), len(base['models']))
            self.assertTrue(all(0 <= v <= 1 for v in d['scores']))
        metrics = base['metrics']['0']
        for j, (point, low, high) in enumerate(extra['differences'], 1):
            self.assertAlmostEqual(point, metrics[j]['ap'] - metrics[0]['ap'], places=4)
            self.assertLess(low, high)

    def test_weighting_and_ranking(self):
        from sklearn.metrics import roc_auc_score

        def read(name):
            source = (ROOT / 'docs/data' / name).read_text(encoding='utf8')
            return json.loads(source.split('=', 1)[1].strip().rstrip(';'))

        data, checks = read('data.js'), read('robustness.js')
        raw = pd.read_csv(ROOT / 'Pokemon.csv')
        labels = raw.Legendary
        weights = 1 / raw.groupby('#')['#'].transform('size')
        self.assertEqual(raw.groupby('#').Legendary.nunique().max(), 1)
        self.assertAlmostEqual(weights.sum(), 721)
        self.assertAlmostEqual(weights[labels].sum(), 46)
        self.assertEqual([c['model'] for c in checks], data['models'] + ['Raw stat total'])
        for j, check in enumerate(checks):
            scores = raw.Total if j == len(data['models']) else pd.Series([r[12+j] for r in data['rows']])
            by_gen = []
            for gen, group in raw.groupby('Generation'):
                idx = group.index
                by_gen.append(average_precision_score(labels[idx], scores[idx]))
                if j < len(data['models']):
                    expected = data['metrics'][str(gen)][j]['auc']
                    self.assertEqual(round(float(roc_auc_score(labels[idx], scores[idx])), 5), expected)
                if j == 0:
                    np.testing.assert_array_equal(scores[idx].rank(), raw.Total[idx].rank())
            self.assertAlmostEqual(np.mean(by_gen), check['generation'], places=6)
            self.assertAlmostEqual(average_precision_score(labels, scores), check['pooled'], places=6)
            # Independently compute weighted AP by grouping tied scores.
            ranked = pd.DataFrame({'positive': labels*weights, 'weight': weights})
            totals = ranked.groupby(scores, sort=True).sum().iloc[::-1]
            precision = totals.positive.cumsum() / totals.weight.cumsum()
            value = (precision * totals.positive).sum() / totals.positive.sum()
            self.assertAlmostEqual(value, check['species'], places=6)

    def test_fit_summary(self):
        data = json.loads((ROOT/'docs/data/data.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        for j, train, test in [(2, .786, .785), (3, .754, .580), (4, .841, .741)]:
            folds = [a for a in data['audit'] if a['model'] == j]
            self.assertEqual(sorted(a['gen'] for a in folds), list(range(1, 7)))
            self.assertAlmostEqual(np.mean([a['train'] for a in folds]), train, places=3)
            held_out = [data['metrics'][str(a['gen'])][j]['ap'] for a in folds]
            self.assertAlmostEqual(np.mean(held_out), test, places=3)

    def test_pruning_selection(self):
        from analysis.analysis import select_pruned_tree, settings, refit_rule
        models, grids = settings()
        self.assertIs(refit_rule(models['Decision tree']), select_pruned_tree)
        self.assertIs(refit_rule(models['Random forest']), True)
        self.assertEqual(models['Random forest'].max_samples, .8)
        self.assertEqual(max(grids[4]['max_depth']), 4)
        self.assertEqual(min(grids[4]['min_samples_leaf']), 8)
        # Strongest penalty is outside the tolerance. Among the eligible
        # candidates, break ties by penalty, larger leaves, then lower depth.
        results = dict(mean_test_score=np.array([.70, .69, .69, .69, .67]),
                       params=[dict(ccp_alpha=a, min_samples_leaf=n, max_depth=d)
                               for a, n, d in [(.001, 5, 4), (.003, 5, 4),
                                               (.003, 15, 6), (.003, 15, 4), (.006, 15, 4)]])
        self.assertEqual(select_pruned_tree(results), 3)
