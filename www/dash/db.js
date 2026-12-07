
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