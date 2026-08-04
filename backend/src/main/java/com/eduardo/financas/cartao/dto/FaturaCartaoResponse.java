package com.eduardo.financas.cartao.dto;

import com.eduardo.financas.cartao.FaturaCartao;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.YearMonth;

@Data
@AllArgsConstructor
public class FaturaCartaoResponse {

    private Long cartaoId;
    private YearMonth mesReferencia;
    private boolean pago;

    public static FaturaCartaoResponse from(FaturaCartao fatura) {
        return new FaturaCartaoResponse(fatura.getCartao().getId(), fatura.getMesReferencia(), fatura.isPago());
    }
}
