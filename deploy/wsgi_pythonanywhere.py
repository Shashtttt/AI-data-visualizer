"""
WSGI Configuration for PythonAnywhere
====================================
Copy the contents of this file into your PythonAnywhere WSGI configuration file:
/var/www/<your-username>_pythonanywhere_com_wsgi.py
"""

import sys
import os

# -------------------------------------------------------------
# 1. Update with your PythonAnywhere details
# -------------------------------------------------------------
username = 'YOUR_PYTHONANYWHERE_USERNAME'       # Change to your PythonAnywhere username
project_folder = 'dessertation_project_updated' # Change if your cloned folder name is different

# -------------------------------------------------------------
# 2. Add paths to sys.path
# -------------------------------------------------------------
project_home = f'/home/{username}/{project_folder}'
backend_dir = os.path.join(project_home, 'backend')

if project_home not in sys.path:
    sys.path.insert(0, project_home)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

# -------------------------------------------------------------
# 3. Load Environment Variables
# -------------------------------------------------------------
from dotenv import load_dotenv
env_path = os.path.join(project_home, '.env')
if os.path.exists(env_path):
    load_dotenv(env_path)

# -------------------------------------------------------------
# 4. Import Flask app as 'application' (WSGI standard)
# -------------------------------------------------------------
from backend.app import app as application
