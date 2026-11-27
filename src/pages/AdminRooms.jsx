import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { availableRooms, today } from '../services/demoHotel.js';
import {
  listarQuartosAdmin,
  listarCategoriasAdmin,
  listarQuartosDisponiveisAdmin,
  cadastrarQuartoAdmin,
  atualizarQuartoAdmin
} from '../services/adminRooms.js';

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

export function AdminRoomCards({
  rooms,
  hotel,
  available = roomAvailability(hotel, today()),
  showCategory = true,
  disponibilidadeConhecida = true
}) {
  if (!rooms.length) return <p role="status">Nenhum quarto encontrado.</p>;
  return <div className="admin-room-grid">{rooms.map((room) => <article className="admin-room" key={room.id}>
    <h2>Quarto {room.number}</h2>
    <p className="admin-strip">
  {!disponibilidadeConhecida
    ? 'Disponibilidade não consultada'
    : available.has(room.id)
      ? 'Disponível'
      : 'Indisponível'}
</p>
    <div className="admin-room-body">
      <p><strong>Status:</strong> {room.active ? 'Ativo' : 'Inativo'}</p>
      {showCategory && (
  <p>
    <strong>Categoria:</strong>{' '}
    {room.categoryName ||
      hotel?.categories?.find(
        (category) => category.id === room.category
      )?.name ||
      'Não identificada'}
  </p>
)}
      <Link className="button" to={base + '/' + room.id + '/editar'}>Editar</Link>
    </div>
  </article>)}</div>;
}

export function AdminRoomList() {
  const [date, setDate] = useState('');
  const [availability, setAvailability] = useState('');
  const [status, setStatus] = useState('');
  const [quartos, setQuartos] = useState([]);
  const [quartosDisponiveis, setQuartosDisponiveis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [error, setError] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  useEffect(() => {
  let active = true;

  async function carregarQuartos() {
    setLoading(true);
    setError('');

    try {
      const resultado = await listarQuartosAdmin();

      if (active) {
        setQuartos(resultado);
      }
    } catch (failure) {
      if (active) {
        setError(failure.message);
      }
    } finally {
      if (active) {
        setLoading(false);
      }
    }
  }

  carregarQuartos();

  return () => {
    active = false;
  };
}, []);
useEffect(() => {
  let active = true;

  async function carregarDisponibilidade() {
    setLoadingAvailability(true);
    setAvailabilityError('');
    setQuartosDisponiveis([]);

    try {
      const checkIn = date || today();

      const next = new Date(checkIn + 'T00:00:00Z');
      next.setUTCDate(next.getUTCDate() + 1);

      const checkOut = next.toISOString().slice(0, 10);

      const resultado = await listarQuartosDisponiveisAdmin(
        checkIn,
        checkOut
      );

      if (active) {
        setQuartosDisponiveis(resultado);
      }
    } catch (failure) {
      if (active) {
        setAvailabilityError(failure.message);
      }
    } finally {
      if (active) {
        setLoadingAvailability(false);
      }
    }
  }

  carregarDisponibilidade();

  return () => {
    active = false;
  };
}, [date]);
  const available = new Set(
  quartosDisponiveis.map((room) => room.id)
);

const disponibilidadeConhecida =
  !loadingAvailability && !availabilityError;

const rooms = quartos.filter((room) =>
  (!status || room.active === (status === 'active')) &&
  (
    !availability ||
    !disponibilidadeConhecida ||
    available.has(room.id) === (availability === 'available')
  )
);
  return <main className="admin-content">
    <h1>Quartos</h1>
    <Link className="button" to={base + '/cadastrar'}>Cadastrar novo quarto</Link>
    <div className="admin-filters">
      <label>Data<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label>Disponibilidade<select
  value={availability}
  onChange={(event) => setAvailability(event.target.value)}
  disabled={!disponibilidadeConhecida}
>
        <option value="">Todas</option><option value="available">Disponível</option><option value="unavailable">Indisponível</option>
      </select></label>
      <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">Todos</option><option value="active">Ativo</option><option value="inactive">Inativo</option>
      </select></label>
    </div>
    {loading && (
  <p role="status">Carregando quartos...</p>
)}

{error && (
  <p role="alert" className="flow-error">
    {error}
  </p>
)}

{loadingAvailability && (
  <p role="status">Consultando disponibilidade...</p>
)}

{availabilityError && (
  <p role="alert" className="flow-error">
    {availabilityError}
  </p>
)}

{!loading && !error && (
  <AdminRoomCards
  rooms={rooms}
  available={available}
  disponibilidadeConhecida={disponibilidadeConhecida}
/>
)}
  </main>;
}

export function AdminRoomForm({ room }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [categorias, setCategorias] = useState([]);
  const [loadingCategorias, setLoadingCategorias] = useState(true);
  const [categoriasError, setCategoriasError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
  let active = true;

  async function carregarCategorias() {
    setLoadingCategorias(true);
    setCategoriasError('');

    try {
      const resultado = await listarCategoriasAdmin();

      if (active) {
        setCategorias(resultado);
      }
    } catch (failure) {
      if (active) {
        setCategoriasError(failure.message);
      }
    } finally {
      if (active) {
        setLoadingCategorias(false);
      }
    }
  }

  carregarCategorias();

  return () => {
    active = false;
  };
}, []);

  // O mesmo formulário grava um quarto novo ou atualiza o ID da rota.
  async function submit(event) {
  event.preventDefault();

  if (saving) return;

  setError('');

  if (loadingCategorias || categoriasError || !categorias.length) {
    setError('Não foi possível carregar as categorias.');
    return;
  }

  const fields = new FormData(event.currentTarget);

  const dados = {
    number: fields.get('number'),
    active: fields.get('status') === 'active',
    category: fields.get('category')
  };

  setSaving(true);

try {
  if (room) {
      await atualizarQuartoAdmin(room, dados);
    } else {
      await cadastrarQuartoAdmin(dados);
    }

    navigate(base, {
      state: {
        notice: room
          ? 'Quarto atualizado com sucesso.'
          : 'Quarto cadastrado com sucesso.'
      }
    });

  } catch (failure) {
  setError(failure.message);
} finally {
  setSaving(false);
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
      {loadingCategorias && (
  <p role="status">Carregando categorias...</p>
)}

{categoriasError && (
  <p role="alert" className="flow-error">
    {categoriasError}
  </p>
)}

{!loadingCategorias && !categoriasError && (
  <>
    <label className="admin-short">
      Categoria
      <select
        name="category"
        defaultValue={room?.category ?? ''}
        required
      >
        <option value="">Selecione</option>

        {categorias.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>

    {!categorias.length && (
      <p>Nenhuma categoria cadastrada no banco de dados.</p>
    )}
  </>
)}
      {error && <p role="alert" className="flow-error">{error}</p>}
      <div className="admin-actions">
  <Link to={base}>Voltar</Link>

  <button
    className="button"
    type="submit"
    disabled={
      saving ||
      loadingCategorias ||
      Boolean(categoriasError) ||
      !categorias.length
    }
  >
    {saving
      ? 'Salvando...'
      : room
        ? 'Salvar'
        : 'Cadastrar'}
  </button>
</div>
    </form>
  </main>;
}
