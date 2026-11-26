import { payBooking, readHotel, updatePayment } from './demoHotel.js';
import { apiRequest } from './api.js';

// O proxy do Vite é opcional. Sem ele, o fluxo usa o mesmo pagamento simulado do projeto.
export const gatewayEnabled = import.meta.env.DEV && import.meta.env.VITE_USE_PAYMENTS_GATEWAY === 'true';
export const methods = { PIX: 'Pix', CREDITO: 'Crédito', DEBITO: 'Débito', DINHEIRO: 'Dinheiro' };

export async function requestHotel(path, options, prefix = '/api-hotel') {
  const timeout = AbortSignal.timeout(10000);
  const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const response = await fetch(prefix + path, { ...options, signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
    throw new Error(message || 'O gateway não retornou uma resposta válida.');
  }
  return data;
}

// A mesma consulta é usada pelo hóspede e pelo fechamento de hospedagem.
export async function listReservationPayments(id) {
  const records = await requestHotel('/pagamentos/reserva/' + encodeURIComponent(id));
  if (!Array.isArray(records)) throw new Error('O gateway retornou uma lista de pagamentos inválida.');
  return records;
}

export async function submitPayment(user, bookingId, method, consultOnly = false) {
  if (!gatewayEnabled) return payBooking(user, bookingId, method);

  // Usar apenas com um backend de desenvolvimento. O UUID aqui ainda é da reserva local.
  const booking = readHotel().bookings.find((item) => item.id === bookingId && item.email === user.email);
  if (!booking?.extra || booking.status !== 'PENDENTE_PAGAMENTO') throw new Error('Reserva indisponível para pagamento.');

  // Consultar antes de enviar recupera registros aceitos quando a resposta do POST é perdida.
  // Idempotência para requisições simultâneas ainda depende do contrato do backend.
  const payments = await listReservationPayments(bookingId);
  let payment = payments.find((item) =>
    item.tipo === 'TOTAL' && Number(item.valor) === booking.total / 100 &&
    ['PENDENTE', 'APROVADO'].includes(item.status));
  if (!payment && consultOnly) {
    payment = payments.find((item) => item.id === booking.payment?.id);
    if (!payment) throw new Error('O gateway ainda não retornou o pagamento da reserva.');
  }
  if (!payment) {
    if (!Object.hasOwn(methods, method)) throw new Error('Selecione a forma de pagamento.');
    payment = await requestHotel('/pagamentos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reserva_id: bookingId, valor: booking.total / 100, tipo: 'TOTAL', metodo: method }),
    });
  }
  if (!payment.id || payment.reserva_id !== bookingId || payment.tipo !== 'TOTAL' ||
      Number(payment.valor) !== booking.total / 100) throw new Error('O gateway retornou um pagamento incompatível.');
  return updatePayment(user, bookingId, payment);
}


export async function listarPagamentosReserva(reservaId, token) {
  const pagamentos = await apiRequest(
    `/pagamentos/reserva/${encodeURIComponent(reservaId)}`,
    { token }
  );

  if (!Array.isArray(pagamentos)) {
    throw new Error('Lista de pagamentos inválida.');
  }

  return pagamentos;
}


export function adaptarPagamento(pagamento) {
  return {
    id: pagamento.id,
    reservationId: pagamento.reserva_id,
    amount: Math.round(Number(pagamento.valor) * 100),
    type: pagamento.tipo,
    method: pagamento.metodo,
    status: pagamento.status,
    date: pagamento.data_pagamento
  };
}


export async function criarPagamentoIntegral(user, booking) {
  if (booking.status !== 'PENDENTE_PAGAMENTO') {
    throw new Error('Reserva indisponível para pagamento.');
  }

  const valor = booking.total / 100;

  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error('Valor da hospedagem inválido.');
  }

  const pagamentos = await listarPagamentosReserva(
    booking.id,
    user.token
  );

  let pagamento = pagamentos.find(item =>
    item.tipo === 'TOTAL' &&
    Number(item.valor) === valor &&
    ['PENDENTE', 'APROVADO'].includes(item.status)
  );

  if (!pagamento) {
    pagamento = await apiRequest('/pagamentos', {
      method: 'POST',
      token: user.token,
      body: {
        reserva_id: booking.id,
        valor,
        tipo: 'TOTAL',
        metodo: 'CREDITO'
      }
    });
  }

  if (
    !pagamento.id ||
    pagamento.reserva_id !== booking.id ||
    pagamento.tipo !== 'TOTAL' ||
    Number(pagamento.valor) !== valor
  ) {
    throw new Error('Pagamento incompatível com a reserva.');
  }

  return adaptarPagamento(pagamento);
}
