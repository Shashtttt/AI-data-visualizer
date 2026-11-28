@echo off
title AetherBI - Chrome Extension Packager
echo ===================================================
echo     PACKAGING CHROME EXTENSION FOR DEPLOYMENT
echo ===================================================
echo.

cd /d "%~dp0.."
python -c "
import os, zipfile
ext = os.path.abspath('extension')
os.makedirs('dist', exist_ok=True)
out = os.path.abspath(os.path.join('dist', 'aetherbi-chrome-extension-v1.0.0.zip'))
exclude = {'README.md', '.DS_Store', 'Thumbs.db'}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(ext):
        for f in files:
            if f in exclude or f.startswith('.'): continue
            full = os.path.join(root, f)
            rel = os.path.relpath(full, ext).replace('\\', '/')
            zf.write(full, rel)
            print(f'  Added: {rel}')
print(f'\n[SUCCESS] Package generated: {out} ({os.path.getsize(out):,} bytes)')
"

echo.
echo ===================================================
echo Extension ZIP is ready for Chrome Web Store upload!
echo File: dist\aetherbi-chrome-extension-v1.0.0.zip
echo ===================================================
pause
