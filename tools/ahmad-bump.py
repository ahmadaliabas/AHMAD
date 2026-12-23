#!/usr/bin/env python3
"""Set AHMAD's version in every manifest of a tree.

    ahmad-bump.py <tree> <version>            sets the manifests
    ahmad-bump.py <tree> <version> --notes    also opens a CHANGELOG section
    ahmad-bump.py <tree> --current            prints the version in use
"""
import json
import re
import sys
from pathlib import Path


def current(root: Path) -> str:
    return json.loads((root / 'launcher/package.json').read_text(encoding='utf-8'))['version']


def sub(path: Path, pattern: str, value: str, count: int = 1) -> None:
    text = path.read_text(encoding='utf-8')
    new, n = re.subn(pattern, lambda m: m.group(1) + value + m.group(2), text, count=count, flags=re.M)
    if n != count:
        raise SystemExit(f'{path}: version line not found')
    path.write_text(new, encoding='utf-8')


def bump(root: Path, version: str) -> None:
    sub(root / 'launcher/package.json', r'^(  "version": ")[^"]+(")', version)
    sub(root / 'launcher/src-tauri/tauri.conf.json', r'^(  "version": ")[^"]+(")', version)
    sub(root / 'launcher/src-tauri/Cargo.toml', r'^(version = ")[^"]+(")', version)
    sub(root / 'apps/larp/Cargo.toml', r'^(version = ")[^"]+(")', version)
    sub(root / 'Cargo.lock', r'(name = "larp"\nversion = ")[^"]+(")', version)
    sub(root / 'launcher/src-tauri/Cargo.lock', r'(name = "larp-launcher"\nversion = ")[^"]+(")', version)


def notes(root: Path, version: str) -> None:
    log = root / 'CHANGELOG.md'
    text = log.read_text(encoding='utf-8')
    head, sep, rest = text.partition('\n## ')
    entry = f'\n## {version} - تحديث AHMAD\n\n- تحسينات بالأداء والثبات وإصلاحات للعبة.\n- كل إعداداتك وملفات حفظك تبقى مثل ما هي.\n'
    log.write_text(head + entry + (sep + rest if sep else ''), encoding='utf-8')


if __name__ == '__main__':
    tree = Path(sys.argv[1])
    if sys.argv[2] == '--current':
        print(current(tree))
    else:
        bump(tree, sys.argv[2])
        if '--notes' in sys.argv[3:]:
            notes(tree, sys.argv[2])
