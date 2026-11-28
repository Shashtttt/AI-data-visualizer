import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import json
from backend.app import app

client = app.test_client()

results = {}

def test_endpoint(name, method, url, data=None):
    try:
        if method == 'GET':
            resp = client.get(url)
        elif method == 'POST':
            resp = client.post(url, json=data)
        elif method == 'DELETE':
            resp = client.delete(url)
        results[name] = {
            "status": resp.status_code,
            "data": resp.get_json() if resp.is_json else resp.data.decode('utf-8', errors='ignore')[:150]
        }
    except Exception as e:
        results[name] = {"status": "EXCEPTION", "error": str(e)}

# 1. Dataset list
test_endpoint("List Datasets", "GET", "/api/datasets/list")

# 2. Dataset info with test_auto_sales.csv
test_endpoint("Dataset Info", "GET", "/api/datasets/info?file=test_auto_sales.csv")

# 3. Agent profile
test_endpoint("Agent Profile", "POST", "/api/agent/profile", {"file": "test_auto_sales.csv"})

# 4. Agent suggest axes
test_endpoint("Suggest Axes", "POST", "/api/datasets/suggest-axes", {"file": "test_auto_sales.csv"})

# 5. Agent ask
test_endpoint("Agent Ask", "POST", "/api/agent/ask", {
    "file": "test_auto_sales.csv",
    "question": "What is the total sales and highest selling category?"
})

# 6. Analytics Outliers
test_endpoint("Analytics Outliers", "POST", "/api/analytics/detect_outliers", {
    "file": "test_auto_sales.csv",
    "column": "sales"
})

# 7. Analytics Correlation
test_endpoint("Analytics Correlation", "POST", "/api/analytics/correlation", {
    "file": "test_auto_sales.csv"
})

# 8. Cleaner AI Clean
test_endpoint("Cleaner AI Clean", "POST", "/api/cleaner/ai_clean", {
    "file": "test_auto_sales.csv",
    "prompt": "fill missing values"
})

# 9. Predict Analyze
test_endpoint("Predict Analyze", "POST", "/api/predict/analyze", {
    "file": "test_auto_sales.csv"
})

# 10. Predict Train
test_endpoint("Predict Train", "POST", "/api/predict/train", {
    "file": "test_auto_sales.csv",
    "target_col": "sales_volume",
    "feature_cols": ["horsepower", "fuel_price"]
})

# 11. Predict WhatIf
test_endpoint("Predict WhatIf", "POST", "/api/predict/whatif", {
    "changes": {"horsepower": 350}
})

for k, v in results.items():
    status = v.get("status")
    print(f"[{status}] {k}")
    if status != 200:
        print(f"    Details: {v}")
