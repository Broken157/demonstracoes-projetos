# Pesquisa e decisões de produto

Cada site tem uma tarefa principal, um fluxo completo e uma captura pronta para o portfólio. As interfaces, o texto e os exemplos foram criados para estes projetos.

| Projeto | Referências consultadas | Decisões de produto |
| --- | --- | --- |
| Estúdio de Eventos | [Guia de orçamento da Cvent](https://www.cvent.com/en/blog/events/event-budgeting-guide) | Selecionar um espaço, conferir lotação e detalhar serviços por hora, pessoa ou evento. Salvar cenários, comparar custos e exportar o orçamento. |
| Academia Swift | [Busca por aulas do ClassPass](https://help.classpass.com/hc/en-us/articles/204312229-How-do-I-search-for-classes), [agenda do Mindbody](https://support.mindbodyonline.com/s/article/203253523-Classes-Scheduling-classes?language=en_US) | Dar prioridade ao horário, à modalidade e às vagas. Organizar reservas e promover automaticamente a primeira pessoa na fila após um cancelamento. |
| Mural de Notas | [Etiquetas no Trello](https://support.atlassian.com/trello/docs/adding-labels-to-cards/), [movimentação de cartões](https://support.atlassian.com/trello/docs/moving-cards-or-lists/), [WCAG sobre ações de arrastar](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) | Mostrar o andamento em três colunas, com etiquetas e prazos. Mover um cartão por arraste ou por campo de seleção. Incluir busca, fixação e backup. |
| Mesa de Xadrez | [Leis da FIDE](https://handbook.fide.com/chapter/e012023), [modo acessível do Lichess](https://lichess.org/page/blind-mode-tutorial), [chess.js](https://github.com/jhlywa/chess.js) | Validar os lances com chess.js 1.4.0. Manter o histórico ao lado do tabuleiro para revisão, oferecer desafios e importar ou exportar PGN. Permitir reivindicar empate pela posição já atingida. |
| Placar de Tênis | [Regras do Tênis da ITF](https://www.world.tennis/en/about-us/governance/rules-and-regulations/?type=rules) | Dar destaque ao ponto, ao sacador e ao placar dos sets. Registrar partidas de simples em melhor de três ou cinco com vantagem, tie-break e estatísticas. |

## Implementação

Os cinco sites rodam no navegador com dados salvos localmente. O catálogo de eventos e os perfis e horários da academia são exemplos. A versão web da academia usa JavaScript. O [programa em Swift](https://github.com/Broken157/Projeto-POO-swift) implementa e verifica as mesmas operações de reserva e fila no terminal.

O Estúdio de Eventos usa regras de cálculo locais para funcionar no GitHub Pages. O [projeto Spring Boot](https://github.com/Broken157/Projetos-Escolares/tree/main/LocacaoEvento-SpringBoot/LocacaoEvento) oferece uma rota separada para executar o mesmo planejamento pela API.

O tênis admite 7 ou 10 pontos no tie-break do set decisivo, conforme a configuração da partida. O xadrez permite jogo local entre duas pessoas e revisão de lances.
