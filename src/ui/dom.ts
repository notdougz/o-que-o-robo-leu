export const achar = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Cria um elemento já com classe e conteúdo. O texto entra como texto, nunca como HTML. */
export function criar<K extends keyof HTMLElementTagNameMap>(nome: K, classe = '', ...filhos: (Node | string)[]) {
  const no = document.createElement(nome);
  if (classe) no.className = classe;
  no.append(...filhos);
  return no;
}

export function botao(classe: string, texto: string, aoClicar: () => void) {
  const no = criar('button', classe, texto);
  no.type = 'button';
  no.addEventListener('click', aoClicar);
  return no;
}

/** Copia e conta no próprio botão se deu certo e se sobrou espaço para preencher. */
export async function copiar(quem: HTMLButtonElement, texto: string, vazios = 0) {
  const antes = quem.dataset.texto ?? quem.textContent ?? '';
  quem.dataset.texto = antes;
  try {
    await navigator.clipboard.writeText(texto);
    quem.textContent =
      vazios === 0
        ? 'Copiado'
        : vazios === 1
          ? 'Copiado. Falta preencher 1 espaço'
          : `Copiado. Falta preencher ${vazios} espaços`;
  } catch {
    quem.textContent = 'O navegador não deixou copiar';
  }
  setTimeout(() => (quem.textContent = antes), vazios ? 4000 : 2200);
}
