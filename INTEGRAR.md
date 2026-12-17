# Como colocar os dados reais da empresa no painel

O painel guarda tudo em um arquivo JSON. Você entrega os dados da empresa ao Claude Code, ele monta esse arquivo no formato abaixo e você o carrega no painel pela tela **Cadastros > Dados do painel > Importar dados**.

## Passo a passo

1. Abra o Claude Code dentro da pasta deste repositório.
2. Coloque os seus arquivos reais (planilha, anotações, extratos) na pasta `dados-reais/`. Ela fica só no seu computador, o `.gitignore` impede que vá para o GitHub.
3. Peça ao Claude: "Leia o CLAUDE.md e o INTEGRAR.md e monte o arquivo `dados-reais/dados.json` com os dados da minha empresa".
4. Abra o painel (`app/index.html` no computador, ou o seu endereço publicado), vá em **Cadastros**, role até **Dados do painel** e toque em **Importar dados**. Escolha o `dados-reais/dados.json`.
5. Confira as telas. Se algo estiver errado, peça ao Claude para corrigir o arquivo e importe de novo.
6. Baixe uma cópia de segurança com **Baixar cópia** de vez em quando.

## Formato do arquivo

Há um exemplo mínimo em `formato-exemplo.json`. Regras:

- Datas sempre `AAAA-MM-DD`. Horas `HH:MM`. Valores em reais, número puro (`3250.5`).
- `id` é um número único em todo o arquivo (nunca repetir entre clientes, prestadores, carradas e lançamentos).
- As listas `clientes`, `prestadores`, `carradas`, `lanc` e `ponto` precisam existir, mesmo vazias. `ponto` pode ficar sempre vazia.
- **clientes**: `nome` (obrigatório), `modalidade` (`Entrega` ou `Retirada`), mais os campos opcionais do exemplo.
- **prestadores**: `nome`, `funcao` (`Corte`, `Enleiramento`, `Carga e descarga` ou `Frete`), `preco` (R$ por m³, 0 para frete), `vigencia` (data em que o preço começa).
- **carradas**: `numero`, `data`, `hora`, `cliente` (igual ao nome do cliente), `modalidade`, `m3`, `preco` (R$ por m³), `frete`, `cortador`, `enleirador`, `carregador` (nomes iguais aos dos prestadores, pode ficar vazio), `situacao` (`Agendada` ou `Entregue`).
- **lanc** (lançamentos de dinheiro):
  - `tipo` é `entrada` ou `saida`.
  - Entradas usam a categoria `Recebimento` (de cliente, ligue à carrada com `carradaId`) ou `Aporte`.
  - Saídas usam uma destas categorias: `Prestadores` (com `pessoa`), `Combustível`, `Insumos de corte`, `Manutenção`, `Impostos e tarifas`, `Outras despesas`, `Retirada do dono`, `Fatura de cartão`.
  - `forma` é `Pix`, `Dinheiro`, `Cartão` ou `Boleto`. `conta` é o `id` de uma conta de `config.contas`.
- **config.contas**: cada banco, cartão ou o caixa em dinheiro. `tipo` é `Banco`, `Cartão de crédito` ou `Dinheiro`. `inicial` é o saldo na data do primeiro lançamento (para cartão, o valor da fatura em aberto). `limite` é o limite do banco ou do cartão.
- **config.equipamentos**: `nome`, `valor`, `vida` (meses), `desde`. **config.fixos**: custos fixos mensais com `descricao`, `valor`, `dia` do vencimento. **config.metas.faturamento**: meta mensal em R$.

O saldo em caixa do painel é a soma das contas que não são cartão. Confira que o saldo bate com o dinheiro que a empresa realmente tem.

## Antes de usar de verdade

- Os dados ficam **no navegador** de quem importou (localStorage). Trocar de aparelho ou limpar o navegador apaga tudo, e o celular e o computador não compartilham dados. Mantenha a cópia de segurança. Para uso por várias pessoas ou aparelhos é preciso ligar o painel a um banco online com login (por exemplo Supabase), que é uma etapa à parte.
- Dados de clientes e funcionários (CPF, telefone, endereço) **não vão para o GitHub nem para um site público**. Publique o painel só na sua conta e, se o endereço for público, sem dados dentro: cada pessoa importa o arquivo no próprio aparelho.
