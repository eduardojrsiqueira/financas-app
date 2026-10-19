import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

/**
 * NativeDateAdapter só entende datas no formato americano ao digitar; este adapter
 * aceita dd/MM/yyyy. Só o parse muda — a exibição já respeita o LOCALE_ID pt-BR.
 */
@Injectable()
export class PtBrDateAdapter extends NativeDateAdapter {
  override parse(value: unknown): Date | null {
    if (typeof value !== 'string') {
      return super.parse(value);
    }
    const texto = value.trim();
    if (!texto) {
      return null;
    }
    const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto);
    if (!partes) {
      return this.invalid();
    }
    const [dia, mes, ano] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
    const data = new Date(ano, mes - 1, dia);
    const valida = data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
    return valida ? data : this.invalid();
  }
}
