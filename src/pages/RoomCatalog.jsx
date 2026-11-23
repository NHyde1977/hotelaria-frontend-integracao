import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { amenities, money, roomPath } from '../data/roomCatalog.js';
import { availableRooms, readHotel, today } from '../services/demoHotel.js';
import { asset } from '../utils/asset.js';
import './RoomFlow.css';
// O catálogo de quartos é exibido na página inicial e na página de quartos. A página de detalhes do quarto é acessada a partir do catálogo.
export default function RoomCatalog({ dates }) {
  const [hotel] = useState(readHotel);
  const [checkIn, setCheckIn] = useState(dates?.checkIn ?? '');
  const [checkOut, setCheckOut] = useState(dates?.checkOut ?? '');
  const [category, setCategory] = useState(dates?.category ?? '');
  const [guests, setGuests] = useState(dates?.guests ?? '');
  const [accessible, setAccessible] = useState(false);

  // Uma busca sem datas mostra o catálogo. A disponibilidade é conferida novamente ao gravar.
  const criteria = { checkIn, checkOut, category, guests: Number(guests) || 1 };
  const validDates = checkIn >= today() && checkOut > checkIn;
  const rooms = (validDates ? availableRooms(hotel, criteria) : hotel.rooms.filter(
    (room) => room.active !== false && (!category || room.category === category) && room.capacity >= criteria.guests,
  )).filter((room) => !accessible || room.accessible);

  return <main className="room-catalog">
    <section className="catalog-hero" style={{ backgroundImage: 'url(' + asset('catalog-imgVideo.png') + ')' }}>
      <div><h1>Quartos</h1><p>Explore as acomodações do Vista do Paraíso e encontre o quarto para a sua estadia.</p>
        <a href="#catalogo" aria-label="Ir para a lista de quartos"><img src={asset('catalog-imgScrollDown.svg')} alt="" /></a>
      </div>
    </section>
    <section id="catalogo" className="catalog-content" aria-label="Lista de quartos">
      <div className="catalog-filters">
        <label>Check-in<input type="date" min={today()} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
        <label>Check-out<input type="date" min={checkIn || today()} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
        <label>Categoria<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Todas</option>{hotel.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Capacidade<input type="number" min="1" value={guests} onChange={(event) => setGuests(event.target.value)} /></label>
        <label className="accessible-filter"><input type="checkbox" checked={accessible} onChange={(event) => setAccessible(event.target.checked)} /> Quartos com acessibilidade</label>
      </div>
      {(checkIn || checkOut) && !validDates && <p>Informe datas válidas para consultar disponibilidade.</p>}
      {!rooms.length && <p role="status">Nenhum quarto encontrado para estes filtros.</p>}
      {rooms.map((room) => <article className="catalog-room" key={room.id}>
        {room.photo && <img className="catalog-room-photo" src={asset(room.photo)} alt={'Quarto ' + room.name} />}
        <div>
          <h2>{room.name}</h2>
          {room.accessible && <p className="room-strip">Quarto com acessibilidade</p>}
          <p>Capacidade máxima: {room.capacity} pessoas</p>
          <p>{room.description}</p><strong>{money(room.rate)} por diária</strong>
          <div className="room-actions">
            <Link className="button" to={'/reserva/' + roomPath(room)} state={criteria}>Reservar</Link>
            <Link className="button" to={'/quartos/' + roomPath(room)} state={criteria}>Ver detalhes</Link>
          </div>
        </div>
      </article>)}
    </section>
  </main>;
}
// A página de detalhes do quarto exibe as informações do quarto selecionado. O usuário pode voltar para o catálogo ou iniciar a reserva.
export function RoomDetails({ room, dates }) {
  const [selected, setSelected] = useState(0);
  const gallery = room.gallery ?? (room.photo ? [room.photo] : []);
  const features = room.features ?? (room.slug ? amenities.map(([name]) => name) : []);

  // O slug da rota identifica a acomodação. A página de reserva recebe o mesmo identificador.
  return <main className="room-details">
    <h1>Quarto {room.name}</h1>
    {gallery.length > 0 && <div className="room-gallery">
      <img src={asset(gallery[selected])} alt={'Quarto ' + room.name + ', foto ' + (selected + 1)} />
      {gallery.length > 1 && <div className="gallery-controls">{gallery.map((photo, index) =>
        <button key={photo} type="button" aria-label={'Ver foto ' + (index + 1)} aria-pressed={index === selected} onClick={() => setSelected(index)} />)}</div>}
    </div>}
    {room.accessible && <p className="room-strip">Quarto com acessibilidade</p>}
    {room.slug === 'deluxe' && <p className="room-strip">Quarto amplo</p>}
    <div className="room-detail-content">
      <p><strong>Capacidade máxima: {room.capacity} pessoas{room.beds && ' · ' + room.beds}</strong></p>
      <p>{room.description}</p>
      {features.length > 0 && <><h2>Comodidades</h2><ul>{features.map((label) => {
        const icon = amenities.find(([name]) => name === label)?.[1];
        return <li key={label}>{icon && <img src={asset(icon)} alt="" />}{label}</li>;
      })}</ul></>}
      <p className="room-rate">Diária: {money(room.rate)}</p>
      <div className="room-actions"><Link className="button" to={'/reserva/' + roomPath(room)} state={dates}>Reservar</Link><Link className="button" to="/quartos" state={dates}>Ver outros quartos</Link></div>
    </div>
  </main>;
}
