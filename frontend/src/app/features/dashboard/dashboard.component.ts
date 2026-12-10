import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';
import { CartaoService } from '../../core/services/cartao.service';
import { CompraService } from '../../core/services/compra.service';
import { GastoCompartilhadoService } from '../../core/services/gasto-compartilhado.service';
import { GastoRecorrenteService } from '../../core/services/gasto-recorrente.service';
import { ReceitaService } from '../../core/services/receita.service';
import { MesAnoPickerComponent } from '../../shared/mes-ano-picker/mes-ano-picker.component';
import { formatarMesReferencia, mesAtual } from '../../shared/date.util';
import { baixarTexto } from '../../shared/download.util';
import { NotificationService } from '../../shared/notification.service';
import { gerarRelatorioMensalMd, nomeArquivoRelatorio } from '../../shared/relatorio-mensal-md';
import { DadosMes, ItemAPagar, calcularResumoMes } from '../../shared/resumo-mensal';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe,
    NgFor,
    NgIf,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MesAnoPickerComponent,
  ],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private readonly receitaService = inject(ReceitaService);
  private readonly compraService = inject(CompraService);
  private readonly cartaoService = inject(CartaoService);
  private readonly gastoRecorrenteService = inject(GastoRecorrenteService);
  private readonly gastoCompartilhadoService = inject(GastoCompartilhadoService);
  private readonly notification = inject(NotificationService);

  carregando = false;
  mesSelecionado = mesAtual();

  totalReceitas = 0;
  totalDespesas = 0;
  saldo = 0;
  saldoCompartilhado = 0;
  saldoCompartilhadoDoMes = 0;
  totalCartoes = 0;
  cartoesBreakdown: { cartaoId: number; cartaoNome: string; total: number }[] = [];
  totalGastosRecorrentes = 0;
  gastosRecorrentesPago = 0;
  gastosRecorrentesPendente = 0;
  totalPendenteCompartilhado = 0;
  pendenteEuParaEla = 0;
  pendenteElaParaEu = 0;
  aPagar: ItemAPagar[] = [];
  totalAPagar = 0;

  /** Dados do mês que está na tela: o relatório exportado usa exatamente estes, sem buscar de novo. */
  private dadosDoMes: { mes: string; dados: DadosMes } | null = null;

  get mesFormatado(): string {
    return formatarMesReferencia(this.mesSelecionado);
  }

  get podeExportar(): boolean {
    return !this.carregando && this.dadosDoMes !== null;
  }

  ngOnInit(): void {
    this.carregar();
  }

  onMesChange(): void {
    if (this.mesSelecionado) {
      this.carregar();
    }
  }

  carregar(): void {
    const mes = this.mesSelecionado;
    this.carregando = true;
    forkJoin({
      receitas: this.receitaService.listar(mes),
      compras: this.compraService.listar(),
      faturas: this.cartaoService.listarFaturas(mes),
      lancamentos: this.gastoRecorrenteService.listarLancamentosPorMes(mes),
      gastosCompartilhados: this.gastoCompartilhadoService.listar(mes),
    }).subscribe({
      next: (dados) => {
        const resumo = calcularResumoMes(mes, dados);
        this.totalReceitas = resumo.totalReceitas;
        this.totalCartoes = resumo.totalCartoes;
        this.cartoesBreakdown = resumo.cartoesBreakdown;
        this.totalGastosRecorrentes = resumo.totalGastosRecorrentes;
        this.gastosRecorrentesPago = resumo.gastosRecorrentesPago;
        this.gastosRecorrentesPendente = resumo.gastosRecorrentesPendente;
        this.totalDespesas = resumo.totalDespesas;
        this.pendenteEuParaEla = resumo.pendenteEuParaEla;
        this.pendenteElaParaEu = resumo.pendenteElaParaEu;
        this.totalPendenteCompartilhado = resumo.totalPendenteCompartilhado;
        this.saldoCompartilhado = resumo.saldoCompartilhado;
        this.saldoCompartilhadoDoMes = resumo.saldoCompartilhadoDoMes;
        this.saldo = resumo.saldo;
        this.aPagar = resumo.aPagar;
        this.totalAPagar = resumo.totalAPagar;
        this.dadosDoMes = { mes, dados };
        this.carregando = false;
      },
      error: () => {
        this.notification.erro('Não foi possível carregar o resumo do dashboard.');
        this.carregando = false;
      },
    });
  }

  /** Baixa o resumo do mês em Markdown (receitas, cartões compra a compra, recorrentes e compartilhados). */
  exportarMd(): void {
    if (!this.dadosDoMes) {
      return;
    }
    const { mes, dados } = this.dadosDoMes;
    const nomeArquivo = nomeArquivoRelatorio(mes);
    baixarTexto(nomeArquivo, gerarRelatorioMensalMd(mes, dados));
    this.notification.sucesso(`Relatório exportado: ${nomeArquivo}`);
  }
}
