
import { salvarPedido, listarPedidos, atualizarStatusPedido, excluirPedido } from './db.js';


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

/* ---------- janelinha: atualizar status / excluir ---------- */
let pedidoAtual = null;        // pedido que está aberto na janelinha
let timerExcluir = null;

const modal = el('div', 'pedido-modal');
modal.setAttribute('role', 'dialog');
modal.setAttribute('aria-modal', 'true');

const caixa = el('div', 'pedido-modal__caixa');
const resumo = el('p', 'pedido-modal__resumo');

const rotuloStatus = el('label', '', 'Status');
rotuloStatus.htmlFor = 'pedido-modal-status';
const seletorStatus = el('select');
seletorStatus.id = 'pedido-modal-status';
for (const [valor, texto] of Object.entries(STATUS)) {
  const op = el('option', '', texto);
  op.value = valor;
  seletorStatus.append(op);
}

const btnSalvar = el('button', 'pedido-modal__salvar', 'Salvar status');
const btnExcluir = el('button', 'pedido-modal__excluir', 'Excluir pedido');
const btnFechar = el('button', 'pedido-modal__fechar', 'Fechar');
[btnSalvar, btnExcluir, btnFechar].forEach((b) => { b.type = 'button'; });

caixa.append(el('h2', 'pedido-modal__titulo', 'Atualizar pedido'), resumo,
  rotuloStatus, seletorStatus, btnSalvar, btnExcluir, btnFechar);
modal.append(caixa);
document.body.append(modal);

function resetarExcluir() {
  clearTimeout(timerExcluir);
  btnExcluir.textContent = 'Excluir pedido';
  btnExcluir.classList.remove('confirmando');
}

function abrirDetalhe(p) {
  pedidoAtual = p;
  resumo.textContent = `${p.cliente} — ${p.produto}`;
  seletorStatus.value = p.status;
  resetarExcluir();
  modal.classList.add('active');
}

function fecharDetalhe() {
  resetarExcluir();
  modal.classList.remove('active');
  pedidoAtual = null;
}

btnFechar.addEventListener('click', fecharDetalhe);
modal.addEventListener('click', (e) => { if (e.target === modal) fecharDetalhe(); });   // toque fora
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharDetalhe(); });

btnSalvar.addEventListener('click', async () => {
  if (!pedidoAtual) return;
  const { id } = pedidoAtual;
  await atualizarStatusPedido(id, seletorStatus.value);
  fecharDetalhe();
  await renderizar();
});

// Excluir pede confirmação: o 1º toque avisa, o 2º (em até 4 segundos) exclui
btnExcluir.addEventListener('click', async () => {
  if (!pedidoAtual) return;
  if (!btnExcluir.classList.contains('confirmando')) {
    btnExcluir.classList.add('confirmando');
    btnExcluir.textContent = 'Toque de novo para excluir';
    timerExcluir = setTimeout(resetarExcluir, 4000);
    return;
  }
  const { id } = pedidoAtual;
  await excluirPedido(id);
  fecharDetalhe();
  await renderizar();
});

/* ---------- card ---------- */
function criarCard(p) {
  const card = el('article', 'pedido');
  card.dataset.id = p.id;
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Pedido de ${p.cliente}. Toque para atualizar ou excluir.`);
  card.classList.toggle('pedido--concluido', p.status === 'entregue');

  const info = el('div', 'pedido__info');
  info.append(
    linha('Nome:', p.cliente),
    linha('Pedido:', p.produto),
    linha('Quantidade:', p.quantidade),
    linha('Tipo:', TIPOS[p.tipo] || p.tipo),
    linha('Entrega:', p.endereco || '—'),
    linha('Status:', STATUS[p.status] || p.status),
  );

  // Check: só aparece quando o pedido está entregue (a imagem é sua)
  const check = el('span', 'pedido__check');
  check.append(el('span', 'img-slot img-slot--check'));

  card.append(info, check);

  card.addEventListener('click', () => abrirDetalhe(p));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirDetalhe(p); }
  });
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
