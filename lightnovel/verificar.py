import argparse
import json
from pathlib import Path


def chaves_unicas(entradas, tipo):
    indice = {}
    for entrada in entradas:
        chave = entrada["id"]
        if chave in indice:
            raise ValueError(f"Identificador de {tipo} repetido: {chave}")
        indice[chave] = entrada
    return indice


def verificar(canon, rascunho):
    fatos = chaves_unicas(canon["fatos"], "fato")
    cenas = chaves_unicas(rascunho["cenas"], "cena")
    divergencias = []
    for id_cena, cena in cenas.items():
        fato = fatos.get(cena["fato"])
        if fato is None:
            divergencias.append(f"{id_cena}: referência desconhecida {cena['fato']}.")
            continue
        for campo in ("acontecimento", "momento"):
            if cena[campo] != fato[campo]:
                divergencias.append(
                    f"{id_cena} → {cena['fato']} ({campo}): "
                    f"rascunho = {cena[campo]}; cânone = {fato[campo]}."
                )
    return divergencias


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("canon", type=Path)
    parser.add_argument("cenas", type=Path)
    args = parser.parse_args()
    try:
        canon = json.loads(args.canon.read_text(encoding="utf-8"))
        cenas = json.loads(args.cenas.read_text(encoding="utf-8"))
        divergencias = verificar(canon, cenas)
    except (OSError, ValueError, KeyError, TypeError) as erro:
        parser.exit(2, f"Entrada inválida: {erro}\n")
    for divergencia in divergencias:
        print(divergencia)
    print(f"{len(divergencias)} divergência(s) nos fatos referenciados.")
    return int(bool(divergencias))


if __name__ == "__main__":
    raise SystemExit(main())
