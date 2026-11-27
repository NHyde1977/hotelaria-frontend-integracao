import React, { useEffect, useState } from 'react';
import {
  listarTiposQuarto,
  listarQuartosDisponiveis
} from '../services/quartos.js';

import {
  criarReserva,
  listarMinhasReservas,
  buscarReserva
} from '../services/reservas.js';
import {
  listarExtrasGratuitos,
  agendarExtra
} from '../services/extras.js';
import { Link, useSearchParams } from 'react-router-dom';
import PaymentDialog from '../components/PaymentDialog.jsx';
import { amenities, roomPath } from '../data/roomCatalog.js';
import { methods } from '../services/payments.js';
import {
  addCompanion, availableRooms, bookingStatus, createBooking, readHotel, removeCompanion, scheduleExtra, today,
} from '../services/demoHotel.js';
import './HotelFlow.css';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatDate = (date) => date.split('-').reverse().join('/');

export default function GuestBooking({ user, dates, room }) {
  const [hotel, setHotel] = useState(readHotel);
  const [catalogo, setCatalogo] = useState([]);
  const [disponiveis, setDisponiveis] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [saving, setSaving] = useState(false);
  const [extras, setExtras] = useState([]);
  const [loadingExtras, setLoadingExtras] = useState(true);
  const [savingExtra, setSavingExtra] = useState(false);
  const [params, setParams] = useSearchParams();
  const [checkIn, setCheckIn] = useState(dates?.checkIn ?? '');
  const [checkOut, setCheckOut] = useState(dates?.checkOut ?? '');
  const [adults, setAdults] = useState(dates?.guests ?? 1);
  const [children, setChildren] = useState(0);
  const [category, setCategory] = useState(dates?.category ?? '');
  const [message, setMessage] = useState('');
  const [paymentId, setPaymentId] = useState(null);
  const criteria = { checkIn, checkOut, guests: Number(adults) + Number(children), category: room?.category ?? category };
  const validDates = checkIn >= today() && checkOut > checkIn;
  
useEffect(() => {
  let active = true;

  listarTiposQuarto()
    .then(data => {
      if (active) setCatalogo(data);
    })
    .catch(error => {
      if (active) setMessage(error.message);
    });

  return () => { active = false; };
}, []);

useEffect(() => {
  let active = true;

  setDisponiveis([]);

  if (!validDates) {
    setLoading(false);
    return;
  }

  setLoading(true);
  setMessage('');

  listarQuartosDisponiveis(checkIn, checkOut)
    .then(data => {
      if (active) setDisponiveis(data);
    })
    .catch(error => {
      if (active) setMessage(error.message);
    })
    .finally(() => {
      if (active) setLoading(false);
    });

  return () => { active = false; };
}, [checkIn, checkOut, validDates]);

const rooms = validDates && criteria.guests >= 1
  ? disponiveis.filter(option =>
      (!criteria.category ||
        option.category === String(criteria.category)) &&
      option.capacity >= criteria.guests
    )
  : [];

  
useEffect(() => {
  let active = true;

  setLoadingBookings(true);
  setBookings([]);

  listarMinhasReservas(user)
    .then(data => {
      if (active) setBookings(data);
    })
    .catch(error => {
      if (active) setMessage(error.message);
    })
    .finally(() => {
      if (active) setLoadingBookings(false);
    });

  return () => { active = false; };
}, [user.id, user.token]);


useEffect(() => {
  let active = true;

  setLoadingExtras(true);

  listarExtrasGratuitos(user.token)
    .then(data => {
      if (active) setExtras(data);
    })
    .catch(error => {
      if (active) setMessage(error.message);
    })
    .finally(() => {
      if (active) setLoadingExtras(false);
    });

  return () => { active = false; };
}, [user.token]);


  // A confirmação só resolve reservas do hóspede ativo e do quarto informado na URL.
  const current = bookings.find((booking) => booking.id === params.get('confirmar') && (!room || booking.roomId === room.id));
  const paymentBooking = bookings.find((booking) => booking.id === paymentId);
  const nights = validDates ? (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000 : 0;

  function submit(event, operation) {
    event.preventDefault();
    try {
      setHotel(operation(new FormData(event.currentTarget)));
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    }
  }

  // A confirmação usa o UUID atribuído no salvamento e pode ser reaberta pela URL.
  
async function reserve(event) {
  event.preventDefault();

  if (saving || loading || loadingBookings) return;

  if (!validDates) {
    setMessage('Informe um período válido para a hospedagem.');
    return;
  }

  if (criteria.guests !== 1) {
    setMessage(
      'Nesta versão, a reserva pelo site está disponível apenas para o hóspede titular.'
    );
    return;
  }

  const fields = new FormData(event.currentTarget);
  const tipoQuartoId = String(room?.id ?? fields.get('room') ?? '');

  if (!rooms.some(option => option.id === tipoQuartoId)) {
    setMessage('Selecione um tipo de quarto disponível.');
    return;
  }

  setSaving(true);
  setMessage('');

  try {
    const reserva = await criarReserva({
      tipoQuartoId,
      checkIn,
      checkOut,
      usuarioId: user.id,
      token: user.token
    });

    setParams({ confirmar: reserva.id });

    try {
      const booking = await buscarReserva(reserva.id, user);

      setBookings(previous => [
        booking,
        ...previous.filter(item => item.id !== booking.id)
      ]);
    } catch (error) {
      setMessage(
        `Reserva ${reserva.id} criada com sucesso, mas não foi possível carregar seus detalhes. Atualize a página antes de tentar novamente.`
      );
    }
  } catch (error) {
    setMessage(error.message);
  } finally {
    setSaving(false);
  }
}


async function agendarServico(event, booking) {
  event.preventDefault();

  if (savingExtra || loadingExtras) return;

  const fields = new FormData(event.currentTarget);

  const servicoExtraId = String(fields.get('extra') ?? '');
  const date = String(fields.get('date') ?? '');
  const time = String(fields.get('time') ?? '');

  if (!extras.some(extra => extra.id === servicoExtraId)) {
    setMessage('Selecione um serviço extra disponível.');
    return;
  }

  if (!date || date < booking.checkIn || date > booking.checkOut) {
    setMessage('Informe uma data dentro do período da hospedagem.');
    return;
  }

  if (!time) {
    setMessage('Informe o horário do agendamento.');
    return;
  }

  setSavingExtra(true);
  setMessage('');

  try {
    const agendamento = await agendarExtra({
      servicoExtraId,
      reservaId: booking.id,
      date,
      time,
      quantidadePessoas: 1,
      token: user.token
    });

    const servico = extras.find(
      extra => extra.id === servicoExtraId
    );

    const extra = {
      id: agendamento.id,
      serviceId: servicoExtraId,
      name: servico.name,
      date: agendamento.dataAgendamento.slice(0, 10),
      time: agendamento.horaInicio.slice(0, 5),
      endTime: agendamento.horaFim.slice(0, 5),
      status: agendamento.status,
      price: 0,
      guests: agendamento.quantidadePessoas
    };

    setBookings(previous => previous.map(item =>
      item.id === booking.id
        ? {
            ...item,
            extra,
            extras: [...(item.extras ?? []), extra]
          }
        : item
    ));

  } catch (error) {
    setMessage(error.message);
  } finally {
    setSavingExtra(false);
  }
}


async function atualizarPagamento(pagamento) {
  const reservaId = pagamento.reservationId;

  setBookings(previous => previous.map(item =>
    item.id === reservaId
      ? {
          ...item,
          payment: pagamento,
          payments: [
            pagamento,
            ...(item.payments ?? []).filter(
              p => p.id !== pagamento.id
            )
          ]
        }
      : item
  ));

  setPaymentId(null);
  setMessage('');

  try {
    const booking = await buscarReserva(
      reservaId,
      user
    );

    setBookings(previous => previous.map(item =>
      item.id === booking.id ? booking : item
    ));

  } catch (error) {
    setMessage(
      'Pagamento registrado, mas não foi possível atualizar os dados da reserva. Recarregue a página.'
    );
  }
}

const operacoesComplementaresIntegradas = false;

  return <main className="hotel-flow">
    <div className="flow-heading reservation-heading">
      <Link to={room ? '/quartos/' + roomPath(room) : '/quartos'} state={dates}>Voltar aos quartos</Link>
      <h1>{current ? 'Confirmar reserva' : room ? 'Gravar reserva' : 'Minhas reservas'}</h1>
      {room && <Link to="/reserva">Minhas reservas</Link>}
    </div>
    {message && <p className="flow-error" role="alert">{message}</p>}
    {loadingBookings && (
  <p role="status">Carregando suas reservas...</p>
)}
    {(current ? [current] : room ? [] : bookings).map((booking) => <article className="flow-card" key={booking.id}>
      <h2>{booking.roomName}</h2>
      <p><strong>{bookingStatus[booking.status] ?? booking.status}</strong> · {formatDate(booking.checkIn)} a {formatDate(booking.checkOut)} · {booking.guests} hóspede(s)</p>
      <p>Reserva {booking.id}</p>
      {current && <>
        <p>Número de diárias: {(Date.parse(booking.checkOut) - Date.parse(booking.checkIn)) / 86400000}</p>
        <h3>Dados do titular</h3>
        <p><strong>Nome completo:</strong> {booking.guestName}</p>
        <h3>Lista de hóspedes</h3>
        {(booking.companions ?? []).map((companion) => <p key={companion.id}>
          {companion.name} · Check-in autorizado: {companion.authorized ? 'Sim' : 'Não'}
          {operacoesComplementaresIntegradas && booking.status === 'PENDENTE_PAGAMENTO' && !booking.payment?.id && <button className="button" type="button"
            onClick={() => {
              try { setHotel(removeCompanion(user, booking.id, companion.id)); setMessage(''); }
              catch (error) { setMessage(error.message); }
            }}>Remover</button>}
        </p>)}
        {operacoesComplementaresIntegradas && booking.status === 'PENDENTE_PAGAMENTO' && !booking.payment?.id && booking.guests > 1 + (booking.companions?.length ?? 0) &&
          <form onSubmit={(event) => submit(event, (fields) => {
            const result = addCompanion(user, booking.id, fields.get('name').trim(), fields.has('authorized'));
            event.currentTarget.reset();
            return result;
          })}>
            <label>Nome completo do hóspede<input name="name" maxLength="80" required /></label>
            <label className="companion-check"><input name="authorized" type="checkbox" /> Autorizado a realizar check-in</label>
            <button className="button" type="submit">Cadastrar hóspede</button>
          </form>}
      </>}
      
{(booking.extras ?? []).map(extra => (
  <div key={extra.id}>
    <h3>Serviço extra agendado</h3>

    <p>
      <strong>{extra.name}</strong>
    </p>

    <p>
      Data: {formatDate(extra.date)}
    </p>

    <p>
      Horário: {extra.time} às {extra.endTime}
    </p>

    <p>
      Quantidade de pessoas: {extra.guests}
    </p>

    <p>
      Status: {extra.status}
    </p>

    <p>
      Valor: {currency.format(extra.price / 100)}
    </p>
  </div>
))}

      <p><strong>Total da hospedagem: {currency.format(booking.total / 100)}</strong></p>
      {booking.payment && <p>Pagamento integral via {methods[booking.payment.method]} · {
        !booking.payment.id ? 'Simulado' : booking.payment.status === 'PENDENTE' ?
          'Aguardando aprovação' : booking.payment.status === 'APROVADO' ? 'Aprovado' : booking.payment.status
      }</p>}
      
{booking.status === 'PENDENTE_PAGAMENTO' &&
  !booking.extra && (
    <form onSubmit={event => agendarServico(event, booking)}>

      <h3>Agendar serviço extra gratuito</h3>

      {loadingExtras && (
        <p role="status">Carregando serviços extras...</p>
      )}

      {!loadingExtras && extras.length === 0 && (
        <p>Nenhum serviço extra gratuito disponível.</p>
      )}

      <div className="flow-fields">

        <label>
          Serviço extra
          <select
            name="extra"
            required
            defaultValue=""
            disabled={loadingExtras || savingExtra}
          >
            <option value="">Selecione</option>

            {extras.map(extra => (
              <option key={extra.id} value={extra.id}>
                {extra.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Data do serviço
          <input
            name="date"
            type="date"
            min={booking.checkIn}
            max={booking.checkOut}
            required
          />
        </label>

        <label>
          Horário
          <input
            name="time"
            type="time"
            required
          />
        </label>

      </div>

      <button
        className="button"
        type="submit"
        disabled={
          loadingExtras ||
          savingExtra ||
          extras.length === 0
        }
      >
        {savingExtra ? 'Agendando...' : 'Agendar extra'}
      </button>

    </form>
)}


{booking.status === 'PENDENTE_PAGAMENTO' &&
  booking.extra &&
  booking.payment?.status !== 'APROVADO' && (
    <button
      className="button"
      type="button"
      onClick={() => setPaymentId(booking.id)}
    >
      {booking.payment?.status === 'PENDENTE'
        ? 'Consultar pagamento'
        : 'Pagamento'}
    </button>
)}

{booking.status === 'PENDENTE_PAGAMENTO' &&
  booking.payment?.status === 'APROVADO' && (
    <p role="status">
      Pagamento aprovado. Aguardando confirmação da reserva.
    </p>
)}

    </article>)}
    
{paymentBooking && (
  <PaymentDialog
    user={user}
    booking={paymentBooking}
    onClose={() => setPaymentId(null)}
    onPaid={atualizarPagamento}
  />
)}

    {!current && <form className="flow-card reservation-form" onSubmit={reserve}>
      {room ? <p><strong>Tipo de quarto:</strong> {room.name}</p> : <h2>Nova reserva</h2>}
      <div className="flow-fields">
        <label>Data de check-in<input type="date" min={today()} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} required /></label>
        <label>Data de check-out<input type="date" min={checkIn || today()} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} required /></label>
        <label>Adultos<input type="number" min="1" max={room?.capacity} value={adults} onChange={(event) => setAdults(event.target.value)} required /></label>
        <label>Crianças<input type="number" min="0" max={room ? room.capacity - 1 : undefined} value={children} onChange={(event) => setChildren(event.target.value)} required /></label>
        {!room && <label>Categoria<select name="category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Todas</option>{catalogo.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      </div>
      {room ? <>
        <p>Acessibilidade: {room.accessible ? 'Sim' : 'Não'}</p>
        {(room.features?.length ?? Boolean(room.slug)) > 0 && <><h3>Comodidades</h3><ul className="reservation-amenities">
          {(room.features ?? amenities.map(([label]) => label)).map((label) => <li key={label}>{label}</li>)}
        </ul></>}
        <div className="flow-fields"><p>Valor da diária: <strong>{currency.format(room.rate / 100)}</strong></p>
          <p>Valor total da estadia: <strong>{nights ? currency.format(nights * room.rate / 100) : '—'}</strong></p></div>
      </> : <label>Quarto<select name="room" required defaultValue=""><option value="">Selecione</option>{rooms.map((option) => <option key={option.id} value={option.id}>{option.name} · {currency.format(option.rate / 100)} por diária</option>)}</select></label>}
      {loading && <p role="status">Consultando disponibilidade...</p>}

{!loading && validDates &&
  !(room ? rooms.some(option => option.id === room.id) : rooms.length) &&
  <p>Quarto indisponível para as datas ou a ocupação selecionada.</p>}
      {checkIn && checkOut && checkOut <= checkIn && <p>Selecione uma data de saída posterior à entrada.</p>}
      
<button
  className="button"
  type="submit"
  disabled={
    saving ||
    loading ||
    loadingBookings ||
    Boolean(params.get('confirmar')) ||
    !(room
      ? rooms.some(option => option.id === room.id)
      : rooms.length)
  }
>
  {saving
    ? 'Gravando reserva...'
    : room
      ? 'Reservar'
      : 'Criar reserva'}
</button>
    </form>}
  </main>;
}
