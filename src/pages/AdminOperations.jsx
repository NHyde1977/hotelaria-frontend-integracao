import React, { useState } from 'react';
import { addExtra, readHotel } from '../services/demoHotel.js';
import { money } from '../data/roomCatalog.js';

export default function AdminOperations() {
  const [extras, setExtras] = useState(() => readHotel().extras);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Trocar readHotel e addExtra pela listagem e pelo cadastro do serviço de Extras via gateway.
  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError('');
    setMessage('');
    try {
      setExtras(addExtra(new FormData(form).get('name').trim()).extras);
      setMessage('Serviço extra cadastrado.');
      form.reset();
    } catch (failure) {
      setError(failure.message);
    }
  }

  return <main className="admin-content">
    <h1>Extras</h1>
    <div className="reservation-table-wrap">
      <table><thead><tr><th>Serviço extra</th><th>Valor para o hóspede</th></tr></thead>
        <tbody>{extras.map((item) => <tr key={item.id}><td>{item.name}</td><td>{money(0)}</td></tr>)}</tbody>
      </table>
      {!extras.length && <p>Nenhum serviço cadastrado.</p>}
    </div>
    <form className="admin-form admin-extra-form" onSubmit={submit}>
      <h2>Cadastrar serviço extra</h2>
      <label>Nome do serviço<input name="name" maxLength="80" required /></label>
      {message && <p role="status">{message}</p>}
      {error && <p className="flow-error" role="alert">{error}</p>}
      <div className="admin-actions"><button className="button" type="submit">Cadastrar serviço extra</button></div>
    </form>
  </main>;
}
