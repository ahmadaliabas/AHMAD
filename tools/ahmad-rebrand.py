#!/usr/bin/env python3
"""Rebrand an upstream source tree in place, the same way every time.

Used by .github/workflows/ahmad-upstream.yml on both the old and the new
upstream release, so the difference between them applies cleanly to AHMAD.

Rules:
  * VODKA -> AHMAD, Vodka -> Ahmad, vodka -> ahmad in text files and paths.
  * Left alone: the shader translator crate and the shader cache (their bytes
    feed signed digests), the downloads that only exist upstream, and
    LICENSE/history files.
"""
import os
import re
import sys

SKIP_DIRS = {'.git', 'node_modules', 'target', 'dist', '.pnpm-store'}
KEEP_FILES = {
    'LICENSE',
    'crates/larp-gpu/src/shader_cache.rs',
}
KEEP_PREFIXES = ('crates/larp-shader/', 'shaders/', 'docs/history.md', 'docs/readme-original.md')
# Text that must still point upstream: runtime packages and benchmark tools.
KEEP_TEXT = [
    'skuza-oss/vodka-runtimes',
    'skuza-oss/vodka/releases',
    'git.gtahub.st/skuza/vodka',
    'lucia.st/git/skuza/vodka',
    'git.vodka.build',
    'download.vodka.build',
]


def rebrand(text: str) -> str:
    held = {}
    for i, keep in enumerate(KEEP_TEXT):
        token = f'\x00KEEP{i}\x00'
        if keep in text:
            held[token] = keep
            text = text.replace(keep, token)
    text = text.replace('VODKA', 'AHMAD').replace('Vodka', 'Ahmad').replace('vodka', 'ahmad')
    for token, keep in held.items():
        text = text.replace(token, keep)
    return text


def kept(rel: str) -> bool:
    return rel in KEEP_FILES or rel.startswith(KEEP_PREFIXES)


def main(root: str) -> None:
    for dirpath, dirnames, filenames in os.walk(root, topdown=False):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        if any(part in SKIP_DIRS for part in os.path.relpath(dirpath, root).split(os.sep)):
            continue
        for name in filenames:
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, root).replace(os.sep, '/')
            if kept(rel) or os.path.islink(path):
                continue
            try:
                with open(path, 'rb') as f:
                    raw = f.read()
                if b'\x00' in raw[:8192]:
                    continue
                text = raw.decode('utf-8')
            except (UnicodeDecodeError, OSError):
                continue
            new = rebrand(text)
            if new != text:
                with open(path, 'wb') as f:
                    f.write(new.encode('utf-8'))
            renamed = re.sub('vodka', 'ahmad', re.sub('Vodka', 'Ahmad', re.sub('VODKA', 'AHMAD', name)))
            if renamed != name:
                os.replace(path, os.path.join(dirpath, renamed))
        base = os.path.basename(dirpath)
        renamed = base.replace('VODKA', 'AHMAD').replace('Vodka', 'Ahmad').replace('vodka', 'ahmad')
        if renamed != base and dirpath != root:
            os.replace(dirpath, os.path.join(os.path.dirname(dirpath), renamed))


if __name__ == '__main__':
    main(sys.argv[1])
