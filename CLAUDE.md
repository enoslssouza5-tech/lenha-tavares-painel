# Painel Lenha Tavares

Painel de gestão (carradas, financeiro, cadastros) em HTML, CSS e JavaScript puros, sem build. Está em `app/`. Os dados ficam no `localStorage` do navegador, na chave `lenha-tavares-v2`.

## Pedido típico do dono

"Coloque os dados da minha empresa neste painel." Faça assim:

1. Leia `INTEGRAR.md` (formato do arquivo e passo a passo) e `formato-exemplo.json`.
2. Leia os arquivos reais em `dados-reais/` (só local, ignorados pelo git).
3. Gere `dados-reais/dados.json` no formato do painel. Não invente dado: o que faltar, pergunte ao dono (saldo de cada conta, preço por m³ de cada prestador, cartões e limites).
4. Confira: soma de recebimentos por carrada, prestadores citados nas carradas existem em `prestadores`, `conta` de todo lançamento existe em `config.contas`, datas `AAAA-MM-DD`, ids únicos.
5. Peça ao dono para importar em Cadastros > Dados do painel > Importar dados.

## Estrutura do código

- `app/index.html`: casca (menu, cabeçalho, `#tela`).
- `app/app.js`: tudo da interface. `validar(o)` define o formato aceito, `migrar(o)` completa contas, `V` são as telas (inicio, carradas, fin, cad), `F` são as telas do financeiro (resumo, fluxo, dre, balanco, equilibrio, contas, projecao, entrou, saiu, receber, lanc), `form(...)` monta janelas de formulário, `A` guarda as ações dos botões (`data-a="acao:arg"`).
- `app/dados.js`: `gerarExemplo()`, dados fictícios do modo de teste. Troque pelo arquivo real importado; o selo "Exemplo" some quando `exemplo` não é `true`.
- `app/estilo.css`: visual. Fundo branco, acento terracota `#B5471F`, menu café `#2A1A14`. Mobile abaixo de 760 px tem barra inferior com botão "+" central.

## Regras

- Dado real de cliente, funcionário ou banco nunca vai para o GitHub, para a Vercel nem para o chat. Não force `git add` em `dados-reais/`.
- Ao trocar ou adicionar algo, remova a versão antiga (botão, aba, estilo, código) na mesma entrega e olhe a tela inteira atrás de duplicados.
- Toque mínimo de 44 px no celular, campos com 16 px de fonte.
- "Ponto" no financeiro é ponto de equilíbrio, não relógio de ponto.
- Antes de publicar, abra o painel em 390 px e 1680 px e confira se não há erro no console nem rolagem lateral.
