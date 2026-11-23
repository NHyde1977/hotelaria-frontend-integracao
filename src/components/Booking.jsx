import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { readHotel } from '../services/demoHotel.js';
import Icon from './Icon.jsx';

export default function Booking({ loggedIn }) {
  const navigate = useNavigate();
  const [categories] = useState(() => readHotel().categories);
  const [checkIn, setCheckIn] = useState('');
  const [message, setMessage] = useState('');
  function search(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (fields.get('checkout') <= checkIn) {
      setMessage('Informe uma data de check-out posterior ao check-in.');
      return;
    }
    if (loggedIn) {
      navigate('/quartos', { state: { checkIn, checkOut: fields.get('checkout'), category: fields.get('categoria'), guests: Number(fields.get('pessoas')) } });
      return;
    }
    setMessage('Veja as acomodações abaixo. A disponibilidade por data ainda depende da integração com o sistema de reservas.');
    document.getElementById('quartos').scrollIntoView({ block: 'start' });
  }
  return <form className="booking container" id="reserva" onSubmit={search} onChange={() => setMessage('')}>
    <label><span><Icon name="imgVector4" />Local</span><select className="location" name="local"><option>{loggedIn ? 'BA' : 'RJ'}</option></select></label>
    <label><span><Icon name="imgVector5" />Tipo de Quarto</span><select className="category" name="categoria" defaultValue=""><option value="">Categoria</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label><span><Icon name="imgVector3" />Pessoas</span><select className="guests" name="pessoas" defaultValue={loggedIn ? '04' : '01'}>{['01', '02', '03', '04'].map((count) => <option key={count}>{count}</option>)}</select></label>
    <label><span><Icon name="imgVector1" />Check in</span><span className="date"><Icon name="imgCalendar" /><input aria-label="Data de check-in" name="checkin" type="date" required value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></span></label>
    <label><span><Icon name="imgVector1" />Check out</span><span className="date"><Icon name="imgCalendar" /><input aria-label="Data de check-out" name="checkout" type="date" required min={checkIn || undefined} /></span></label>
    <button className="button search" type="submit">Buscar</button>
    {message && <p className="booking-message" role="status">{message}</p>}
  </form>;
}
