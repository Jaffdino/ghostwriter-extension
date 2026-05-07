#!/usr/bin/env python3
"""
GhostWriter — GitHub Setup & Packaging Script
Run this to validate, package, and prepare for GitHub push.
"""

import os
import json
import zipfile
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
EXT = os.path.join(ROOT, 'ghostwriter-extension')
DIST = os.path.join(ROOT, 'dist')

REQUIRED_FILES = [
    'manifest.json',
    'background/background.js',
    'content/content.js',
    'popup/popup.html',
    'popup/popup.js',
    'options/options.html',
    'options/options.js',
    'lib/humanizer.js',
    'icons/icon16.png',
    'icons/icon32.png',
    'icons/icon48.png',
    'icons/icon128.png',
]

def check_emoji(ok): return '✅' if ok else '❌'

def validate_manifest():
    path = os.path.join(EXT, 'manifest.json')
    with open(path) as f:
        manifest = json.load(f)
    
    checks = {
        'manifest_version is 3': manifest.get('manifest_version') == 3,
        'name present': bool(manifest.get('name')),
        'version present': bool(manifest.get('version')),
        'background.service_worker set': 'service_worker' in manifest.get('background', {}),
        'action.default_popup set': 'default_popup' in manifest.get('action', {}),
        'content_scripts defined': bool(manifest.get('content_scripts')),
        'host_permissions has anthropic': any(
            'anthropic.com' in h for h in manifest.get('host_permissions', [])
        ),
    }
    
    print('\n📋 Manifest Validation:')
    all_ok = True
    for check, result in checks.items():
        print(f'  {check_emoji(result)} {check}')
        if not result:
            all_ok = False
    return all_ok

def check_files():
    print('\n📁 Required Files:')
    all_ok = True
    for f in REQUIRED_FILES:
        path = os.path.join(EXT, f)
        exists = os.path.exists(path)
        size = os.path.getsize(path) if exists else 0
        print(f'  {check_emoji(exists)} {f}  ({size} bytes)')
        if not exists:
            all_ok = False
    return all_ok

def build_zip():
    os.makedirs(DIST, exist_ok=True)
    zip_path = os.path.join(DIST, 'ghostwriter-extension.zip')
    
    print(f'\n📦 Building ZIP: {zip_path}')
    
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(EXT):
            # Skip hidden files
            dirs[:] = [d for d in dirs if not d.startswith('.')]
            for file in files:
                if file.startswith('.'):
                    continue
                filepath = os.path.join(root, file)
                arcname = os.path.relpath(filepath, EXT)
                zf.write(filepath, arcname)
    
    size_kb = os.path.getsize(zip_path) / 1024
    print(f'  ✅ Built: {size_kb:.1f} KB')
    return zip_path

def print_github_instructions():
    print("""
╔══════════════════════════════════════════════════════════╗
║           GITHUB PUSH INSTRUCTIONS                       ║
╠══════════════════════════════════════════════════════════╣
║                                                          ║
║  1. Create a new GitHub repository:                      ║
║     → Go to github.com/new                              ║
║     → Name: ghostwriter-extension                        ║
║     → Visibility: Public or Private                      ║
║     → Do NOT initialize with README (we have one)       ║
║                                                          ║
║  2. In your terminal, run:                               ║
║                                                          ║
║     cd ghostwriter-extension                             ║
║     git init                                             ║
║     git add .                                            ║
║     git commit -m "feat: initial GhostWriter release"   ║
║     git branch -M main                                   ║
║     git remote add origin https://github.com/YOUR_USER/ ║
║                       ghostwriter-extension.git          ║
║     git push -u origin main                              ║
║                                                          ║
║  3. Your extension is now on GitHub!                     ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
""")

if __name__ == '__main__':
    print('👻 GhostWriter Build & Validation Tool\n' + '='*50)
    
    files_ok = check_files()
    manifest_ok = validate_manifest()
    
    print(f'\n{"="*50}')
    if files_ok and manifest_ok:
        print('✅ All checks passed! Building package...')
        zip_path = build_zip()
        print_github_instructions()
        print(f'\n📍 Extension ZIP ready: {zip_path}')
        print('\n🔧 To install in Chrome:')
        print('   1. Open chrome://extensions/')
        print('   2. Enable Developer Mode')
        print('   3. Click "Load unpacked"')
        print('   4. Select the ghostwriter-extension/ folder')
    else:
        print('❌ Validation failed. Fix the issues above before building.')
        sys.exit(1)
