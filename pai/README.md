# Personal AI Infrastructure · Ensaio de entrega

O exemplo cria um repositório Git descartável com dados fictícios, detecta um CSV ausente, confere as alterações e verifica o ZIP corrigido. A página exibe `resultado.json`, executado no checkout local com os comandos originais do PAI.

A versão portátil pode ser reproduzida com Python e Git, a partir desta pasta:

```sh
python -B demo.py verificador.py
```

`verificador.py` implementa apenas o contrato usado no exemplo. No checkout do PAI, é possível executar o mesmo ensaio com o verificador real, passando o caminho de `scripts/pai_tools.py`.

[Visualizar as etapas](https://broken157.github.io/demonstracoes-projetos/pai/).
