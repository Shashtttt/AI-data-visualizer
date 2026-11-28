import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import json
import io
from backend.app import app

client = app.test_client()

passed = []
failed = []

def record(name, success, info=""):
    if success:
        passed.append(name)
        print(f"[PASS] {name} {info}")
    else:
        failed.append(name)
        print(f"[FAIL] {name} - Details: {info}")

# 1. Landing & Home page
r = client.get('/')
record("GET /", r.status_code == 200, f"Status: {r.status_code}")

# 2. Auth me / session
r = client.get('/api/auth/me')
record("GET /api/auth/me", r.status_code == 200 and r.get_json().get('logged_in') is True, f"{r.status_code}: {r.get_json()}")

# 3. List datasets
r = client.get('/api/datasets/list')
data = r.get_json()
record("GET /api/datasets/list", r.status_code == 200 and 'datasets' in data, f"Found {len(data.get('datasets', []))} datasets")

# 4. Dataset info (CSV)
r = client.get('/api/datasets/info?file=test_auto_sales.csv')
d_info = r.get_json()
record("GET /api/datasets/info (test_auto_sales.csv)", r.status_code == 200 and 'metadata' in d_info, f"{r.status_code}: {d_info.get('metadata', {}).get('columns')}")

# 5. Dataset query (for charts)
r = client.post('/api/datasets/query', json={
    "file": "test_auto_sales.csv",
    "x_col": "car_model",
    "y_col": "sales_volume",
    "aggregate": "NONE"
})
q_data = r.get_json()
record("POST /api/datasets/query", r.status_code == 200 and 'data' in q_data, f"Data pts: {len(q_data.get('data', [])) if 'data' in q_data else 0}")

# 6. Suggest axes
r = client.post('/api/datasets/suggest-axes', json={"file": "test_auto_sales.csv"})
axes_data = r.get_json()
record("POST /api/datasets/suggest-axes", r.status_code == 200 and 'suggestions' in axes_data, f"{r.status_code}")

# 7. Agent profile (domain classification)
r = client.post('/api/agent/profile', json={"file": "test_auto_sales.csv"})
agent_prof = r.get_json()
record("POST /api/agent/profile", r.status_code == 200 and 'domain' in agent_prof, f"Domain: {agent_prof.get('domain', {}).get('title')}")

# 8. Agent ask Q&A
r = client.post('/api/agent/ask', json={
    "file": "test_auto_sales.csv",
    "question": "What is the correlation between horsepower and sales volume?"
})
agent_ans = r.get_json()
record("POST /api/agent/ask", r.status_code == 200 and 'answer' in agent_ans)

# 9. Outlier detection
r = client.post('/api/analytics/detect_outliers', json={
    "file": "test_auto_sales.csv",
    "column": "horsepower"
})
record("POST /api/analytics/detect_outliers", r.status_code == 200, f"{r.status_code}")

# 10. Correlation matrix
r = client.post('/api/analytics/correlation', json={"file": "test_auto_sales.csv"})
corr_data = r.get_json()
record("POST /api/analytics/correlation", r.status_code == 200 and 'matrix' in corr_data.get('data', {}), f"{r.status_code}")

# 11. Forecast endpoint
r = client.post('/api/analytics/forecast', json={
    "file": "test_auto_sales.csv",
    "date_column": "car_model", # fallback test
    "value_column": "sales_volume",
    "periods": 5
})
record("POST /api/analytics/forecast", r.status_code in [200, 400], f"Status: {r.status_code}")

# 12. Cleaner edit_cell
r = client.post('/api/cleaner/edit_cell', json={
    "file": "test_auto_sales.csv",
    "row_index": 0,
    "column": "horsepower",
    "new_value": 437
})
record("POST /api/cleaner/edit_cell", r.status_code == 200, f"{r.status_code}")

# 13. AI Clean
r = client.post('/api/cleaner/ai_clean', json={
    "file": "test_auto_sales.csv",
    "prompt": "remove duplicates and normalize headers"
})
record("POST /api/cleaner/ai_clean", r.status_code == 200, f"{r.status_code}")

# 14. Anonymize
r = client.post('/api/cleaner/anonymize', json={
    "file": "test_auto_sales.csv",
    "columns": ["car_model"],
    "method": "mask"
})
record("POST /api/cleaner/anonymize", r.status_code == 200, f"{r.status_code}")

# 15. Export PPTX
r = client.get('/api/export/pptx')
record("GET /api/export/pptx", r.status_code == 200 and r.mimetype == "application/vnd.openxmlformats-officedocument.presentationml.presentation")

# 16. Predict Analyze
r = client.post('/api/predict/analyze', json={"file": "test_auto_sales.csv"})
pred_ana = r.get_json()
record("POST /api/predict/analyze", r.status_code == 200 and 'target_suggestions' in pred_ana.get('data', {}), f"{r.status_code}")

# 17. Predict Train
r = client.post('/api/predict/train', json={
    "file": "test_auto_sales.csv",
    "target_col": "sales_volume",
    "feature_cols": ["horsepower", "engine_size", "fuel_price"]
})
pred_res = r.get_json()
record("POST /api/predict/train", r.status_code == 200 and 'eval_results' in pred_res.get('data', {}), f"{r.status_code}: Best: {pred_res.get('data', {}).get('best_model')}")

# 18. Predict What-If
r = client.post('/api/predict/whatif', json={
    "changes": {"horsepower": 350}
})
whatif_res = r.get_json()
record("POST /api/predict/whatif", r.status_code == 200 and 'prediction_label' in whatif_res.get('data', {}), f"{r.status_code}: {whatif_res.get('data', {}).get('prediction_label')}")

# 19. Predict Recommend
r = client.post('/api/predict/recommend', json={})
rec_res = r.get_json()
record("POST /api/predict/recommend", r.status_code == 200 and isinstance(rec_res.get('data'), list), f"{r.status_code}: {len(rec_res.get('data', []))} actions")

# 20. Predict Report Generation (HTML & PDF)
r = client.post('/api/predict/report', json={
    "format": "html",
    "report_data": {
        "industry": "Automotive",
        "best_model": "Random Forest",
        "best_score": 0.88,
        "metrics": {"r2": 0.88, "mae": 150.2},
        "target_col": "sales_volume",
        "feature_cols": ["horsepower", "engine_size"],
        "feature_importance": {"horsepower": 0.72, "engine_size": 0.28},
        "recommendations": ["Optimize horsepower balance to maximize margins."],
        "whatif_scenarios": []
    }
})
record("POST /api/predict/report (HTML)", r.status_code == 200 and 'html' in r.get_json().get('data', {}), f"{r.status_code}")

# 21. Predict Report Download (PDF)
r = client.post('/api/predict/report/download', json={
    "format": "pdf",
    "report_data": {
        "industry": "Automotive",
        "best_model": "Random Forest",
        "best_score": 0.88,
        "metrics": {"r2": 0.88, "mae": 150.2},
        "target_col": "sales_volume",
        "feature_cols": ["horsepower", "engine_size"],
        "feature_importance": {"horsepower": 0.72, "engine_size": 0.28},
        "recommendations": ["Optimize horsepower balance to maximize margins."],
        "whatif_scenarios": []
    }
})
record("POST /api/predict/report/download (PDF)", r.status_code == 200 and r.mimetype == "application/pdf", f"{r.status_code}")

print("="*50)
print(f"SUMMARY: {len(passed)} PASSED, {len(failed)} FAILED")
print("="*50)
