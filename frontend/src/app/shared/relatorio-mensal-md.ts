import { Compra } from '../core/models/compra.model';
import { formatarMesReferencia } from './date.util';
import { DadosMes, calcularResumoMes } from './resumo-mensal';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** `R$ 1.234,56` (o Intl usa espaço não separável entre o símbolo e o número; no .md vira espaço comum). */
export function moedaMd(valor: number): string {
  return formatadorMoeda.format(valor).replace(/ /g, ' ');
}

/** `2026-12-05` → `05/12/2026`. */
export function dataMd(dataIso: string): string {
  const [ano, mes, dia] = dataIso.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

/** Texto digitado pelo usuário dentro de uma célula de tabela: `|` e quebras de linha quebrariam a tabela. */
export function celulaMd(texto: string | null | undefined): string {
  return (texto ?? '').replace(/\r?\n|\r/g, ' ').replace(/\|/g, '\\|').trim() || '—';
}

export function nomeArquivoRelatorio(mesReferencia: string): string {
  return `financas-${mesReferencia}.md`;
}

function tabela(cabecalho: string[], linhas: string[][]): string[] {
  return [
    `| ${cabecalho.join(' | ')} |`,
    `| ${cabecalho.map(() => '---').join(' | ')} |`,
    ...linhas.map((linha) => `| ${linha.join(' | ')} |`),
  ];
}

function dataHoraMd(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${dois(data.getDate())}/${dois(data.getMonth() + 1)}/${data.getFullYear()} às ${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

const SEM_LANCAMENTOS = '_Nenhum lançamento neste mês._';

/** Parcela da compra que cai na fatura do mês (`2/5`), ou `À vista`. */
function rotuloParcela(compra: Compra, numeroParcela: number): string {
  return compra.numeroParcelas > 1 ? `${numeroParcela}/${compra.numeroParcelas}` : 'À vista';
}

/**
 * Relatório do mês em Markdown, com os mesmos números do Dashboard (a conta vem de `calcularResumoMes`).
 * As compras de cartão são as parcelas que caem na fatura do mês, cada uma detalhada.
 */
export function gerarRelatorioMensalMd(mesReferencia: string, dados: DadosMes, geradoEm: Date = new Date()): string {
  const resumo = calcularResumoMes(mesReferencia, dados);
  const mes = formatarMesReferencia(mesReferencia);
  const faturasPagas = new Map(dados.faturas.map((fatura) => [fatura.cartaoId, fatura.pago]));

  const linhas: string[] = [];
  const adicionar = (...novas: string[]) => linhas.push(...novas);

  adicionar(`# Finanças — ${mes}`, '', `_Gerado em ${dataHoraMd(geradoEm)}_`, '');

  adicionar(
    '## Resumo do mês',
    '',
    ...tabela(
      ['Item', 'Valor'],
      [
        ['Receitas', moedaMd(resumo.totalReceitas)],
        ['Cartões (faturas do mês)', moedaMd(resumo.totalCartoes)],
        ['Gastos recorrentes', moedaMd(resumo.totalGastosRecorrentes)],
        ['**Despesas do mês**', `**${moedaMd(resumo.totalDespesas)}**`],
        ['Saldo compartilhado do mês', moedaMd(resumo.saldoCompartilhadoDoMes)],
        ['**Saldo do mês**', `**${moedaMd(resumo.saldo)}**`],
      ],
    ),
    '',
    '_Saldo do mês = receitas − despesas + saldo compartilhado do mês._',
    '',
  );

  adicionar(`## A pagar em ${mes} — ${moedaMd(resumo.totalAPagar)}`, '');
  if (resumo.aPagar.length === 0) {
    adicionar(`_Nada pendente em ${mes}._`, '');
  } else {
    adicionar(
      ...tabela(
        ['Item', 'Tipo', 'Valor'],
        resumo.aPagar.map((item) => [celulaMd(item.descricao), item.tipo, moedaMd(item.valor)]),
      ),
      '',
    );
  }

  adicionar(`## Receitas — ${moedaMd(resumo.totalReceitas)}`, '');
  if (dados.receitas.length === 0) {
    adicionar(SEM_LANCAMENTOS, '');
  } else {
    adicionar(
      ...tabela(
        ['Descrição', 'Categoria', 'Valor'],
        dados.receitas.map((receita) => [celulaMd(receita.descricao), celulaMd(receita.categoriaNome), moedaMd(receita.valor)]),
      ),
      '',
    );
  }

  adicionar(`## Cartões — ${moedaMd(resumo.totalCartoes)}`, '');
  if (resumo.cartoesBreakdown.length === 0) {
    adicionar(SEM_LANCAMENTOS, '');
  }
  for (const cartao of resumo.cartoesBreakdown) {
    const situacao = faturasPagas.get(cartao.cartaoId) ? 'fatura paga' : 'fatura em aberto';
    adicionar(`### ${celulaMd(cartao.cartaoNome)} — ${moedaMd(cartao.total)} (${situacao})`, '');

    const compras = dados.compras
      .filter((compra) => compra.cartaoId === cartao.cartaoId)
      .flatMap((compra) =>
        compra.parcelas
          .filter((parcela) => parcela.mesReferencia === mesReferencia)
          .map((parcela) => ({ compra, parcela })),
      )
      .sort(
        (a, b) =>
          a.compra.dataCompra.localeCompare(b.compra.dataCompra) ||
          a.compra.descricao.localeCompare(b.compra.descricao, 'pt-BR') ||
          a.compra.id - b.compra.id,
      );

    adicionar(
      ...tabela(
        ['Data da compra', 'Descrição', 'Categoria', 'Parcela', 'Valor da parcela', 'Total da compra'],
        compras.map(({ compra, parcela }) => [
          dataMd(compra.dataCompra),
          celulaMd(compra.descricao),
          celulaMd(compra.categoriaNome),
          rotuloParcela(compra, parcela.numeroParcela),
          moedaMd(parcela.valor),
          moedaMd(compra.valorTotal),
        ]),
      ),
      '',
    );
  }

  adicionar(
    `## Gastos recorrentes — ${moedaMd(resumo.totalGastosRecorrentes)}`,
    '',
  );
  if (dados.lancamentos.length === 0) {
    adicionar(SEM_LANCAMENTOS, '');
  } else {
    adicionar(
      ...tabela(
        ['Gasto', 'Valor', 'Situação'],
        [...dados.lancamentos]
          .sort((a, b) => b.valor - a.valor || a.gastoRecorrenteNome.localeCompare(b.gastoRecorrenteNome, 'pt-BR'))
          .map((lancamento) => [
            celulaMd(lancamento.gastoRecorrenteNome),
            moedaMd(lancamento.valor),
            lancamento.pago ? 'Pago' : 'Pendente',
          ]),
      ),
      '',
      `Pago: ${moedaMd(resumo.gastosRecorrentesPago)} · Pendente: ${moedaMd(resumo.gastosRecorrentesPendente)}`,
      '',
    );
  }

  adicionar('## Gastos compartilhados', '');
  if (dados.gastosCompartilhados.length === 0) {
    adicionar(SEM_LANCAMENTOS, '');
  } else {
    adicionar(
      ...tabela(
        ['Data', 'Descrição', 'Quem deve', 'Valor', 'Situação'],
        [...dados.gastosCompartilhados]
          .sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id)
          .map((gasto) => [
            dataMd(gasto.data),
            celulaMd(gasto.descricao),
            gasto.direcao === 'EU_PARA_ELA' ? 'Você deve' : 'Devem a você',
            moedaMd(gasto.valor),
            gasto.quitado ? 'Quitado' : 'Pendente',
          ]),
      ),
      '',
      `Pendente — você deve: ${moedaMd(resumo.pendenteEuParaEla)} · devem a você: ${moedaMd(resumo.pendenteElaParaEu)} · saldo: ${moedaMd(resumo.saldoCompartilhado)}`,
      '',
      `Saldo compartilhado do mês (inclui quitados): ${moedaMd(resumo.saldoCompartilhadoDoMes)}`,
      '',
    );
  }

  return linhas.join('\n');
}
