package com.eduardo.financas.cartao;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

public interface FaturaCartaoRepository extends JpaRepository<FaturaCartao, Long> {

    List<FaturaCartao> findByUsuarioIdAndMesReferencia(Long usuarioId, YearMonth mesReferencia);

    Optional<FaturaCartao> findByUsuarioIdAndCartaoIdAndMesReferencia(Long usuarioId, Long cartaoId,
                                                                       YearMonth mesReferencia);
}
