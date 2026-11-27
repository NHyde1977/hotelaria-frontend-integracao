import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import AdminHeader from '../components/AdminHeader.jsx';
import Footer from '../components/Footer.jsx';
import { readHotel } from '../services/demoHotel.js';
import { buscarQuartoAdmin } from '../services/adminRooms.js';
import Homepage from './Homepage.jsx';
import { AdminRoomForm, AdminRoomList } from './AdminRooms.jsx';
import { AdminCategoryDelete, AdminCategoryForm, AdminCategoryList } from './AdminCategories.jsx';
import AdminOperations from './AdminOperations.jsx';
import { AdminReservationDetails, AdminReservationList } from './AdminReservations.jsx';
import './AdminPanel.css';

function RoomEditor() {
  const { id } = useParams();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function carregarQuarto() {
      setLoading(true);
      setError('');
      setRoom(null);

      try {
        const resultado = await buscarQuartoAdmin(id);

        if (active) {
          setRoom(resultado);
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

    carregarQuarto();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="admin-content">
        <p role="status">Carregando quarto...</p>
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="admin-content">
        <p role="alert" className="flow-error">
          {error || 'Quarto não encontrado.'}
        </p>
        <button
          className="button"
          type="button"
          onClick={() => window.location.assign('/admin/quartos')}
        >
          Voltar aos quartos
        </button>
      </main>
    );
  }

  return (
    <AdminRoomForm
  key={room.id}
  room={room}
/>
  );
}

function CategoryScreen({ hotel, editable = false }) {
  const { id } = useParams();
  const category = hotel.categories.find((item) => item.id === id);
  return category ? <AdminCategoryForm key={id + ':' + editable} hotel={hotel} category={category} readOnly={!editable} /> :
    <Navigate to="/admin/categorias" replace />;
}

export default function AdminPanel({ onLogout }) {
  const hotel = readHotel();
  const { state } = useLocation();

  // AppRoutes aplica o mesmo controle de acesso a toda a árvore administrativa.
  return <div className="admin-panel">
    <AdminHeader onLogout={onLogout} />
    {state?.notice && <p role="status" className="admin-notice">{state.notice}</p>}
    <Routes>
      <Route path="/admin" element={<Homepage admin />} />
      <Route path="/admin/quartos" element={<AdminRoomList />} />
      <Route path="/admin/quartos/cadastrar" element={<AdminRoomForm />} />
      <Route path="/admin/quartos/:id/editar" element={<RoomEditor />} />
      <Route path="/admin/categorias" element={<AdminCategoryList hotel={hotel} />} />
      <Route path="/admin/categorias/cadastrar" element={<AdminCategoryForm hotel={hotel} />} />
      <Route path="/admin/categorias/:id" element={<CategoryScreen hotel={hotel} />} />
      <Route path="/admin/categorias/:id/editar" element={<CategoryScreen hotel={hotel} editable />} />
      <Route path="/admin/categorias/:id/excluir" element={<AdminCategoryDelete hotel={hotel} />} />
      <Route path="/admin/reservas" element={<AdminReservationList />} />
      <Route path="/admin/reservas/:id" element={<AdminReservationDetails />} />
      <Route path="/admin/extras" element={<AdminOperations />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
    <Footer admin />
  </div>;
}
