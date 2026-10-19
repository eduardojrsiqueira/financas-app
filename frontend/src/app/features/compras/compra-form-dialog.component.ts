import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { NgFor, NgIf } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { DateAdapter, MAT_DATE_FORMATS, MAT_NATIVE_DATE_FORMATS } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin } from 'rxjs';
import { Cartao } from '../../core/models/cartao.model';
import { Categoria } from '../../core/models/categoria.model';
import { Compra, CompraRequest } from '../../core/models/compra.model';
import { CartaoService } from '../../core/services/cartao.service';
import { CategoriaService } from '../../core/services/categoria.service';
import { fromIsoDate, toIsoDate } from '../../shared/date.util';
import { PtBrDateAdapter } from '../../shared/pt-br-date-adapter';

export interface CompraFormDialogData {
  compra?: Compra;
}

@Component({
  selector: 'app-compra-form-dialog',
  standalone: true,
  imports: [
    NgFor,
    NgIf,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatDatepickerModule,
  ],
  providers: [
    { provide: DateAdapter, useClass: PtBrDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: MAT_NATIVE_DATE_FORMATS },
  ],
  templateUrl: './compra-form-dialog.component.html',
})
export class CompraFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<CompraFormDialogComponent>);
  private readonly cartaoService = inject(CartaoService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly data = inject<CompraFormDialogData>(MAT_DIALOG_DATA);

  readonly editando = !!this.data.compra;

  // No celular o calendário abre em tela cheia (touchUi) e o campo não abre o teclado.
  readonly celular = inject(BreakpointObserver).isMatched(Breakpoints.Handset);

  cartoes: Cartao[] = [];
  categorias: Categoria[] = [];

  readonly form = this.fb.nonNullable.group({
    cartaoId: [this.data.compra?.cartaoId ?? (null as unknown as number), Validators.required],
    categoriaId: [this.data.compra?.categoriaId ?? (null as unknown as number), Validators.required],
    descricao: [this.data.compra?.descricao ?? '', [Validators.required, Validators.maxLength(255)]],
    valorTotal: [this.data.compra?.valorTotal ?? (null as unknown as number), [Validators.required, Validators.min(0.01)]],
    dataCompra: [this.data.compra ? fromIsoDate(this.data.compra.dataCompra) : new Date(), Validators.required],
    numeroParcelas: [this.data.compra?.numeroParcelas ?? 1, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    forkJoin({
      cartoes: this.cartaoService.listar(),
      categorias: this.categoriaService.listar('DESPESA'),
    }).subscribe(({ cartoes, categorias }) => {
      this.cartoes = cartoes;
      this.categorias = categorias;
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { dataCompra, ...resto } = this.form.getRawValue();
    const request: CompraRequest = { ...resto, dataCompra: toIsoDate(dataCompra) };
    this.dialogRef.close(request);
  }
}
