import { readHotel, updateStay } from './demoHotel.js';
import { listReservationPayments, methods, requestHotel } from './payments.js';

const remote = import.meta.env.DEV && import.meta.env.VITE_USE_RESERVATIONS_API === 'true';
const reservePath = (id) => '/reservas/' + encodeURIComponent(id);
const cents = (value) => Math.round(Number(value) * 100);

// Reservas já consulta o banco com Prisma. Aqui adaptamos a resposta sem expor credenciais.
function mapReservation(item) {
  const guests = item.hospede_reserva ?? [];
  const titular = guests.find((guest) => guest.tipo === 'TITULAR');
  return {
    id: item.id, roomNumber: item.quarto_numero ?? item.quarto_id,
    categoryName: item.categoria_nome, guestName: titular?.nome ?? titular?.usuario_id,
    checkIn: item.data_previsao_checkin?.slice(0, 10),
    checkOut: item.data_previsao_checkout?.slice(0, 10),
    actualCheckIn: item.data_checkin, actualCheckOut: item.data_checkout,
    status: item.status, total: cents(item.valor_total_contratado), rate: cents(item.valor_diaria_contratada),
    companions: guests.filter((guest) => guest.tipo !== 'TITULAR').map((guest) => ({
      id: guest.id, name: guest.nome ?? guest.usuario_id, authorized: guest.autorizado_checkin,
    })),
  };
}

function mapDemo(booking, hotel) {
  const room = hotel.rooms.find((item) => item.id === booking.roomId);
  const category = hotel.categories.find((item) => item.id === booking.category);
  return { ...booking, roomNumber: room?.number ?? booking.roomId, categoryName: category?.name };
}

export async function listAdminReservations(signal) {
  if (remote) {
    const records = await requestHotel('/reservas', { signal }, '/api-reservas');
    if (!Array.isArray(records)) throw new Error('A API de Reservas retornou uma lista inválida.');
    return records.map(mapReservation);
  }
  const hotel = readHotel();
  return hotel.bookings.map((item) => mapDemo(item, hotel));
}

export async function readAdminReservation(id, signal) {
  if (remote) return mapReservation(await requestHotel(reservePath(id), { signal }, '/api-reservas'));
  const hotel = readHotel();
  const booking = hotel.bookings.find((item) => item.id === id);
  if (!booking) throw new Error('Reserva não encontrada.');
  return mapDemo(booking, hotel);
}

export async function changeAdminStay(id, action) {
  // O gateway deve autenticar o ADM e encaminhar o PATCH com a chave interna pelo servidor.
  if (remote) return mapReservation(await requestHotel(reservePath(id) + '/' + action, { method: 'PATCH' }));
  const hotel = updateStay(id, action);
  return mapDemo(hotel.bookings.find((item) => item.id === id), hotel);
}

export async function checkoutSummary(booking) {
  // Na demonstração, a confirmação antiga já correspondia ao pagamento integral.
  const records = remote ? await listReservationPayments(booking.id) : [
    { valor: booking.total / 100, status: 'APROVADO' },
  ];
  const paid = records.filter((item) => item.status === 'APROVADO').reduce((sum, item) => sum + cents(item.valor), 0);
  if (!Number.isSafeInteger(paid) || !Number.isSafeInteger(booking.total)) {
    throw new Error('Valores do fechamento inválidos.');
  }
  return { paid, balance: Math.max(0, booking.total - paid), pending: records.some((item) => item.status === 'PENDENTE') };
}

export async function registerCheckoutBalance(booking, method) {
  if (!remote || !Object.hasOwn(methods, method)) throw new Error('Selecione uma forma de pagamento válida.');
  // Reconsulta antes de cada POST. Idempotência e cálculo autoritativo ficam no gateway de produção.
  const summary = await checkoutSummary(booking);
  if (!summary.balance || summary.pending) return summary;
  await requestHotel('/pagamentos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reserva_id: booking.id, valor: summary.balance / 100, tipo: 'SALDO', metodo: method }),
  });
  return checkoutSummary(booking);
}
