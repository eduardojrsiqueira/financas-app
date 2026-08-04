package com.eduardo.financas.cartao;

import com.eduardo.financas.security.UsuarioContexto;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.YearMonth;
import java.util.List;

@Service
@Transactional
public class FaturaCartaoService {

    private final FaturaCartaoRepository faturaCartaoRepository;
    private final CartaoRepository cartaoRepository;
    private final UsuarioContexto usuarioContexto;

    public FaturaCartaoService(FaturaCartaoRepository faturaCartaoRepository, CartaoRepository cartaoRepository,
                                UsuarioContexto usuarioContexto) {
        this.faturaCartaoRepository = faturaCartaoRepository;
        this.cartaoRepository = cartaoRepository;
        this.usuarioContexto = usuarioContexto;
    }

    @Transactional(readOnly = true)
    public List<FaturaCartao> listarPorMes(YearMonth mesReferencia) {
        return faturaCartaoRepository.findByUsuarioIdAndMesReferencia(usuarioContexto.idUsuarioAtual(),
                mesReferencia);
    }

    public FaturaCartao marcarComoPago(Long cartaoId, YearMonth mesReferencia) {
        Long usuarioId = usuarioContexto.idUsuarioAtual();
        Cartao cartao = cartaoRepository.findByIdAndUsuarioId(cartaoId, usuarioId)
                .orElseThrow(() -> new EntityNotFoundException("Cartão não encontrado: " + cartaoId));

        FaturaCartao fatura = faturaCartaoRepository
                .findByUsuarioIdAndCartaoIdAndMesReferencia(usuarioId, cartaoId, mesReferencia)
                .orElseGet(() -> new FaturaCartao(usuarioContexto.referenciaUsuarioAtual(), cartao, mesReferencia));

        fatura.setPago(true);
        return faturaCartaoRepository.save(fatura);
    }
}
