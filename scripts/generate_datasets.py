"""
Generate sample datasets for AI Visualizer if not already present.
Ensures sample datasets exist for testing across domains (Retail/Sales, Automotive, Education, Healthcare, Finance).
"""

import os
import pandas as pd
import numpy as np

WORKSPACE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASETS_DIR = os.path.join(WORKSPACE_DIR, 'datasets')
os.makedirs(DATASETS_DIR, exist_ok=True)

def generate_samples():
    print("[INFO] Checking sample datasets in:", DATASETS_DIR)

    # 1. Sales & Retail dataset
    sales_path = os.path.join(DATASETS_DIR, 'sales_data.csv')
    if not os.path.exists(sales_path):
        print(" -> Generating sales_data.csv...")
        np.random.seed(42)
        n = 200
        regions = ['North', 'South', 'East', 'West', 'Central']
        categories = ['Electronics', 'Home Appliances', 'Office Supplies', 'Furniture', 'Apparel']
        data = {
            'Date': pd.date_range(start='2025-01-01', periods=n, freq='D'),
            'Region': np.random.choice(regions, n),
            'Category': np.random.choice(categories, n),
            'Units_Sold': np.random.randint(5, 120, n),
            'Unit_Price': np.random.uniform(15.0, 500.0, n).round(2),
            'Discount': np.random.choice([0.0, 0.05, 0.1, 0.15, 0.2], n),
        }
        df_sales = pd.DataFrame(data)
        df_sales['Total_Revenue'] = ((df_sales['Units_Sold'] * df_sales['Unit_Price']) * (1 - df_sales['Discount'])).round(2)
        df_sales['Profit'] = (df_sales['Total_Revenue'] * np.random.uniform(0.15, 0.4, n)).round(2)
        df_sales.to_csv(sales_path, index=False)
        print("    Created:", sales_path)

    # 2. Automotive sales dataset
    auto_path = os.path.join(DATASETS_DIR, 'test_auto_sales.csv')
    if not os.path.exists(auto_path):
        print(" -> Generating test_auto_sales.csv...")
        np.random.seed(42)
        n = 120
        df_auto = pd.DataFrame({
            'car_model': [f'Model_{i}' for i in range(n)],
            'engine_size': np.random.uniform(1.2, 5.0, n).round(2),
            'horsepower': np.random.randint(120, 500, n),
            'fuel_price': np.random.uniform(3.0, 6.0, n).round(2),
            'inflation_rate': np.random.uniform(1.5, 7.5, n).round(2),
            'interest_rate': np.random.uniform(3.5, 9.0, n).round(2),
            'mileage': np.random.randint(15000, 120000, n),
        })
        df_auto['sales_volume'] = (5000 + df_auto['horsepower'] * 12 - df_auto['interest_rate'] * 180 + np.random.normal(0, 300, n)).round(1)
        df_auto.to_csv(auto_path, index=False)
        print("    Created:", auto_path)

    # 3. Student scores dataset (Excel)
    student_path = os.path.join(DATASETS_DIR, 'student_scores.xlsx')
    if not os.path.exists(student_path):
        print(" -> Generating student_scores.xlsx...")
        np.random.seed(42)
        n = 100
        df_students = pd.DataFrame({
            'StudentID': [f'STU{1000+i}' for i in range(n)],
            'Study_Hours': np.random.uniform(1.5, 12.0, n).round(1),
            'Attendance_Pct': np.random.uniform(60, 100, n).round(1),
            'Midterm_Score': np.random.randint(45, 98, n),
            'Assignments_Completed': np.random.randint(5, 15, n),
        })
        df_students['Final_Exam_Score'] = (
            df_students['Study_Hours'] * 3.2 + 
            df_students['Attendance_Pct'] * 0.35 + 
            df_students['Midterm_Score'] * 0.4 + 
            np.random.normal(0, 4, n)
        ).clip(30, 100).round(1)
        df_students.to_excel(student_path, index=False)
        print("    Created:", student_path)

    print("[SUCCESS] All sample datasets verified and ready.")

if __name__ == '__main__':
    generate_samples()
