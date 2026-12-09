"""Verificador portátil da demonstração. Requer somente Python e Git."""

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile


def entrega(path, requested, expected):
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
    missing = [name for name in requested if name not in names]
    ambiguous = [name for name in requested if names.count(name) > 1]
    matches = None
    if expected:
        matches = hashlib.sha256(path.read_bytes()).hexdigest() == expected
    return {"ausentes": missing, "ambiguos": ambiguous, "sha256_confere": matches}


def mudancas(path):
    def git(*args):
        return subprocess.run(["git", *args], cwd=path, check=True, capture_output=True,
                              text=True, encoding="utf-8", timeout=10).stdout
    branch = git("branch", "--show-current").strip()
    records = git("status", "--porcelain=v1", "--no-renames", "-z", "--untracked-files=all").split("\0")
    return {"branch": branch, "arquivos": [
        {"arquivo": row[3:], "estado": row[:2]} for row in records if row
    ]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operacao", choices=["changes", "delivery"])
    parser.add_argument("caminho", type=Path)
    parser.add_argument("--require-file", action="append", default=[])
    parser.add_argument("--sha256")
    args = parser.parse_args()
    if args.operacao == "changes":
        print(json.dumps(mudancas(args.caminho), ensure_ascii=False))
        return 0
    resultado = entrega(args.caminho, args.require_file, args.sha256)
    print(json.dumps(resultado, ensure_ascii=False))
    return int(bool(resultado["ausentes"] or resultado["ambiguos"] or resultado["sha256_confere"] is False))


if __name__ == "__main__":
    raise SystemExit(main())
