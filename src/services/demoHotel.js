import { amenities, catalog } from '../data/roomCatalog.js';

// O armazenamento local mantém o fluxo de demonstração entre sessões de hóspede e admin.
const key = 'vista-do-paraiso.demo-hotel';
const roomNumbers = { standard: '101', superior: '201', deluxe: '301' };
const categories = catalog.map((room) => ({
  id: room.category, name: room.name, description: room.description,
  capacity: room.capacity, rate: room.rate, accessible: Boolean(room.accessible),
  area: room.slug === 'deluxe' ? 40 : 20,
  beds: { [room.slug === 'standard' ? 'Casal' : 'Queen size']: room.slug === 'deluxe' ? 2 : 1 },
  amenities: room.slug === 'standard' ? ['Wi-Fi gratuito', 'Ar-condicionado', 'Secador de cabelo'] : amenities.map(([name]) => name),
  photos: [room.photo, ...(room.gallery ?? [])],
}));
const initial = {
  rooms: catalog.map((room) => ({ ...room, number: roomNumbers[room.slug], active: true })),
  categories,
  extras: [{ id: 1, name: 'Visita guiada pelo hotel' }],
  bookings: [],
};

export const bookingStatus = {
  PENDENTE_PAGAMENTO: 'Aguardando pagamento',
  CONFIRMADA: 'Confirmada',
  EM_HOSPEDAGEM: 'Em hospedagem',
  CHECKOUT_REALIZADO: 'Check-out realizado',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
};

export function readHotel() {
  const stored = localStorage.getItem(key);
  if (!stored) return structuredClone(initial);
  const hotel = JSON.parse(stored);
  if (hotel.categories) {
    hotel.rooms = hotel.rooms.map((room) => room.useCategory ?
      applyRoomCategory(room, hotel.categories.find((item) => item.id === room.category)) : room);
    return hotel;
  }
  // Catálogos antigos usavam IDs a partir de 3 para quartos cadastrados pelo admin.
  const seeds = catalog.map((room) => {
    if (room.slug !== 'superior') return room;
    const existing = hotel.rooms.find((item) => item.slug === room.slug);
    const occupied = hotel.rooms.some((item) => item.id === room.id);
    const id = existing?.id ?? (occupied ? Math.max(...hotel.rooms.map((item) => item.id)) + 1 : room.id);
    return { ...room, id };
  });
  hotel.rooms = [...seeds, ...hotel.rooms.filter((room) => room.id > 2 && !room.slug)].map((room) => ({
    ...room, number: roomNumbers[room.slug] ?? String(room.id), active: true,
  }));
  hotel.categories = structuredClone(categories);
  return hotel;
}

function changeHotel(change) {
  const hotel = readHotel();
  change(hotel);
  // Persiste a foto uma vez na categoria, mesmo quando vários quartos a compartilham.
  const rooms = hotel.rooms.map((room) => room.useCategory ? {
    id: room.id, slug: room.slug, name: room.name, number: room.number, active: room.active,
    category: room.category, useCategory: true,
  } : room);
  localStorage.setItem(key, JSON.stringify({ ...hotel, rooms }));
  return hotel;
}

export function today() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

export function availableRooms(hotel, { checkIn, checkOut, guests, category }) {
  return hotel.rooms.filter((room) =>
    room.active !== false && room.capacity >= guests &&
    (!category || room.category === category) &&
    !hotel.bookings.some((booking) =>
      booking.roomId === room.id &&
      booking.status !== 'CHECKOUT_REALIZADO' &&
      booking.checkIn < checkOut && checkIn < booking.checkOut));
}

export function createBooking(user, data) {
  return changeHotel((hotel) => {
    if (user.role === 'admin') throw new Error('Use uma conta de hóspede.');
    if (!data.checkIn || !data.checkOut || data.checkIn < today() || data.checkOut <= data.checkIn ||
        !Number.isInteger(data.guests) || data.guests < 1) {
      throw new Error('Informe um período válido e o número de hóspedes.');
    }
    const room = availableRooms(hotel, data).find(({ id }) => id === data.roomId);
    if (!room) throw new Error('Quarto indisponível para a seleção informada.');
    const nights = (Date.parse(data.checkOut) - Date.parse(data.checkIn)) / 86400000;
    hotel.bookings.unshift({
      ...data,
      id: crypto.randomUUID(),
      email: user.email,
      guestName: user.name,
      roomName: room.name,
      total: room.rate * nights,
      status: 'PENDENTE_PAGAMENTO',
    });
  });
}

function pendingBooking(hotel, user, id) {
  const booking = hotel.bookings.find((item) => item.id === id && item.email === user.email);
  if (!booking || booking.status !== 'PENDENTE_PAGAMENTO') throw new Error('A reserva não está pendente.');
  return booking;
}

// A demonstração vincula acompanhantes pelo nome. Reservas exige o UUID de Usuários.
export function addCompanion(user, id, name, authorized) {
  return changeHotel((hotel) => {
    const booking = pendingBooking(hotel, user, id);
    booking.companions ??= [];
    if (booking.payment?.id || !name || booking.companions.length >= booking.guests - 1) {
      throw new Error('Não foi possível incluir o hóspede nesta reserva.');
    }
    booking.companions.push({ id: crypto.randomUUID(), name, authorized });
  });
}

export function removeCompanion(user, id, companionId) {
  return changeHotel((hotel) => {
    const booking = pendingBooking(hotel, user, id);
    if (booking.payment?.id) throw new Error('A lista está fechada após registrar o pagamento.');
    booking.companions = (booking.companions ?? []).filter((guest) => guest.id !== companionId);
  });
}

export function scheduleExtra(user, id, extraId, date, time) {
  return changeHotel((hotel) => {
    const booking = pendingBooking(hotel, user, id);
    const extra = hotel.extras.find((item) => item.id === extraId);
    if (!extra || !date || !time || date < booking.checkIn || date >= booking.checkOut ||
        new Date(date + 'T' + time) <= new Date()) {
      throw new Error('Escolha um serviço e um horário futuro entre a entrada e a véspera da saída.');
    }
    booking.extra = { name: extra.name, date, time, total: 0 };
  });
}

export function payBooking(user, id, method) {
  return changeHotel((hotel) => {
    const booking = pendingBooking(hotel, user, id);
    if (!booking.extra) throw new Error('Agende o serviço extra antes de pagar.');
    if (!['PIX', 'CREDITO', 'DEBITO', 'DINHEIRO'].includes(method)) throw new Error('Selecione a forma de pagamento.');
    booking.payment = { method, total: booking.total, type: 'TOTAL', status: 'APROVADO', simulated: true };
    booking.status = 'CONFIRMADA';
  });
}

// Espelha o estado do gateway no fluxo local. Em produção, a confirmação pertence a Reservas.
export function updatePayment(user, id, payment) {
  return changeHotel((hotel) => {
    const booking = pendingBooking(hotel, user, id);
    booking.payment = { id: payment.id, method: payment.metodo, status: payment.status, total: booking.total, type: 'TOTAL' };
    if (payment.status === 'APROVADO') booking.status = 'CONFIRMADA';
  });
}

// Quartos guardam a chave estável da categoria. Reservas existentes guardam o próprio total.
function applyRoomCategory(room, category) {
  const { capacity, rate, accessible, description, amenities: features, photos, beds } = category;
  return {
    ...room, useCategory: true, category: category.id, capacity, rate, accessible, description, features,
    photo: photos[0], gallery: photos.slice(1).length ? photos.slice(1) : photos,
    beds: Object.entries(beds).filter(([, count]) => count > 0).map(([bed, count]) => count + ' × ' + bed).join(', '),
  };
}

export function saveRoom(data, id) {
  return changeHotel((hotel) => {
    const number = data.number.trim();
    const category = hotel.categories.find((item) => item.id === data.category);
    const index = hotel.rooms.findIndex((room) => room.id === id);
    if (!number || !category) throw new Error('Informe o número e a categoria do quarto.');
    if (hotel.rooms.some((room) => room.id !== id && room.number === number)) throw new Error('Já existe um quarto com esse número.');
    if (id !== undefined && index < 0) throw new Error('Quarto não encontrado.');
    const room = { ...hotel.rooms[index], id: id ?? Math.max(0, ...hotel.rooms.map((item) => item.id)) + 1,
      number, active: data.active, name: 'Quarto ' + number };
    const updated = applyRoomCategory(room, category);
    if (index < 0) hotel.rooms.push(updated);
    else hotel.rooms[index] = updated;
  });
}

export function saveCategory(data, id) {
  return changeHotel((hotel) => {
    const name = data.name.trim();
    if (!name || !Number.isSafeInteger(data.capacity) || data.capacity < 1 ||
        !Number.isSafeInteger(data.rate) || data.rate < 1 || !Number.isFinite(data.area) || data.area <= 0) {
      throw new Error('Informe nome, capacidade, área e diária válidos.');
    }
    if (hotel.categories.some((item) => item.id !== id && item.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
      throw new Error('Já existe uma categoria com esse nome.');
    }
    const index = hotel.categories.findIndex((item) => item.id === id);
    if (id !== undefined && index < 0) throw new Error('Categoria não encontrada.');
    const category = { ...data, name, id: id ?? crypto.randomUUID() };
    if (index < 0) hotel.categories.push(category);
    else hotel.categories[index] = category;
    hotel.rooms = hotel.rooms.map((room) => room.category === category.id ? applyRoomCategory(room, category) : room);
  });
}

export function removeCategory(id) {
  return changeHotel((hotel) => {
    if (hotel.rooms.some((room) => room.category === id)) throw new Error('Mude a categoria dos quartos associados antes de excluir.');
    hotel.categories = hotel.categories.filter((category) => category.id !== id);
  });
}

export function addExtra(name) {
  return changeHotel((hotel) => {
    if (!name) throw new Error('Informe o nome do serviço.');
    hotel.extras.push({ name, id: hotel.extras.at(-1).id + 1 });
  });
}

export function updateStay(id, action) {
  return changeHotel((hotel) => {
    const booking = hotel.bookings.find((item) => item.id === id);
    if (action === 'checkin' && booking?.status === 'CONFIRMADA') {
      booking.status = 'EM_HOSPEDAGEM';
      booking.actualCheckIn = today();
    } else if (action === 'checkout' && booking?.status === 'EM_HOSPEDAGEM') {
      booking.status = 'CHECKOUT_REALIZADO';
      booking.actualCheckOut = today();
    } else {
      throw new Error('A operação não está disponível para esta reserva.');
    }
  });
}
