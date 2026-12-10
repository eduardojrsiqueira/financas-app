/** Baixa um texto como arquivo, pelo navegador (sem passar pelo servidor). */
export function baixarTexto(nomeArquivo: string, conteudo: string, tipo = 'text/markdown;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url));
}
