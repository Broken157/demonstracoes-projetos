"""Executa um ensaio sintético com as ferramentas reais do PAI."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile


def executar(args, raiz, ambiente=None, esperado=0):
    resultado = subprocess.run(
        args, cwd=raiz, env=ambiente, capture_output=True,
        text=True, encoding="utf-8", timeout=30,
    )
    if resultado.returncode != esperado:
        raise RuntimeError(
            f"Comando retornou {resultado.returncode}, esperado {esperado}. "
            f"{resultado.stderr or resultado.stdout}"
        )
    return resultado.stdout


def gerar_zip(caminho, projeto, nomes):
    with zipfile.ZipFile(caminho, "w") as pacote:
        for nome in nomes:
            pacote.writestr(nome, (projeto / nome).read_bytes())


def demonstrar(ferramenta):
    ambiente = dict(os.environ)
    ambiente.update(
        GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
        GIT_CONFIG_SYSTEM=os.devnull, GIT_TEMPLATE_DIR="",
        GIT_TERMINAL_PROMPT="0", PYTHONIOENCODING="utf-8",
    )
    with tempfile.TemporaryDirectory(prefix="pai-demo-") as temporario:
        base = Path(temporario)
        projeto = base / "catalogo-oficinas"
        projeto.mkdir()
        (projeto / "README.md").write_text("# Catálogo de oficinas fictícias\n", encoding="utf-8")
        executar(["git", "init", "--quiet", "--initial-branch=main"], projeto, ambiente)
        executar(["git", "add", "README.md"], projeto, ambiente)
        executar(
            ["git", "-c", "user.name=Conta ficticia", "-c", "user.email=demo@example.invalid",
             "commit", "--quiet", "-m", "Cria catalogo ficticio"],
            projeto, ambiente,
        )

        saida = base / "entrega.zip"
        requisito = "oficinas.csv"
        comando = [sys.executable, "-B", str(ferramenta)]
        gerar_zip(saida, projeto, ["README.md"])
        checagem = [*comando, "delivery", str(saida), "--require-file", "README.md",
                    "--require-file", requisito]
        antes = json.loads(executar(checagem, projeto, ambiente, esperado=1))
        if antes["ausentes"] != [requisito] or antes["ambiguos"]:
            raise RuntimeError("O diagnóstico deveria identificar apenas o CSV omitido.")

        (projeto / requisito).write_text(
            "id,oficina,vagas\n1,Restauro de mapas imaginarios,12\n", encoding="utf-8",
        )
        (projeto / "README.md").write_text(
            "# Catálogo de oficinas fictícias\n\nAbra oficinas.csv para consultar as vagas.\n",
            encoding="utf-8",
        )
        git = json.loads(executar([*comando, "changes", str(projeto)], projeto, ambiente))
        estados = {item["arquivo"]: item["estado"] for item in git["arquivos"]}
        if estados != {"README.md": " M", requisito: "??"}:
            raise RuntimeError(f"Alterações Git inesperadas: {estados}")

        gerar_zip(saida, projeto, ["README.md", requisito])
        hash_esperado = hashlib.sha256(saida.read_bytes()).hexdigest()
        depois = json.loads(executar(
            [*checagem, "--sha256", hash_esperado], projeto, ambiente,
        ))
        if depois["ausentes"] or depois["ambiguos"] or depois["sha256_confere"] is not True:
            raise RuntimeError("A entrega corrigida deveria passar integralmente.")
        with zipfile.ZipFile(saida) as pacote:
            if pacote.testzip() is not None or pacote.read(requisito) != (projeto / requisito).read_bytes():
                raise RuntimeError("Os dados arquivados divergiram das entradas sintéticas.")

        return {
            "cenario": "catálogo de oficinas fictícias",
            "diagnostico": {"codigo": 1, "ausentes": antes["ausentes"]},
            "git": {"branch": git["branch"], "estados": estados},
            "entrega": {"codigo": 0, "ausentes": depois["ausentes"],
                        "sha256": hash_esperado, "sha256_confere": depois["sha256_confere"],
                        "conteudo_csv_confere": True},
        }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pai_tools", type=Path, help="caminho para scripts/pai_tools.py no PAI")
    args = parser.parse_args()
    print(json.dumps(demonstrar(args.pai_tools.resolve(strict=True)), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
