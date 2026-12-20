"""Run after editing analysis.py or the source notebook to refresh the offline reader."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root / 'analysis/analysis.py').read_text()
sections = [
    ('Imports and stats', 'I used the six base stats for each Pokémon.', '"""Rebuild'),
    ('Names and scoring', 'I cleaned up the names and counted the hits, misses and false alarms.', 'def display('),
    ('Seven models', 'These are the models and settings I tried.', 'def settings('),
    ('Tree selection', 'When two trees scored about the same, I picked the simpler one.', 'def select_pruned_tree('),
    ('Training and testing', 'I left one generation out at a time. Its Pokémon only came in for the final test.', 'def build('),
    ('Saved results', 'This is where I saved the predictions for the site.', "if __name__ =="),
]
starts = [source.index(marker) for _, _, marker in sections] + [len(source)]
current = [[title, note, source[starts[i]:starts[i+1]]] for i, (title,note,_) in enumerate(sections)]
original = json.loads((root / 'JulietteGudknecht_final_project.ipynb').read_text())
archive = []
heading = 'Setup'
for cell in original['cells']:
    body = ''.join(cell['source'])
    if cell['cell_type'] == 'markdown' and body.startswith('#'):
        heading = body.splitlines()[0].lstrip('# ').strip()
    if cell['cell_type'] == 'code' and body.strip():
        if 'data_path =' in body:
            body = '\n'.join("data_path = 'Pokemon.csv'" if line.startswith('data_path =') else line for line in body.splitlines())
        archive.append([heading, '', body])
        heading = ''
payload = json.dumps([current, archive], ensure_ascii=False)
(root / 'docs/data/code.js').write_text('const notebookCells = ' + payload + ';\n')
