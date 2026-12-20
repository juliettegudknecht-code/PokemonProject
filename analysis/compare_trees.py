"""Compare fitted trees with the previous public run, using identical folds."""
import json
import subprocess
import sys
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[1]
BASELINE = '99429bee927d36cb04e7c80c707d41cbd032cef4'


def load(filename, baseline=False):
    path = 'docs/data/' + filename
    if baseline and len(sys.argv) == 1:
        source = subprocess.check_output(['git', 'show', BASELINE + ':' + path],
                                         cwd=ROOT, encoding='utf8')
    else:
        file = Path(sys.argv[1]) / filename if baseline else ROOT / path
        source = file.read_text(encoding='utf8')
    return json.loads(source.split('=', 1)[1].strip().rstrip(';'))


def summarize(data, extra, j):
    train = mean(a['train'] for a in data['audit'] if a['model'] == j)
    folds = [data['metrics'][str(g)][j]['ap'] for g in range(1, 7)]
    test = mean(folds)
    pooled = data['metrics']['0'][j]
    _, fp, _, tp = pooled['counts']
    future = [f['scores'][j] for f in extra['forward']]
    return dict(train=train, test=test, gap=train-test, pooled=pooled['ap'],
                forward=mean(future), found=tp, false_positives=fp, folds=folds)


if __name__ == '__main__':
    old, new = load('data.js', True), load('data.js')
    before, after = load('extra.js', True), load('extra.js')
    assert old['models'] == new['models'][:len(old['models'])]
    # Includes IDs, generations, labels, stats and the three unchanged models.
    assert [r[:15] for r in old['rows']] == [r[:15] for r in new['rows']]
    for j in [3, 4]:
        print(new['models'][j])
        a, b = summarize(old, before, j), summarize(new, after, j)
        for key in a:
            if key != 'folds':
                print(f"{key:16} {a[key]:.5f} -> {b[key]:.5f} ({b[key]-a[key]:+.5f})")
        print('AP changes by generation:', [round(y-x, 5) for x, y in zip(a['folds'], b['folds'])])
