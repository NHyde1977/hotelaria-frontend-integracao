import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { money } from '../data/roomCatalog.js';
import { changeAdminStay, checkoutSummary, listAdminReservations, readAdminReservation, registerCheckoutBalance } from '../services/adminReservations.js';
import { bookingStatus } from '../services/demoHotel.js';
import { methods } from '../services/payments.js';
import { asset } from '../utils/asset.js';
import './AdminReservations.css';

const base = '/admin/reservas';
const statusText = (status) => bookingStatus[status] ?? ({ CANCELADA: 'Cancelada', FINALIZADA: 'Finalizada' })[status] ?? status;
const dateText = (date) => date?.slice(0, 10).split('-').reverse().join('/') || '—';

export function AdminReservationList() {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState({ id: '', checkIn: '', checkOut: '' });
  const [attempt, setAttempt] = useState(0);

  // O mesmo filtro funciona sobre o retorno de Reservas e sobre os dados locais.
  useEffect(() => {
    const controller = new AbortController();
    listAdminReservations(controller.signal).then((items) => {
      if (!controller.signal.aborted) setRecords(items);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [attempt]);

  const filtered = records?.filter((item) =>
    item.id.toLowerCase().includes(query.id) &&
    (!query.checkIn || item.checkIn === query.checkIn) &&
    (!query.checkOut || item.checkOut === query.checkOut));

  return <main className="admin-content admin-reservations">
    <h1>Reservas</h1>
    <form className="admin-filters reservation-filters" onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      setQuery({ id: fields.get('id').trim().toLowerCase(), checkIn: fields.get('checkIn'), checkOut: fields.get('checkOut') });
    }}>
      <label><span><img src={asset('admin-reservation-calendar.svg')} alt="" /> Check-out</span><input type="date" name="checkOut" /></label>
      <label><span><img src={asset('admin-reservation-calendar.svg')} alt="" /> Check-in</span><input type="date" name="checkIn" /></label>
      <label>Número da reserva<input name="id" placeholder="Informe o nº da reserva" /></label>
      <button className="button" type="submit">Buscar</button>
    </form>
    {error ? <><p role="alert">{error}</p><button className="button" type="button" onClick={() => {
      setError(''); setAttempt((value) => value + 1);
    }}>Tentar novamente</button></> : !records ? <p role="status">Carregando reservas…</p> :
      <div className="reservation-table-wrap">
        <table><thead><tr><th>Nome</th><th>Reserva</th><th>Quarto</th><th>Tipo</th><th>Status</th><th>Check-in</th><th>Check-out</th><th>Detalhes</th></tr></thead>
          <tbody>{filtered.map((item) => <tr key={item.id}>
            <td>{item.guestName ?? '—'}</td><td>{item.id}</td><td>{item.roomNumber ?? '—'}</td>
            <td>{item.categoryName ?? '—'}</td><td>{statusText(item.status)}</td><td>{dateText(item.checkIn)}</td><td>{dateText(item.checkOut)}</td>
            <td><Link to={base + '/' + encodeURIComponent(item.id)} aria-label={'Ver detalhes da reserva ' + item.id}>
              <img src={asset('admin-reservation-search.svg')} alt="" />
            </Link></td>
          </tr>)}</tbody>
        </table>
        {!filtered.length && <p role="status">Nenhuma reserva encontrada.</p>}
      </div>}
  </main>;
}

function CheckoutDialog({ booking, onClose, onComplete }) {
  const dialog = useRef(null);
  const [method, setMethod] = useState('PIX');
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    let active = true;
    element.showModal();
    checkoutSummary(booking).then((value) => { if (active) setSummary(value); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; element.close(); };
  }, [booking]);

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setError('');
    setBusy(true);
    try {
      // Reconsulta antes de finalizar e mantém o modal aberto enquanto o saldo estiver pendente.
      const fresh = await checkoutSummary(booking);
      if (!fresh.pending && fresh.balance === 0 && summary && !summary.pending && summary.balance === 0) {
        onComplete(await changeAdminStay(booking.id, 'checkout'));
        return;
      }
      setSummary(summary && !summary.pending && summary.balance > 0 && fresh.balance > 0 && !fresh.pending
        ? await registerCheckoutBalance(booking, method) : fresh);
    } catch (failure) {
      setError(failure.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <dialog className="payment-dialog" ref={dialog} aria-labelledby="checkout-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <button className="payment-close" type="button" aria-label="Fechar" disabled={busy} onClick={onClose}>×</button>
    <form onSubmit={submit}>
      <section>
        <img className="payment-logo" src={asset('imgLogo.svg')} alt="Vista do Paraíso" />
        <h2 id="checkout-title">Pagamento do check-out</h2>
        {!summary && !error && <p role="status">Consultando pagamentos…</p>}
        {summary?.pending && <p role="status">Há um pagamento aguardando aprovação.</p>}
        {summary?.balance > 0 && !summary.pending && <label>Forma de pagamento<select value={method} onChange={(event) => setMethod(event.target.value)}>
          {Object.entries(methods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>}
        {error && <p role="alert" className="flow-error">{error}</p>}
        <button className="button" disabled={busy || (!summary && !error)} type="submit">
          {busy ? 'Aguarde…' : !summary || summary.pending ? 'Consultar pagamento' : summary.balance ? 'Registrar pagamento do saldo' : 'Confirmar check-out'}
        </button>
      </section>
      <aside className="payment-summary">
        <h3>Fechamento da hospedagem</h3>
        <dl><dt>Total da reserva</dt><dd>{money(booking.total)}</dd><dt>Valor pago</dt><dd>{summary ? money(summary.paid) : '—'}</dd></dl>
        <p>Saldo</p><strong>{summary ? money(summary.balance) : '—'}</strong>
        <img src={asset('payment-imgFileLinesSolid1.svg')} alt="" />
      </aside>
    </form>
  </dialog>;
}

export function AdminReservationDetails() {
  const { id } = useParams();
  return <ReservationDetails key={id} id={id} />;
}

function ReservationDetails({ id }) {
  const [booking, setBooking] = useState(null);
  const [checkout, setCheckout] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    readAdminReservation(id, controller.signal).then((value) => {
      if (!controller.signal.aborted) setBooking(value);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [id]);

  async function checkIn() {
    setBusy(true);
    setError('');
    try {
      setBooking(await changeAdminStay(id, 'checkin'));
      setNotice('Check-in realizado.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="admin-content admin-reservation-detail">
    <h1>Detalhes da reserva</h1>
    <Link to={base}>Voltar às reservas</Link>
    {error && <p role="alert" className="flow-error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!booking && !error && <p role="status">Carregando reserva…</p>}
    {booking && <>
      <section className="reservation-detail-section">
        <h2>Reserva {booking.id}</h2>
        <dl><dt>Titular</dt><dd>{booking.guestName ?? '—'}</dd><dt>Quarto</dt><dd>{booking.roomNumber ?? '—'} {booking.categoryName && '· ' + booking.categoryName}</dd>
          <dt>Status</dt><dd>{statusText(booking.status)}</dd><dt>Check-in previsto</dt><dd>{dateText(booking.checkIn)}</dd>
          <dt>Check-out previsto</dt><dd>{dateText(booking.checkOut)}</dd><dt>Check-in realizado</dt><dd>{dateText(booking.actualCheckIn)}</dd>
          <dt>Check-out realizado</dt><dd>{dateText(booking.actualCheckOut)}</dd><dt>Total da reserva</dt><dd>{money(booking.total)}</dd></dl>
      </section>
      <section className="reservation-detail-section"><h2>Acompanhantes</h2>
        {booking.companions?.length ? <ul>{booking.companions.map((item) => <li key={item.id}>{item.name} · Check-in autorizado: {item.authorized ? 'Sim' : 'Não'}</li>)}</ul> : <p>Nenhum acompanhante cadastrado.</p>}
      </section>
      {booking.extra && <section className="reservation-detail-section"><h2>Serviço extra</h2>
        <p>{booking.extra.name} · {dateText(booking.extra.date)} às {booking.extra.time} · {money(booking.extra.total)}</p></section>}
      <div className="admin-actions">
        {booking.status === 'CONFIRMADA' && <button className="button" type="button" disabled={busy} onClick={checkIn}>Check-in</button>}
        {booking.status === 'EM_HOSPEDAGEM' && <button className="button" type="button" onClick={() => setCheckout(true)}>Check-out</button>}
      </div>
      {checkout && <CheckoutDialog booking={booking} onClose={() => setCheckout(false)} onComplete={(value) => {
        setBooking(value); setCheckout(false); setNotice('Check-out realizado.');
      }} />}
    </>}
  </main>;
}
