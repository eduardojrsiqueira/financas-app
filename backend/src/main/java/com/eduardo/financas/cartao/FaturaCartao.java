package com.eduardo.financas.cartao;

import com.eduardo.financas.shared.MesReferenciaConverter;
import com.eduardo.financas.usuario.Usuario;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.YearMonth;

@Entity
@Table(name = "fatura_cartao")
@Getter
@Setter
@NoArgsConstructor
public class FaturaCartao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne(optional = false)
    @JoinColumn(name = "cartao_id", nullable = false)
    private Cartao cartao;

    @Convert(converter = MesReferenciaConverter.class)
    @Column(name = "mes_referencia", nullable = false, length = 7)
    private YearMonth mesReferencia;

    @Column(nullable = false)
    private boolean pago = false;

    public FaturaCartao(Usuario usuario, Cartao cartao, YearMonth mesReferencia) {
        this.usuario = usuario;
        this.cartao = cartao;
        this.mesReferencia = mesReferencia;
    }
}
