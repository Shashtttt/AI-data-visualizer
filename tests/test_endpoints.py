import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import re
import json
from backend.app import app

client = app.test_client()

routes = {rule.rule for rule in app.url_map.iter_rules()}

for js_name in ['static/js/app.js', 'static/js/charts.js', 'static/js/predict.js']:
    try:
        with open(js_name, 'r', encoding='utf-8') as f:
            content = f.read()
        eps = set(re.findall(r'["\'](/api/[a-zA-Z0-9_\-/]+)', content))
        print(f"--- {js_name} ---")
        for ep in sorted(eps):
            # Strip trailing slash or match
            matched = any(ep == r or r.startswith(ep) or ep.startswith(r.split('<')[0]) for r in routes)
            print(f"  {ep}: {'MATCH' if matched else 'MISSING'}")
    except Exception as e:
        print(f"Error reading {js_name}: {e}")

