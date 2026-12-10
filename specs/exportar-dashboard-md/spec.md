# Exportar o Dashboard em Markdown

Botão no Dashboard que baixa um arquivo `.md` com o resumo do mês selecionado.

## Decisões

- **Gerado no navegador**, com os mesmos dados que o Dashboard já carregou (nada de endpoint novo). O arquivo reflete
  exatamente o mês e os números que estão na tela.
- **Uma só fonte para os cálculos**: a conta do Dashboard (totais, saldo, "a pagar") sai do componente e vai para uma
  função pura, usada pela tela e pelo relatório. Assim o `.md` nunca diverge do que se vê.
- **Compras de cartão = parcelas que caem na fatura do mês** (mesma regra do total de cartões do Dashboard). Cada compra é
  uma linha com: data da compra, descrição, categoria, parcela (`2/5` ou `À vista`), valor da parcela e valor total da compra.
  Uma compra feita no mês, mas cuja 1ª parcela cai na fatura seguinte, aparece no mês da fatura (não neste).
- **"Contas do mês"** = resumo (receitas, despesas, saldo) + lista **A pagar** (recorrentes pendentes e faturas em aberto).
- Nome do arquivo: `financas-AAAA-MM.md`. Valores em `R$ 1.234,56`, datas `dd/MM/aaaa`.

## Conteúdo do arquivo

1. Cabeçalho: mês e data/hora da geração.
2. **Resumo do mês**: receitas, despesas (cartões + recorrentes), saldo compartilhado do mês, saldo do mês.
3. **A pagar no mês**: itens e total.
4. **Receitas**: descrição, categoria, valor; total.
5. **Cartões**: um bloco por cartão (total e situação da fatura: paga/em aberto) com cada compra detalhada.
6. **Gastos recorrentes**: nome, valor, situação (pago/pendente); total, pago e pendente.
7. **Gastos compartilhados**: data, descrição, quem deve a quem, valor, situação (quitado/pendente); você deve, devem a
   você e saldo.

Seção sem registros mostra "Nenhum lançamento neste mês." Texto vindo do usuário (descrições) tem `|` e quebras de linha
escapados para não quebrar as tabelas.

## Critérios de aceite

- E1 O Dashboard tem um botão "Exportar .md" que baixa `financas-AAAA-MM.md` do mês selecionado.
- E2 Os totais do arquivo são iguais aos cartões do Dashboard (receitas, despesas, saldo, cartões, recorrentes, compartilhados).
- E3 Cada compra de cartão aparece com data da compra, descrição, valor da parcela e valor total; compras parceladas mostram `n/N`.
- E4 Recorrentes mostram valor e situação; compartilhados mostram data, descrição, direção, valor e situação.
- E5 Mês sem dados gera arquivo válido, com as seções vazias indicadas.
- E6 Descrição com `|` ou quebra de linha não quebra a tabela.
- E7 O botão fica desabilitado enquanto o Dashboard carrega.

## Tasks

- [x] T1 `shared/resumo-mensal.ts`: função pura com a conta do Dashboard; o componente passa a usá-la (E2)
- [x] T2 `shared/relatorio-mensal-md.ts`: gerador do Markdown + 13 testes Jasmine (E2–E6)
- [x] T3 `shared/download.util.ts` + botão e ação no Dashboard (E1, E7)
- [x] T4 Verificado rodando (MySQL, banco de teste descartável): arquivo baixado `financas-2026-12.md` conferido contra
  os cartões da tela (receitas, despesas, saldo, cartões, recorrentes, compartilhados); botão desabilitado durante o
  carregamento; mês com só parcelas futuras; layout no desktop e no celular emulado.

Não verificado: dados reais do usuário (a senha do usuário inicial foi trocada; usei um banco de teste); download real
no disco (a escuta capturou o arquivo no navegador em vez de salvar); `app.component.spec.ts` do scaffold continua quebrado.
