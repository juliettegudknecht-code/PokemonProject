"""Rebuild the public, static dataset from the original class project."""
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score, confusion_matrix
from sklearn.model_selection import LeaveOneGroupOut, GridSearchCV
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier
from sklearn.naive_bayes import GaussianNB
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[1]
STATS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed']


def display(name):
    name = re.sub(r'^(.+?)(Mega |Primal |Black |White |Normal |Attack |Defense |Speed |Plant |Sandy |Trash |Altered |Origin |Land |Sky |Standard |Zen |Incarnate |Therian |Ordinary |Resolute |Aria |Pirouette |Blade |Shield |Average |Small |Large |Super |Hoopa )', r'\1 · \2', name)
    return re.sub(r'^(.+?) · (Mega |Primal |Black |White |Hoopa )\1(.*)$', r'\2\1\3', name).replace('Hoopa · Hoopa ', 'Hoopa ')


def evaluate(y, scores):
    tn, fp, fn, tp = confusion_matrix(y, scores >= .5, labels=[0, 1]).ravel()
    return dict(ap=round(float(average_precision_score(y, scores)), 5),
                auc=round(float(roc_auc_score(y, scores)), 5),
                counts=[int(v) for v in (tn, fp, fn, tp)])


def settings():
    models = {
        'Total only': make_pipeline(StandardScaler(), LogisticRegression()),
        'Logistic regression': make_pipeline(StandardScaler(), LogisticRegression()),
        'Nearest neighbors': make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=9)),
        'Decision tree': DecisionTreeClassifier(random_state=42),
        'Random forest': RandomForestClassifier(n_estimators=150, max_samples=.8, random_state=42),
        'XGBoost': XGBClassifier(n_estimators=80, learning_rate=.08, n_jobs=1, random_state=42),
        'Gaussian NB': GaussianNB()
    }
    grids = [
        {'logisticregression__C': [.1, 1, 10]},
        {'logisticregression__C': [.01, .1, 1, 10]},
        {'kneighborsclassifier__n_neighbors': [5, 11, 23, 41]},
        {'max_depth': [4, 6], 'min_samples_leaf': [5, 15], 'ccp_alpha': [.001, .003, .006]},
        {'max_depth': [3, 4], 'min_samples_leaf': [8, 14]},
        {'max_depth': [2, 3], 'min_child_weight': [1, 5]},
        {'var_smoothing': [1e-9, .01, .1]}
    ]
    return models, grids


def select_pruned_tree(results):
    """Prefer more pruning within two AP points of the best inner score."""
    scores = results['mean_test_score']
    eligible = np.flatnonzero(scores >= scores.max() - .02)
    def preference(i):
        p = results['params'][i]
        return p['ccp_alpha'], p['min_samples_leaf'], -p['max_depth']
    return int(max(eligible, key=preference))


def refit_rule(model):
    return select_pruned_tree if isinstance(model, DecisionTreeClassifier) else True


def build():
    df = pd.read_csv(ROOT / 'Pokemon.csv').fillna({'Type 2': ''})
    assert len(df) == 800 and df['#'].nunique() == 721
    assert df.groupby('#').Generation.nunique().max() == 1
    assert df[STATS].sum(axis=1).equals(df.Total)
    x, y, groups = df[STATS].to_numpy(), df.Legendary.astype(int).to_numpy(), df.Generation.to_numpy()
    models, grids = settings()
    out = np.full((len(df), len(models)), np.nan)
    audit = []
    for train, test in LeaveOneGroupOut().split(x, y, groups):
        assert not set(df.iloc[train]['#']) & set(df.iloc[test]['#'])
        for j, model in enumerate(models.values()):
            inputs = x if j else x.sum(axis=1, keepdims=True)
            # Hyperparameters selected using only the five training generations.
            search = GridSearchCV(model, grids[j], scoring='average_precision',
                                  cv=LeaveOneGroupOut(), refit=refit_rule(model), error_score='raise')
            search.fit(inputs[train], y[train], groups=groups[train])
            model = search.best_estimator_
            fit_score = model.predict_proba(inputs[train])[:, 1]
            audit.append(dict(gen=int(groups[test][0]), model=j, params=search.best_params_,
                              train=round(float(average_precision_score(y[train], fit_score)), 5),
                              inner=round(float(search.cv_results_['mean_test_score'][search.best_index_]), 5)))
            out[test, j] = model.predict_proba(inputs[test])[:, 1]
    assert np.isfinite(out).all() and ((out >= 0) & (out <= 1)).all()
    scores = {}
    for gen in range(7):
        mask = groups == gen if gen else np.ones(len(y), dtype=bool)
        scores[gen] = [evaluate(y[mask], s[mask]) for s in out.T]
    rows = []
    for i, row in df.iterrows():
        rows.append([int(row['#']), display(row.Name), row['Type 1'], row['Type 2'],
                     int(groups[i]), int(y[i]), *x[i].tolist(), *out[i].round(8).tolist()])
    assert len(set(r[1] for r in rows)) == len(rows)
    assert np.array_equal(out >= .5, out.round(8) >= .5)
    return dict(audit=audit, stats=STATS, models=list(models), metrics=scores, rows=rows)


if __name__ == '__main__':
    result = build()
    (ROOT / 'docs/data').mkdir(parents=True, exist_ok=True)
    (ROOT / 'docs/data' / 'data.js').write_text('const DATA=' + json.dumps(result, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(dict(zip(result['models'], result['metrics'][0])))
