import type { Parte } from '../leitura/tipos';
import { criar } from './dom';

/** O que a pessoa já preencheu. Vale enquanto o currículo estiver na tela. */
const preenchidas = new WeakMap<Exclude<Parte, string>, string>();

/** Um espaço que se escreve dentro da frase e quebra de linha junto com ela, o que um campo comum não faz. */
function espaco(parte: Exclude<Parte, string>) {
  const campo = criar('span', 'lacuna', preenchidas.get(parte) ?? '');
  try {
    campo.contentEditable = 'plaintext-only';
  } catch {
    campo.contentEditable = 'true';
  }
  campo.role = 'textbox';
  campo.ariaLabel = `Complete: ${parte.falta}`;
  campo.dataset.falta = parte.falta;
  campo.spellcheck = false;
  campo.autocapitalize = 'none';
  const conferir = () => {
    const texto = (campo.textContent ?? '').replace(/\s/g, ' ');
    preenchidas.set(parte, texto);
    // O navegador deixa uma quebra de linha no campo apagado, e texto colado pode trazer formatação.
    if (!texto.trim()) campo.replaceChildren();
    else if (campo.childElementCount > 0) campo.textContent = texto;
    campo.classList.toggle('cheia', texto.trim() !== '');
  };
  campo.addEventListener('input', conferir);
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') e.preventDefault();
  });
  conferir();
  return campo;
}

/** A frase nova. O que só a pessoa sabe vira um espaço para ela escrever ali mesmo. No exemplo, é só o desenho do espaço. */
export const fraseNova = (partes: Parte[], paraPreencher = true) =>
  criar(
    'p',
    'nova',
    ...partes.map((p) => (typeof p === 'string' ? p : paraPreencher ? espaco(p) : criar('span', 'lacuna', p.falta))),
  );

export const vazias = (partes: Parte[]) => partes.filter((p) => typeof p !== 'string' && !preenchidas.get(p)?.trim());

/** Para copiar: o que falta sai entre colchetes, para ninguém mandar sem ver. */
export const fraseEmTexto = (partes: Parte[]) =>
  partes.map((p) => (typeof p === 'string' ? p : preenchidas.get(p)?.trim() || `[${p.falta}]`)).join('');
