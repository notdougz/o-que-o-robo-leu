import type { Parte } from '../leitura/tipos';
import { criar } from './dom';

/** O que a pessoa já preencheu. Vale enquanto o currículo estiver na tela. */
const preenchidas = new WeakMap<Exclude<Parte, string>, string>();

/** A frase nova. O que só a pessoa sabe vira um espaço para ela escrever ali mesmo. No exemplo, é só o desenho do espaço. */
export function fraseNova(partes: Parte[], paraPreencher = true) {
  return criar(
    'p',
    'nova',
    ...partes.map((parte) => {
      if (typeof parte === 'string') return parte;
      if (!paraPreencher) return criar('span', 'lacuna', parte.falta);
      const campo = criar('input', 'lacuna');
      campo.type = 'text';
      campo.placeholder = parte.falta;
      campo.ariaLabel = `Complete: ${parte.falta}`;
      campo.autocomplete = 'off';
      campo.spellcheck = false;
      campo.value = preenchidas.get(parte) ?? '';
      const ajustar = () => {
        campo.style.width = `${(campo.value || parte.falta).length + 1.5}ch`;
        campo.classList.toggle('cheia', campo.value.trim() !== '');
      };
      campo.addEventListener('input', () => {
        preenchidas.set(parte, campo.value);
        ajustar();
      });
      ajustar();
      return campo;
    }),
  );
}

export const vazias = (partes: Parte[]) => partes.filter((p) => typeof p !== 'string' && !preenchidas.get(p)?.trim());

/** Para copiar: o que falta sai entre colchetes, para ninguém mandar sem ver. */
export const fraseEmTexto = (partes: Parte[]) =>
  partes.map((p) => (typeof p === 'string' ? p : preenchidas.get(p)?.trim() || `[${p.falta}]`)).join('');
