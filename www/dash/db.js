
const CHAVE_PEDIDOS = 'canaa_dev_pedidos';

const ler = () => {
  try { return JSON.parse(localStorage.getItem(CHAVE_PEDIDOS)) ?? []; }
  catch { return []; }
};
const gravar = (lista) => {
  try { localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(lista)); } catch { /* sem espaço */ }
};

export async function salvarPedido(dados) {
  const pedidos = ler();
  const id = pedidos.reduce((maior, p) => Math.max(maior, p.id), 0) + 1;
  const pedido = { id, ...dados, criado_em: new Date().toISOString() };
  gravar([...pedidos, pedido]);
  return pedido;
}

export async function listarPedidos() {
  return ler().sort((a, b) => b.id - a.id);          // mais novos primeiro
}

export async function atualizarStatusPedido(id, status) {
  gravar(ler().map((p) => (p.id === id ? { ...p, status } : p)));
}

export async function excluirPedido(id) {
  gravar(ler().filter((p) => p.id !== id));
}

// COLE ESTE BLOCO NO FIM DO SEU dash/db.js (junto das funções de pedidos).

/* ===================== CAIXA (provisório) ===================== */
const CHAVE_CAIXA = 'canaa_dev_caixa';

const lerCaixa = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CAIXA))
      ?? { valor_inicial: 0, entradas: [], saidas: [], proximoId: 1 };
  } catch {
    return { valor_inicial: 0, entradas: [], saidas: [], proximoId: 1 };
  }
};
const gravarCaixa = (c) => {
  try { localStorage.setItem(CHAVE_CAIXA, JSON.stringify(c)); } catch { /* sem espaço */ }
};
const somar = (lista) => lista.reduce((total, x) => total + x.valor, 0);

export async function salvarValorInicial(valor) {
  const c = lerCaixa();
  c.valor_inicial = valor;
  gravarCaixa(c);
}

export async function salvarEntrada(descricao, valor, data) {
  const c = lerCaixa();
  c.entradas.push({ id: c.proximoId++, descricao, valor, data });
  gravarCaixa(c);
}

export async function salvarSaida(descricao, valor, data) {
  const c = lerCaixa();
  c.saidas.push({ id: c.proximoId++, descricao, valor, data });
  gravarCaixa(c);
}

// mesmo formato da view resumo_financeiro do seu schema
export async function consultarResumoFinanceiro() {
  const c = lerCaixa();
  const total_entradas = somar(c.entradas);
  const total_saidas = somar(c.saidas);
  return { saldo_atual: c.valor_inicial + total_entradas - total_saidas, total_entradas, total_saidas };
}

export async function listarTransacoes(limite = 20) {
  const c = lerCaixa();
  return [
    ...c.entradas.map((x) => ({ tipo: 'entrada', ...x })),
    ...c.saidas.map((x) => ({ tipo: 'saida', ...x })),
  ]
    .sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)   // mais recentes primeiro
    .slice(0, limite);
}

