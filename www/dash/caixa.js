
import {
  salvarEntrada, salvarSaida, salvarValorInicial,
  consultarResumoFinanceiro, listarTransacoes,
} from './db.js';
import { $, el, reaisParaCentavos, formatarReais, hojeLocal } from './util.js';

const IDS = {
  // modal "Adicionar nova transação"
  modalTransacao: 'addtrans', descricao: 'trans-descricao', valor: 'trans-valor',
  data: 'trans-data', tipo: 'tipotran', confirmar: 'confirmartransacao',
  // modal "valor inicial"
  modalInicial: 'vinicial', valorInicial: 'valor-inicial', salvarInicial: 'salvarnovo',
  // onde os números aparecem
  totaisCaixa: ['valor-caixa', 'caixa'],       // tela do Caixa e tela de Controle
  entradas: 'btn-entradas', saidas: 'btn-saidas',
  lista: 'lista-transacoes',
};

function criarCard(t) {
  const card = el('article', 'transacao');

  const topo = el('div', 'transacao__topo');
  topo.append(
    el('h3', 'transacao__descricao', t.descricao),
    el('span', 'transacao__valor', formatarReais(t.valor)),
  );

  card.append(topo, el('p', 'transacao__tipo', t.tipo === 'entrada' ? 'Entrada' : 'Saída'));
  return card;
}

// Redesenha tudo que depende dos dados do caixa
async function atualizarTela() {
  const [resumo, transacoes] = await Promise.all([
    consultarResumoFinanceiro(),
    listarTransacoes(20),
  ]);

  IDS.totaisCaixa.forEach((id) => { if ($(id)) $(id).textContent = formatarReais(resumo.saldo_atual); });
  $(IDS.entradas).textContent = formatarReais(resumo.total_entradas);
  $(IDS.saidas).textContent = formatarReais(resumo.total_saidas);
  $(IDS.lista).replaceChildren(...transacoes.map(criarCard));
}

/* ---------- nova transação ---------- */
$(IDS.confirmar).addEventListener('click', async () => {
  const descricao = $(IDS.descricao);
  const valor = $(IDS.valor);

  descricao.required = true;
  valor.required = true;
  valor.min = '0.01';
  valor.step = '0.01';
  if (!descricao.reportValidity() || !valor.reportValidity()) return;   // aviso do navegador

  // as <option> do seu HTML são "entrada" e "saída" (com acento): basta olhar o começo
  const ehEntrada = $(IDS.tipo).value.startsWith('entrada');
  const salvar = ehEntrada ? salvarEntrada : salvarSaida;

  await salvar(descricao.value.trim(), reaisParaCentavos(valor.value), $(IDS.data).value || hojeLocal());

  descricao.value = '';
  valor.value = '';
  $(IDS.data).value = '';
  await atualizarTela();
  $(IDS.modalTransacao).classList.remove('active');     // fecha só depois de salvar
});

/* ---------- valor inicial ---------- */
$(IDS.salvarInicial).addEventListener('click', async () => {
  const campo = $(IDS.valorInicial);
  campo.required = true;
  campo.min = '0';
  if (!campo.reportValidity()) return;

  await salvarValorInicial(reaisParaCentavos(campo.value));
  campo.value = '';
  await atualizarTela();
  $(IDS.modalInicial).classList.remove('active');
});

atualizarTela();