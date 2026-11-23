import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { availableRooms, saveRoom, today } from '../services/demoHotel.js';

const base = '/admin/quartos';

// Disponibilidade e status são independentes: um quarto ativo pode estar ocupado.
function roomAvailability(hotel, date) {
  const next = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(next.getTime())) return new Set();
  next.setUTCDate(next.getUTCDate() + 1);
  return new Set(availableRooms(hotel, {
    checkIn: date, checkOut: next.toISOString().slice(0, 10), guests: 1,
  }).map((room) => room.id));
}

export function AdminRoomCards({ rooms, hotel, available = roomAvailability(hotel, today()), showCategory = true }) {
  if (!rooms.length) return <p role="status">Nenhum quarto encontrado.</p>;
  return <div className="admin-room-grid">{rooms.map((room) => <article className="admin-room" key={room.id}>
    <h2>Quarto {room.number}</h2>
    <p className="admin-strip">{available.has(room.id) ? 'Disponível' : 'Indisponível'}</p>
    <div className="admin-room-body">
      <p><strong>Status:</strong> {room.active ? 'Ativo' : 'Inativo'}</p>
      {showCategory && <p><strong>Categoria:</strong> {hotel.categories.find((category) => category.id === room.category)?.name}</p>}
      <Link className="button" to={base + '/' + room.id + '/editar'}>Editar</Link>
    </div>
  </article>)}</div>;
}

export function AdminRoomList({ hotel }) {
  const [date, setDate] = useState('');
  const [availability, setAvailability] = useState('');
  const [status, setStatus] = useState('');
  const available = roomAvailability(hotel, date || today());
  const rooms = hotel.rooms.filter((room) =>
    (!status || room.active === (status === 'active')) &&
    (!availability || available.has(room.id) === (availability === 'available')));
  return <main className="admin-content">
    <h1>Quartos</h1>
    <Link className="button" to={base + '/cadastrar'}>Cadastrar novo quarto</Link>
    <div className="admin-filters">
      <label>Data<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label>Disponibilidade<select value={availability} onChange={(event) => setAvailability(event.target.value)}>
        <option value="">Todas</option><option value="available">Disponível</option><option value="unavailable">Indisponível</option>
      </select></label>
      <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">Todos</option><option value="active">Ativo</option><option value="inactive">Inativo</option>
      </select></label>
    </div>
    <AdminRoomCards rooms={rooms} hotel={hotel} available={available} />
  </main>;
}

export function AdminRoomForm({ hotel, room }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  // O mesmo formulário grava um quarto novo ou atualiza o ID da rota.
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    try {
      saveRoom({ number: fields.get('number'), active: fields.get('status') === 'active', category: fields.get('category') }, room?.id);
      navigate(base, { state: { notice: room ? 'Quarto atualizado.' : 'Quarto cadastrado.' } });
    } catch (failure) {
      setError(failure.message);
    }
  }

  return <main className="admin-content admin-form-page">
    <h1>{room ? 'Editar quarto' : 'Cadastrar quarto'}</h1>
    <form className="admin-form" onSubmit={submit}>
      <label>Número<input name="number" defaultValue={room?.number} maxLength={16} required /></label>
      <fieldset className="admin-inline">
        <legend>Status</legend>
        <label><input type="radio" name="status" value="active" defaultChecked={room?.active !== false} /> Ativo</label>
        <label><input type="radio" name="status" value="inactive" defaultChecked={room?.active === false} /> Inativo</label>
      </fieldset>
      <label className="admin-short">Categoria<select name="category" defaultValue={room?.category ?? ''} required>
        <option value="">Selecione</option>{hotel.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {!hotel.categories.length && <Link to="/admin/categorias/cadastrar">Cadastre uma categoria primeiro</Link>}
      {error && <p role="alert" className="flow-error">{error}</p>}
      <div className="admin-actions"><Link to={base}>Voltar</Link><button className="button" type="submit">{room ? 'Salvar' : 'Cadastrar'}</button></div>
    </form>
  </main>;
}
