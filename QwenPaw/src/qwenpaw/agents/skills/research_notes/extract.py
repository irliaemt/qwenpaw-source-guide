import json
import re
import sys
from pathlib import Path

def search(topic, path):
    if path.suffix.lower() not in {'.md', '.txt'}:
        raise ValueError('TXT or Markdown required')
    query = re.sub(r'\W+', '', topic.casefold())
    if not query:
        return []
    keys = {query[i:i+2] for i in range(len(query)-1)}
    hits = []
    for n, line in enumerate(path.read_text(encoding='utf-8-sig').splitlines(), 1):
        text = line.casefold()
        score = 10 * (query in text) + sum(k in text for k in keys)
        if score:
            hits.append(dict(file=path.name, line=n, excerpt=line, score=score))
    return sorted(hits, key=lambda h: -h['score'])[:3]

if __name__ == '__main__':
    if len(sys.argv) < 3:
        raise SystemExit('python extract.py TOPIC FILE [FILE ...]')
    print(json.dumps([hit for f in sys.argv[2:] for hit in search(sys.argv[1], Path(f))], ensure_ascii=False))
