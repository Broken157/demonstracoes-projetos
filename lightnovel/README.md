# LightNovel · experiência pública em preparação

A página pública permanece em preparação até haver material suficiente e seguro para compartilhar. Esta pasta contém um verificador técnico e dados fictícios, sem capítulos ou trechos do manuscrito autoral. O hub privado não é vinculado aqui.

## Verificador demonstrativo com dados fictícios

A amostra usa uma história independente sobre uma estação meteorológica flutuante. A organização segue um fluxo simples: registrar o fato aprovado, indicar a fonte em cada cena e revisar divergências antes de alterar o cânone.

1. Consulte [os fatos aprovados](canon.json). Cada fato tem identificador, acontecimento e momento.
2. Leia [o rascunho das cenas](cenas-rascunho.json). Cada cena cita o fato que usa.
3. Execute `python -B verificar.py canon.json cenas-rascunho.json`. O código 1 indica uma incompatibilidade intencional entre o horário do rascunho e o horário aprovado.
4. Execute `python -B verificar.py canon.json cenas-revisadas.json`. O código 0 comprova que a correção resolveu a divergência coberta pela regra.

O verificador compara referências, acontecimentos e horários declarados nos arquivos JSON. A leitura do texto narrativo e a aprovação de mudanças de cânone continuam editoriais.
