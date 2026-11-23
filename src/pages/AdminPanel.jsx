import React from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import AdminHeader from '../components/AdminHeader.jsx';
import Footer from '../components/Footer.jsx';
import { readHotel } from '../services/demoHotel.js';
import Homepage from './Homepage.jsx';
import { AdminRoomForm, AdminRoomList } from './AdminRooms.jsx';
import { AdminCategoryDelete, AdminCategoryForm, AdminCategoryList } from './AdminCategories.jsx';
import AdminOperations from './AdminOperations.jsx';
import { AdminReservationDetails, AdminReservationList } from './AdminReservations.jsx';
import './AdminPanel.css';

function RoomEditor({ hotel }) {
  const { id } = useParams();
  const room = hotel.rooms.find((item) => String(item.id) === id);
  return room ? <AdminRoomForm key={room.id} hotel={hotel} room={room} /> : <Navigate to="/admin/quartos" replace />;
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
      <Route path="/admin/quartos" element={<AdminRoomList hotel={hotel} />} />
      <Route path="/admin/quartos/cadastrar" element={<AdminRoomForm hotel={hotel} />} />
      <Route path="/admin/quartos/:id/editar" element={<RoomEditor hotel={hotel} />} />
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
