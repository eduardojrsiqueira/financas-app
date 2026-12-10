import { Compra } from '../core/models/compra.model';
import { celulaMd, gerarRelatorioMensalMd, moedaMd, nomeArquivoRelatorio } from './relatorio-mensal-md';
import { DadosMes, calcularResumoMes } from './resumo-mensal';

const MES = '2026-12';

function compra(
  id: number,
  cartaoId: number,
  cartaoNome: string,
  descricao: string,
  dataCompra: string,
  valorTotal: number,
  parcelas: { numeroParcela: number; valor: number; mesReferencia: string }[],
): Compra {
  return {
    id,
    cartaoId,
    cartaoNome,
    categoriaId: 1,
    categoriaNome: id === 2 ? 'Eletrônicos' : 'Alimentação',
    descricao,
    valorTotal,
    dataCompra,
    numeroParcelas: parcelas.length > 1 || id === 2 ? 5 : 1,
    parcelas: parcelas.map((parcela, indice) => ({ id: id * 10 + indice, ...parcela })),
  };
}

function dadosDeExemplo(): DadosMes {
  return {
    receitas: [
      { id: 1, categoriaId: 1, categoriaNome: 'Salário', descricao: 'Salário', valor: 5000, mesReferencia: MES },
      { id: 2, categoriaId: 2, categoriaNome: 'Extra', descricao: 'Freela | extra', valor: 300, mesReferencia: MES },
    ],
    compras: [
      compra(1, 1, 'Nubank', 'Mercado', '2026-12-05', 200, [{ numeroParcela: 1, valor: 200, mesReferencia: MES }]),
      // compra de outubro em 5x: a parcela 3 cai na fatura de dezembro
      compra(2, 1, 'Nubank', 'TV\nSamsung', '2026-10-20', 2500, [
        { numeroParcela: 2, valor: 500, mesReferencia: '2026-11' },
        { numeroParcela: 3, valor: 500, mesReferencia: MES },
        { numeroParcela: 4, valor: 500, mesReferencia: '2027-01' },
      ]),
      compra(3, 1, 'Nubank', 'Cinema', '2026-12-01', 60, [{ numeroParcela: 1, valor: 60, mesReferencia: MES }]),
      compra(4, 2, 'Itaú', 'Farmácia', '2026-12-10', 80, [{ numeroParcela: 1, valor: 80, mesReferencia: MES }]),
      // feita em dezembro, mas só cai na fatura de janeiro: não entra em dezembro
      compra(5, 1, 'Nubank', 'Viagem', '2026-12-28', 900, [{ numeroParcela: 1, valor: 900, mesReferencia: '2027-01' }]),
    ],
    faturas: [
      { cartaoId: 1, mesReferencia: MES, pago: false },
      { cartaoId: 2, mesReferencia: MES, pago: true },
    ],
    lancamentos: [
      { id: 1, gastoRecorrenteId: 1, gastoRecorrenteNome: 'Internet', valor: 120, mesReferencia: MES, pago: true },
      { id: 2, gastoRecorrenteId: 2, gastoRecorrenteNome: 'Luz', valor: 250, mesReferencia: MES, pago: false },
    ],
    gastosCompartilhados: [
      { id: 1, descricao: 'Mercado casa', valor: 100, data: '2026-12-03', direcao: 'EU_PARA_ELA', quitado: false, mesReferencia: MES },
      { id: 2, descricao: 'Jantar', valor: 300, data: '2026-12-07', direcao: 'ELA_PARA_EU', quitado: true, mesReferencia: MES },
      { id: 3, descricao: 'Cinema', valor: 50, data: '2026-12-09', direcao: 'ELA_PARA_EU', quitado: false, mesReferencia: MES },
    ],
  };
}

const VAZIO: DadosMes = { receitas: [], compras: [], faturas: [], lancamentos: [], gastosCompartilhados: [] };
const GERADO_EM = new Date(2026, 11, 10, 14, 32);

describe('calcularResumoMes', () => {
  it('calcula os mesmos totais do Dashboard', () => {
    const resumo = calcularResumoMes(MES, dadosDeExemplo());

    expect(resumo.totalReceitas).toBe(5300);
    expect(resumo.totalCartoes).toBe(840); // 200 + 500 + 60 + 80 (a compra de janeiro fica de fora)
    expect(resumo.totalGastosRecorrentes).toBe(370);
    expect(resumo.gastosRecorrentesPago).toBe(120);
    expect(resumo.gastosRecorrentesPendente).toBe(250);
    expect(resumo.totalDespesas).toBe(1210);
    expect(resumo.saldoCompartilhadoDoMes).toBe(250); // 350 (devem a mim) − 100 (devo)
    expect(resumo.saldo).toBe(4340); // 5300 − 1210 + 250
    expect(resumo.pendenteEuParaEla).toBe(100);
    expect(resumo.pendenteElaParaEu).toBe(50);
    expect(resumo.saldoCompartilhado).toBe(-50);
    expect(resumo.cartoesBreakdown.map((c) => [c.cartaoNome, c.total])).toEqual([
      ['Nubank', 760],
      ['Itaú', 80],
    ]);
    // fatura do Itaú já paga: só Luz e a fatura do Nubank estão a pagar
    expect(resumo.aPagar.map((i) => [i.descricao, i.valor])).toEqual([
      ['Fatura Nubank', 760],
      ['Luz', 250],
    ]);
    expect(resumo.totalAPagar).toBe(1010);
  });
});

describe('gerarRelatorioMensalMd', () => {
  const md = gerarRelatorioMensalMd(MES, dadosDeExemplo(), GERADO_EM);

  it('tem título, data de geração e o resumo do mês', () => {
    expect(md).toContain('# Finanças — Dezembro/2026');
    expect(md).toContain('_Gerado em 10/12/2026 às 14:32_');
    expect(md).toContain('| Receitas | R$ 5.300,00 |');
    expect(md).toContain('| **Despesas do mês** | **R$ 1.210,00** |');
    expect(md).toContain('| **Saldo do mês** | **R$ 4.340,00** |');
  });

  it('lista cada compra do cartão com data, descrição, parcela e valores', () => {
    expect(md).toContain('### Nubank — R$ 760,00 (fatura em aberto)');
    expect(md).toContain('### Itaú — R$ 80,00 (fatura paga)');
    expect(md).toContain('| Data da compra | Descrição | Categoria | Parcela | Valor da parcela | Total da compra |');
    expect(md).toContain('| 05/12/2026 | Mercado | Alimentação | À vista | R$ 200,00 | R$ 200,00 |');
    expect(md).toContain('| 20/10/2026 | TV Samsung | Eletrônicos | 3/5 | R$ 500,00 | R$ 2.500,00 |');
    expect(md).toContain('| 10/12/2026 | Farmácia | Alimentação | À vista | R$ 80,00 | R$ 80,00 |');
  });

  it('ordena as compras de cada cartão pela data da compra e deixa de fora a que cai na fatura seguinte', () => {
    expect(md.indexOf('TV Samsung')).toBeLessThan(md.indexOf('| 01/12/2026 | Cinema'));
    expect(md.indexOf('| 01/12/2026 | Cinema')).toBeLessThan(md.indexOf('| 05/12/2026 | Mercado'));
    expect(md).not.toContain('Viagem');
  });

  it('mostra recorrentes com valor e situação, e os totais', () => {
    expect(md).toContain('| Luz | R$ 250,00 | Pendente |');
    expect(md).toContain('| Internet | R$ 120,00 | Pago |');
    expect(md).toContain('Pago: R$ 120,00 · Pendente: R$ 250,00');
  });

  it('mostra compartilhados com data, direção, valor e situação', () => {
    expect(md).toContain('| 03/12/2026 | Mercado casa | Você deve | R$ 100,00 | Pendente |');
    expect(md).toContain('| 07/12/2026 | Jantar | Devem a você | R$ 300,00 | Quitado |');
    expect(md).toContain('você deve: R$ 100,00 · devem a você: R$ 50,00 · saldo: -R$ 50,00');
    expect(md).toContain('Saldo compartilhado do mês (inclui quitados): R$ 250,00');
  });

  it('lista o que está a pagar', () => {
    expect(md).toContain('## A pagar em Dezembro/2026 — R$ 1.010,00');
    expect(md).toContain('| Fatura Nubank | Fatura de cartão | R$ 760,00 |');
    expect(md).toContain('| Luz | Gasto recorrente | R$ 250,00 |');
    expect(md).not.toContain('Fatura Itaú');
  });

  it('escapa | e quebra de linha nas descrições', () => {
    expect(md).toContain('| Freela \\| extra | Extra | R$ 300,00 |');
    expect(md).not.toContain('TV\nSamsung');
  });

  it('não usa espaço não separável nos valores', () => {
    expect(md).not.toContain(' ');
  });

  it('gera um arquivo válido para um mês sem dados', () => {
    const vazio = gerarRelatorioMensalMd('2027-02', VAZIO, GERADO_EM);

    expect(vazio).toContain('# Finanças — Fevereiro/2027');
    expect(vazio).toContain('| **Saldo do mês** | **R$ 0,00** |');
    expect(vazio).toContain('_Nada pendente em Fevereiro/2027._');
    expect((vazio.match(/_Nenhum lançamento neste mês\._/g) ?? []).length).toBe(4); // receitas, cartões, recorrentes, compartilhados
  });
});

describe('helpers do relatório', () => {
  it('formata moeda sem espaço não separável', () => {
    expect(moedaMd(1234.5)).toBe('R$ 1.234,50');
  });

  it('escapa células e troca vazio por traço', () => {
    expect(celulaMd('a | b\nc')).toBe('a \\| b c');
    expect(celulaMd('')).toBe('—');
    expect(celulaMd(null)).toBe('—');
  });

  it('nomeia o arquivo pelo mês', () => {
    expect(nomeArquivoRelatorio('2026-12')).toBe('financas-2026-12.md');
  });
});
