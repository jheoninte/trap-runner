"""Run the normal font packager with Node Brotli when a Python Brotli wheel is unavailable.
Requires fonttools (or the existing local artifacts/font-tools cache), and cached sources
or normal network access. This does not change the adopted font sources or licenses.
"""
from pathlib import Path
import runpy, shutil, subprocess, sys, types

ROOT = Path(__file__).resolve().parents[1]
cache = ROOT / 'artifacts/font-tools'
if cache.is_dir():
    sys.path.insert(0, str(cache))
try:
    import brotli
except ImportError:
    node = shutil.which('node')
    if not node:
        raise RuntimeError('Install Python brotli or make Node.js available on PATH')
    adapter = types.ModuleType('brotli')
    adapter.MODE_GENERIC, adapter.MODE_TEXT, adapter.MODE_FONT = 0, 1, 2
    def compress(data, mode=0, quality=11, lgwin=22):
        script = "const z=require('node:zlib'),f=require('node:fs');process.stdout.write(z.brotliCompressSync(f.readFileSync(0),{params:{[z.constants.BROTLI_PARAM_MODE]:+process.argv[1],[z.constants.BROTLI_PARAM_QUALITY]:+process.argv[2],[z.constants.BROTLI_PARAM_LGWIN]:+process.argv[3]}}));"
        return subprocess.run([node, '-e', script, str(mode), str(quality), str(lgwin)], input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True).stdout
    def decompress(data):
        script = "process.stdout.write(require('node:zlib').brotliDecompressSync(require('node:fs').readFileSync(0)));"
        return subprocess.run([node, '-e', script], input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True).stdout
    adapter.compress, adapter.decompress = compress, decompress
    sys.modules['brotli'] = adapter
    print('Using Node built-in Brotli for WOFF2 compression.', flush=True)
target = 'check-font-coverage.py' if '--check' in sys.argv else 'prepare-fonts.py'
runpy.run_path(str(ROOT / 'tools' / target), run_name='__main__')
