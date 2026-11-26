
import { apiRequest } from './api.js';
import {
  listarAgendamentos
} from './extras.js';
import {
  listarPagamentosReserva,
  adaptarPagamento
} from './payments.js';


async function adaptarReserva(reserva, user) {
  const quarto = await apiRequest(
    `/quartos/${encodeURIComponent(reserva.quarto_id)}`
  );

  const hospedes = reserva.hospede_reserva ?? [];

const pagamentos = await listarPagamentosReserva(
  reserva.id,
  user.token
);

const payments = pagamentos.map(adaptarPagamento);

const pagamentoIntegral = payments.find(
  pagamento =>
    pagamento.type === 'TOTAL' &&
    pagamento.amount === Math.round(
      Number(reserva.valor_total_contratado) * 100
    ) &&
    pagamento.status === 'APROVADO'
) ?? payments.find(
  pagamento =>
    pagamento.type === 'TOTAL' &&
    pagamento.amount === Math.round(
      Number(reserva.valor_total_contratado) * 100
    ) &&
    pagamento.status === 'PENDENTE'
) ?? null;



const agendamentos = await listarAgendamentos(
  reserva.id,
  user.token
);

const extrasAtivos = agendamentos.filter(
  agendamento => agendamento.status !== 'CANCELADO'
);

const extras = await Promise.all(
  extrasAtivos.map(async agendamento => {
    const servico = await apiRequest(
      `/extras/servicos/${encodeURIComponent(agendamento.servicoExtraId)}`,
      { token: user.token }
    );

    return {
      id: agendamento.id,
      serviceId: agendamento.servicoExtraId,
      name: servico.nome,
      date: agendamento.dataAgendamento.slice(0, 10),
      time: agendamento.horaInicio.slice(0, 5),
      endTime: agendamento.horaFim.slice(0, 5),
      status: agendamento.status,
      price: Math.round(Number(servico.preco) * 100),
      guests: agendamento.quantidadePessoas
    };
  })
);

  return {
    id: reserva.id,

    roomId: String(
      quarto.id_tipo_quarto ?? quarto.tipo_quarto.id
    ),

    physicalRoomId: String(reserva.quarto_id),
    roomName: quarto.tipo_quarto.nome,

    checkIn: reserva.data_previsao_checkin.slice(0, 10),
    checkOut: reserva.data_previsao_checkout.slice(0, 10),

    status: reserva.status,

    rate: Math.round(
      Number(reserva.valor_diaria_contratada) * 100
    ),

    total: Math.round(
      Number(reserva.valor_total_contratado) * 100
    ),

    guests: hospedes.length,

    guestName: user.name,
    email: user.email,

    companions: hospedes
      .filter(hospede => hospede.tipo !== 'TITULAR')
      .map(hospede => ({
        id: hospede.id,
        usuarioId: hospede.usuario_id,
        name: `Hóspede ${hospede.usuario_id}`,
        authorized: Boolean(hospede.autorizado_checkin)
      })),

    extras,
    extra: extras[0] ?? null,
    payments,
    payment: pagamentoIntegral
  };
}

export async function criarReserva({
  tipoQuartoId,
  checkIn,
  checkOut,
  usuarioId,
  token
}) {
  return apiRequest('/reservas', {
    method: 'POST',
    token,
    body: {
      tipoQuartoId: String(tipoQuartoId),
      dataPrevisaoCheckin: checkIn,
      dataPrevisaoCheckout: checkOut,
      hospedes: [
        {
          usuarioId,
          tipo: 'TITULAR',
          autorizadoCheckin: true
        }
      ]
    }
  });
}

export async function listarMinhasReservas(user) {
  const reservas = await apiRequest('/reservas/minhas', {
    token: user.token
  });

  return Promise.all(
    reservas.map(reserva => adaptarReserva(reserva, user))
  );
}

export async function buscarReserva(id, user) {
  const reserva = await apiRequest(
    `/reservas/${encodeURIComponent(id)}`,
    { token: user.token }
  );

  return adaptarReserva(reserva, user);
}
