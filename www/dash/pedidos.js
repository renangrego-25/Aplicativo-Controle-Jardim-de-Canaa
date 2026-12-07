
import { salvarPedido, listarPedidos, atualizarStatusPedido } from './db.js';

const CAMPOS = {
  cliente: 'nome-cliente', telefone: 'telefone', cep: 'cep', endereco: 'endereco',
  cidade: 'cidade', estado: 'estado', produto: 'produto', quantidade: 'quantidade',
  tipo: 'tipo-pedido', valor: 'valor', pagamento: 'pagamento',
  dataEntrega: 'data-entrega', status: 'status', observacoes: 'obs',
};

const STATUS = { pendente: 'Pendente', producao: 'Em produção', enviado: 'Enviado', entregue: 'Entregue' };
const TIPOS = { padrao: 'Padrão', personalizado: 'Personalizado' };

const $ = (id) => document.getElementById(id);
const campo = (nome) => $(CAMPOS[nome]);
const lista = $('lista-pedidos');

const reaisParaCentavos = (v) => Math.round(Number(String(v).replace(',', '.')) * 100) || 0;

// cria elementos com textContent (o que o usuário digita nunca vira HTML)
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function linha(rotulo, valor) {
  return el('p', 'pedido__linha', `${rotulo} ${valor}`);
}

function criarCard(p) {
  const card = el('article', 'pedido');
  card.dataset.id = p.id;
  card.classList.toggle('pedido--concluido', p.status === 'entregue');

  const info = el('div', 'pedido__info');
  info.append(
    linha('Nome:', p.cliente),
    linha('Pedido:', p.produto),
    linha('Quantidade:', p.quantidade),
    linha('Tipo:', TIPOS[p.tipo] || p.tipo),
    linha('Entrega:', p.endereco || '—'),
  );

  
  const rotuloStatus = el('label', 'pedido__status');
  rotuloStatus.append('Status: ');
  const select = el('select');
  select.setAttribute('aria-label', 'Status do pedido');
  for (const [valor, texto] of Object.entries(STATUS)) {
    const op = el('option', '', texto);
    op.value = valor;
    select.append(op);
  }
  select.value = p.status;
  select.addEventListener('change', async () => {
    await atualizarStatusPedido(p.id, select.value);
    card.classList.toggle('pedido--concluido', select.value === 'entregue');
  });
  rotuloStatus.append(select, el('span', 'img-slot img-slot--seta'));
  info.append(rotuloStatus);

  // Check: só aparece quando o pedido está entregue (a imagem é sua)
  const check = el('span', 'pedido__check');
  check.append(el('span', 'img-slot img-slot--check'));

  card.append(info, check);
  return card;
}

async function renderizar() {
  const pedidos = await listarPedidos();
  lista.replaceChildren(...pedidos.map(criarCard));   // lista vazia mostra o aviso do CSS
}

function limparFormulario() {
  Object.values(CAMPOS).forEach((id) => {
    const c = $(id);
    if (!c) return;
    if (c.tagName === 'SELECT') c.selectedIndex = 0; else c.value = '';
  });
  if (campo('quantidade')) campo('quantidade').value = 1;
}

$('salvar-pedido').addEventListener('click', async () => {
  // obrigatórios: mostra o aviso do próprio navegador no primeiro campo vazio
  for (const nome of ['cliente', 'produto', 'quantidade', 'valor']) {
    campo(nome).required = true;
    if (!campo(nome).reportValidity()) return;
  }

  const v = (nome) => campo(nome)?.value.trim() ?? '';
  await salvarPedido({
    cliente: v('cliente'), telefone: v('telefone'), cep: v('cep'), endereco: v('endereco'),
    cidade: v('cidade'), estado: v('estado').toUpperCase(),
    produto: v('produto'), quantidade: Number(v('quantidade')) || 1,
    tipo: v('tipo') || 'padrao', valor_total: reaisParaCentavos(v('valor')),
    pagamento: v('pagamento') || 'pix', data_entrega: v('dataEntrega'),
    status: v('status') || 'pendente', observacoes: v('observacoes'),
  });

  await renderizar();
  limparFormulario();
  $('add-pedido').classList.remove('active');     // fecha o modal só depois de salvar
});

renderizar();