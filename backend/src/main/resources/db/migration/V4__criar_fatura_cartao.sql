CREATE TABLE fatura_cartao (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    cartao_id BIGINT NOT NULL,
    mes_referencia VARCHAR(7) NOT NULL,
    pago BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_fatura_cartao_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id),
    CONSTRAINT fk_fatura_cartao_cartao FOREIGN KEY (cartao_id) REFERENCES cartao(id),
    CONSTRAINT uk_fatura_cartao_cartao_mes UNIQUE (cartao_id, mes_referencia)
);
