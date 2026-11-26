import { apiRequest } from './api.js';
import { readSession } from './demoAuth.js';
import {
  listarPagamentosReserva,
  adaptarPagamento
} from './payments.js';
import { listarAgendamentos } from './extras.js';
import { methods } from './payments.js';


function obterTokenAdmin() {
  const user = readSession();

  if (!user?.token) {
    throw new Error(
      'Sessão expirada. Realize novamente o login administrativo.'
    );
  }

  if (!user.roles?.includes('ADMIN')) {
    throw new Error(
      'Usuário sem permissão administrativa.'
    );
  }

  return user.token;
}

async function adminRequest(path, options = {}) {
  return apiRequest(path, {
    ...options,
    token: obterTokenAdmin()
  });
}

const reservePath = (id) => '/reservas/' + encodeURIComponent(id);
const cents = (value) => Math.round(Number(value) * 100);

// Reservas já consulta o banco com Prisma. Aqui adaptamos a resposta sem expor credenciais.

async function mapReservation(item) {
  const guests = item.hospede_reserva ?? [];

  const titular = guests.find(
    guest => guest.tipo === 'TITULAR'
  );

  const [quarto, usuario] = await Promise.all([
    adminRequest(
      `/quartos/${encodeURIComponent(item.quarto_id)}`
    ),

    titular?.usuario_id
      ? adminRequest(
          `/usuarios/${encodeURIComponent(titular.usuario_id)}`
        )
      : Promise.resolve(null)
  ]);

  const companions = await Promise.all(
    guests
      .filter(guest => guest.tipo !== 'TITULAR')
      .map(async guest => {
        const acompanhante = await adminRequest(
          `/usuarios/${encodeURIComponent(guest.usuario_id)}`
        );

        return {
          id: guest.id,
          name: acompanhante.nome,
          authorized: Boolean(guest.autorizado_checkin)
        };
      })
  );

  return {
    id: item.id,

    roomId: String(item.quarto_id),
    roomNumber: quarto.numero,
    categoryName: quarto.tipo_quarto?.nome,

    guestId: titular?.usuario_id,
    guestName: usuario?.nome ?? 'Titular não identificado',

    checkIn: item.data_previsao_checkin?.slice(0, 10),
    checkOut: item.data_previsao_checkout?.slice(0, 10),

    actualCheckIn: item.data_checkin,
    actualCheckOut: item.data_checkout,

    status: item.status,

    total: cents(item.valor_total_contratado),
    rate: cents(item.valor_diaria_contratada),

    companions
  };
}

export async function listAdminReservations(signal) {
  const records = await adminRequest('/reservas');

  if (!Array.isArray(records)) {
    throw new Error(
      'A API de Reservas retornou uma lista inválida.'
    );
  }

  return Promise.all(
    records.map(item => mapReservation(item))
  );
}

export async function readAdminReservation(id, signal) {
  const reserva = await adminRequest(
    reservePath(id)
  );

  const [booking, payments, extras] = await Promise.all([
    mapReservation(reserva),
    listarPagamentosAdmin(id),
    listarAgendamentosAdmin(id)
  ]);

  return {
    ...booking,
    payments,
    extras
  };
}

export async function changeAdminStay(id, action) {
  const acoesPermitidas = [
    'checkin',
    'checkout',
    'finalizar'
  ];

  if (!acoesPermitidas.includes(action)) {
    throw new Error(
      'Operação administrativa inválida.'
    );
  }

  await adminRequest(
    `${reservePath(id)}/${action}`,
    {
      method: 'PATCH'
    }
  );

  return readAdminReservation(id);
}

export async function checkoutSummary(booking) {
  const records = await listarPagamentosReserva(
    booking.id,
    obterTokenAdmin()
  );

  const paid = records
    .filter(item => item.status === 'APROVADO')
    .reduce(
      (sum, item) => sum + cents(item.valor),
      0
    );

  if (
    !Number.isSafeInteger(paid) ||
    !Number.isSafeInteger(booking.total) ||
    paid < 0 ||
    booking.total < 0
  ) {
    throw new Error(
      'Valores do fechamento inválidos.'
    );
  }

  return {
    paid,
    balance: Math.max(0, booking.total - paid),
    pending: records.some(
      item => item.status === 'PENDENTE'
    )
  };
}

export async function registerCheckoutBalance(
  booking,
  method
) {
  if (!Object.hasOwn(methods, method)) {
    throw new Error(
      'Selecione uma forma de pagamento válida.'
    );
  }

  const summary = await checkoutSummary(booking);

  if (!summary.balance || summary.pending) {
    return summary;
  }

  throw new Error(
    'O registro de pagamentos complementares ainda não está integrado.'
  );
}

export async function listarPagamentosAdmin(reservaId) {
  const pagamentos = await listarPagamentosReserva(
    reservaId,
    obterTokenAdmin()
  );

  return pagamentos.map(adaptarPagamento);
}

export async function aprovarPagamentoAdmin(pagamentoId) {
  const pagamento = await adminRequest(
    `/pagamentos/${encodeURIComponent(pagamentoId)}/aprovar`,
    {
      method: 'PATCH'
    }
  );

  return adaptarPagamento(pagamento);
}

export async function listarAgendamentosAdmin(reservaId) {
  const agendamentos = await listarAgendamentos(
    reservaId,
    obterTokenAdmin()
  );

  if (!Array.isArray(agendamentos)) {
    throw new Error(
      'A API de Serviços Extras retornou uma lista inválida.'
    );
  }

  return Promise.all(
    agendamentos.map(async agendamento => {
      const servico = await adminRequest(
        `/extras/servicos/${encodeURIComponent(agendamento.servicoExtraId)}`
      );

      return {
        id: agendamento.id,
        serviceId: agendamento.servicoExtraId,
        name: servico.nome,
        date: agendamento.dataAgendamento,
        time: agendamento.horaInicio,
        endTime: agendamento.horaFim,
        guests: agendamento.quantidadePessoas,
        status: agendamento.status,
        price: cents(servico.preco)
      };
    })
  );
}

export async function confirmarAgendamentoAdmin(agendamentoId) {
  return adminRequest(
    `/extras/agendamentos/${encodeURIComponent(agendamentoId)}/confirmar`,
    {
      method: 'PATCH'
    }
  );
}