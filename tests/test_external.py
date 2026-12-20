import json
import unittest
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, confusion_matrix, roc_auc_score

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'docs/data'


class NewSpecies(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.test_set = pd.read_csv(OUT/'predictions-vii-ix.csv', float_precision='round_trip')
        cls.audit = json.loads((OUT/'external.js').read_text().split('=', 1)[1].strip().rstrip(';'))

    def test_holdout(self):
        old = pd.read_csv(ROOT/'Pokemon.csv')
        new = self.test_set
        self.assertTrue(set(old['#']).isdisjoint(new['#']))
        self.assertEqual(new['#'].tolist(), list(range(722, 1026)))
        self.assertEqual(new.groupby('Generation').size().tolist(), [88, 96, 120])
        self.assertEqual(new.groupby('Generation').Legendary.sum().tolist(), [11, 11, 11])
        species = pd.read_csv(ROOT/'data/species.csv')
        pd.testing.assert_frame_equal(new[species.columns], species.iloc[721:].reset_index(drop=True))
        prior = old.groupby('#').Legendary.first()
        mismatch = species.set_index('#').loc[prior.index, 'Legendary'] != prior
        self.assertEqual(prior.index[mismatch].tolist(), self.audit['changed'])
        self.assertEqual(len(self.audit['changed']), 10)

    def test_results(self):
        for gen in [0, 7, 8, 9]:
            df = self.test_set
            if gen:
                df = df[df.Generation == gen]
            y = df.Legendary
            for offset, key in enumerate(['metrics', 'aligned']):
                for j, result in enumerate(self.audit[key][str(gen)]):
                    scores = df.iloc[:, 12+2*j+offset]
                    self.assertTrue(scores.between(0, 1).all())
                    self.assertEqual(confusion_matrix(y, scores >= .5).ravel().tolist(), result['counts'])
                    self.assertAlmostEqual(average_precision_score(y, scores), result['ap'], delta=.0000051)
                    self.assertAlmostEqual(roc_auc_score(y, scores), result['auc'], delta=.0000051)
                    if not offset:
                        picked = scores >= self.audit['cutoffs'][j]/100
                        self.assertEqual([int(y[picked].sum()), int((1-y[picked]).sum())],
                                         self.audit['exploratory'][str(gen)][j])

    def test_example(self):
        scores = self.test_set.set_index('Name').iloc[:, 11::2]
        self.assertTrue((scores.loc['cosmog'] < .5).all())
        self.assertTrue((scores.loc['lunala'] >= .5).all())
        self.assertEqual(self.audit['metrics']['0'][1]['counts'], [271, 0, 26, 7])
