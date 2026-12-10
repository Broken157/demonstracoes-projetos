# Pesquisa e decisões de produto

Cada site tem uma tarefa principal, um fluxo completo e uma captura pronta para o portfólio. As interfaces, o texto e os exemplos foram criados para estes projetos.

| Projeto | Referências consultadas | Decisões de produto |
| --- | --- | --- |
| Estúdio de Eventos | [Guia de orçamento da Cvent](https://www.cvent.com/en/blog/events/event-budgeting-guide) | Selecionar um espaço, conferir lotação e detalhar serviços por hora, pessoa ou evento. Salvar cenários, comparar custos e exportar o orçamento. |
| Academia Swift | [Busca por aulas do ClassPass](https://help.classpass.com/hc/en-us/articles/204312229-How-do-I-search-for-classes), [agenda do Mindbody](https://support.mindbodyonline.com/s/article/203253523-Classes-Scheduling-classes?language=en_US) | Dar prioridade ao horário, à modalidade e às vagas. Organizar reservas e promover automaticamente a primeira pessoa na fila após um cancelamento. |
| Mural de Notas | [Etiquetas no Trello](https://support.atlassian.com/trello/docs/adding-labels-to-cards/), [movimentação de cartões](https://support.atlassian.com/trello/docs/moving-cards-or-lists/), [WCAG sobre ações de arrastar](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) | Mostrar o andamento em três colunas, com etiquetas e prazos. Mover um cartão por arraste ou por campo de seleção. Incluir busca, fixação e backup. |
| Mesa de Xadrez | [Leis da FIDE](https://handbook.fide.com/chapter/e012023), [modo acessível do Lichess](https://lichess.org/page/blind-mode-tutorial), [chess.js](https://github.com/jhlywa/chess.js) | Validar os lances com chess.js 1.4.0. Manter o histórico ao lado do tabuleiro para revisão, oferecer desafios e importar ou exportar PGN. Permitir reivindicar empate pela posição já atingida. |
| Placar de Tênis | [Regras do Tênis da ITF](https://www.world.tennis/en/about-us/governance/rules-and-regulations/?type=rules) | Dar destaque ao ponto, ao sacador e ao placar dos sets. Registrar partidas de simples em melhor de três ou cinco com vantagem, tie-break e estatísticas. |

| Queizy | [Relatórios de vendas da Shopify](https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/report-types/default-reports/sales-report), [navegação do resumo ao detalhe no Power BI](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-drillthrough) | Mostrar receita e tíquete no resumo e ligar mês, categoria e pedido aos itens que explicam os números. Dar destaque às divergências e exportar o recorte em CSV. |
| Umbrael | [Intents do Android](https://developer.android.com/guide/components/intents-common), [permissões do Android](https://developer.android.com/privacy-and-security/minimize-permission-requests), [painel digitado do Umbrael](https://github.com/Broken157/Umbrael/blob/main/README.md#teste-o-fluxo) | Separar resposta local, interpretação e confirmação na mesma tela. Mostrar o destino antes da simulação e usar a gravação existente para demonstrar a execução no Android. |

## Implementação

Os cinco sites rodam no navegador com dados salvos localmente. O catálogo de eventos e os perfis e horários da academia são exemplos. A versão web da academia usa JavaScript. O [programa em Swift](https://github.com/Broken157/Projeto-POO-swift) implementa e verifica as mesmas operações de reserva e fila no terminal.

O Estúdio de Eventos usa regras de cálculo locais para funcionar no GitHub Pages. O [projeto Spring Boot](https://github.com/Broken157/Projetos-Escolares/tree/main/LocacaoEvento-SpringBoot/LocacaoEvento) oferece uma rota separada para executar o mesmo planejamento pela API.

O Queizy exporta somente campos de pedidos e itens das cargas acadêmicas. A receita usa compras finalizadas. A comparação mensal aparece quando os dois meses estão presentes e a exportação respeita os filtros da tabela. O marcador de revisão é local e mantém a divergência original.

No Umbrael web, bateria e armazenamento usam dados fictícios. Hora, cálculos e conversões rodam no navegador. A confirmação e o cancelamento atualizam apenas a simulação. O histórico fica em memória até recarregar ou limpar a sessão. A gravação existente é da beta 13.0.0-beta02 em um emulador Android 15.

O tênis admite 7 ou 10 pontos no tie-break do set decisivo, conforme a configuração da partida. O xadrez permite jogo local entre duas pessoas e revisão de lances.
