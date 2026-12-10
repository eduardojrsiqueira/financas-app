import { FaturaCartao } from '../core/models/cartao.model';
import { Compra } from '../core/models/compra.model';
import { GastoCompartilhado } from '../core/models/gasto-compartilhado.model';
import { LancamentoRecorrente } from '../core/models/gasto-recorrente.model';
import { Receita } from '../core/models/receita.model';

/** Tudo que o Dashboard carrega para um mês. */
export interface DadosMes {
  receitas: Receita[];
  compras: Compra[];
  faturas: FaturaCartao[];
  lancamentos: LancamentoRecorrente[];
  gastosCompartilhados: GastoCompartilhado[];
}

export interface ItemAPagar {
  tipo: string;
  descricao: string;
  valor: number;
}

export interface ResumoCartao {
  cartaoId: number;
  cartaoNome: string;
  total: number;
}

export interface ResumoMes {
  totalReceitas: number;
  totalCartoes: number;
  cartoesBreakdown: ResumoCartao[];
  totalGastosRecorrentes: number;
  gastosRecorrentesPago: number;
  gastosRecorrentesPendente: number;
  totalDespesas: number;
  pendenteEuParaEla: number;
  pendenteElaParaEu: number;
  totalPendenteCompartilhado: number;
  saldoCompartilhado: number;
  saldoCompartilhadoDoMes: number;
  saldo: number;
  aPagar: ItemAPagar[];
  totalAPagar: number;
}

const somar = <T>(itens: T[], valor: (item: T) => number): number => itens.reduce((soma, item) => soma + valor(item), 0);

/**
 * A conta do Dashboard, numa função pura: a tela e o relatório exportado usam esta mesma conta, então os números
 * nunca divergem.
 */
export function calcularResumoMes(mesReferencia: string, dados: DadosMes): ResumoMes {
  const { receitas, compras, faturas, lancamentos, gastosCompartilhados } = dados;

  const totalReceitas = somar(receitas, (receita) => receita.valor);

  const parcelasDoMes = compras.flatMap((compra) =>
    compra.parcelas
      .filter((parcela) => parcela.mesReferencia === mesReferencia)
      .map((parcela) => ({ cartaoId: compra.cartaoId, cartaoNome: compra.cartaoNome, valor: parcela.valor })),
  );
  const totalCartoes = somar(parcelasDoMes, (parcela) => parcela.valor);

  const porCartao = new Map<number, { cartaoNome: string; total: number }>();
  for (const parcela of parcelasDoMes) {
    const atual = porCartao.get(parcela.cartaoId);
    porCartao.set(parcela.cartaoId, {
      cartaoNome: parcela.cartaoNome,
      total: (atual?.total ?? 0) + parcela.valor,
    });
  }
  const cartoesBreakdown = Array.from(porCartao.entries())
    .map(([cartaoId, item]) => ({ cartaoId, cartaoNome: item.cartaoNome, total: item.total }))
    .sort((a, b) => b.total - a.total);

  const faturasPagas = new Map(faturas.map((fatura) => [fatura.cartaoId, fatura.pago]));

  const totalGastosRecorrentes = somar(lancamentos, (lancamento) => lancamento.valor);
  const gastosRecorrentesPago = somar(
    lancamentos.filter((lancamento) => lancamento.pago),
    (lancamento) => lancamento.valor,
  );
  const gastosRecorrentesPendente = totalGastosRecorrentes - gastosRecorrentesPago;
  const totalDespesas = totalCartoes + totalGastosRecorrentes;

  const pendentes = gastosCompartilhados.filter((gasto) => !gasto.quitado);
  const pendenteEuParaEla = somar(
    pendentes.filter((gasto) => gasto.direcao === 'EU_PARA_ELA'),
    (gasto) => gasto.valor,
  );
  const pendenteElaParaEu = somar(
    pendentes.filter((gasto) => gasto.direcao === 'ELA_PARA_EU'),
    (gasto) => gasto.valor,
  );
  const totalPendenteCompartilhado = pendenteEuParaEla + pendenteElaParaEu;
  const saldoCompartilhado = pendenteElaParaEu - pendenteEuParaEla;

  // Saldo do mês considera TODOS os gastos compartilhados do mês (quitados + pendentes):
  // tudo que me devem menos o que eu devo, sem excluir o que já foi quitado.
  const totalEuParaElaMes = somar(
    gastosCompartilhados.filter((gasto) => gasto.direcao === 'EU_PARA_ELA'),
    (gasto) => gasto.valor,
  );
  const totalElaParaEuMes = somar(
    gastosCompartilhados.filter((gasto) => gasto.direcao === 'ELA_PARA_EU'),
    (gasto) => gasto.valor,
  );
  const saldoCompartilhadoDoMes = totalElaParaEuMes - totalEuParaElaMes;

  const saldo = totalReceitas - totalDespesas + saldoCompartilhadoDoMes;

  const recorrentesAPagar: ItemAPagar[] = lancamentos
    .filter((lancamento) => !lancamento.pago)
    .map((lancamento) => ({
      tipo: 'Gasto recorrente',
      descricao: lancamento.gastoRecorrenteNome,
      valor: lancamento.valor,
    }));
  const faturasAPagar: ItemAPagar[] = cartoesBreakdown
    .filter((item) => !faturasPagas.get(item.cartaoId))
    .map((item) => ({
      tipo: 'Fatura de cartão',
      descricao: `Fatura ${item.cartaoNome}`,
      valor: item.total,
    }));
  const aPagar = [...recorrentesAPagar, ...faturasAPagar].sort((a, b) => b.valor - a.valor);
  const totalAPagar = somar(aPagar, (item) => item.valor);

  return {
    totalReceitas,
    totalCartoes,
    cartoesBreakdown,
    totalGastosRecorrentes,
    gastosRecorrentesPago,
    gastosRecorrentesPendente,
    totalDespesas,
    pendenteEuParaEla,
    pendenteElaParaEu,
    totalPendenteCompartilhado,
    saldoCompartilhado,
    saldoCompartilhadoDoMes,
    saldo,
    aPagar,
    totalAPagar,
  };
}
