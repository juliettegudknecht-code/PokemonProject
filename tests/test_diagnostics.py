import json
import unittest
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parents[1]/'docs/data'


def read(name):
    return json.loads((DATA/name).read_text(encoding='utf8').split('=', 1)[1].strip().rstrip(';'))


class Diagnostics(unittest.TestCase):
    def test_explanations(self):
        frames = read('diagnostics.js')['weights']
        self.assertEqual(len(frames), 6)
        for row in read('data.js')['rows']:
            w = frames[row[4]-1]
            z = w['intercept'] + (np.array(row[6:12])-w['mean']) @ w['slope']
            self.assertAlmostEqual(1/(1+np.exp(-z)), row[13], delta=6e-9)

    def test_importance(self):
        data = read('diagnostics.js')
        drops = np.array(data['importance'])
        self.assertEqual(drops.shape, (7, 6, 6))
        self.assertTrue((np.abs(drops) <= 1).all())
        self.assertEqual(data['repeats'], 20)
        self.assertEqual(drops.mean(axis=1).argmax(axis=1).tolist(), [3, 3, 3, 3, 5, 5, 3])
