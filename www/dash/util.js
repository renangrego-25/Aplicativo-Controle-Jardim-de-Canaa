

export const $ = (id) => document.getElementById(id);

export function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}


export const reaisParaCentavos = (v) =>
  Math.round(Number(String(v).replace(',', '.')) * 100) || 0;


export function formatarReais(centavos) {
  const inteiro = centavos % 100 === 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: inteiro ? 0 : 2,
  }).format(centavos / 100);
}

export const hojeLocal = () => new Date().toLocaleDateString('sv-SE');