import React, { useEffect, useState } from 'react';
import { matchPath, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthDialog from '../components/AuthDialog.jsx';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import Homepage from '../pages/Homepage.jsx';
import GuestBooking from '../pages/GuestBooking.jsx';
import RoomCatalog, { RoomDetails } from '../pages/RoomCatalog.jsx';
import AdminPanel from '../pages/AdminPanel.jsx';
import { buscarTipoQuarto } from '../services/quartos.js';
import { authenticateDemo, readSession, saveSession } from '../services/demoAuth.js';

export default function AppRoutes() {
  const [user, setUser] = useState(readSession);
  const [room, setRoom] = useState(null);
  const [roomLoading, setRoomLoading] = useState(true);
  const [roomError, setRoomError] = useState('');
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const adminLogin = pathname === '/admin/login';
  const adminPage = !adminLogin && Boolean(matchPath('/admin/*', pathname));
  const authPage = pathname === '/login' || pathname === '/cadastro' || adminLogin;
  const loggedPage = pathname === '/home-logado';
  const isAdmin = user?.role === 'admin';
  const home = isAdmin ? '/admin' : '/home-logado';
  const roomMatch = matchPath('/quartos/:room', pathname) ?? matchPath('/reserva/:room', pathname);
  const reservationPage = pathname === '/reserva' || Boolean(matchPath('/reserva/:room', pathname));
  const catalogPage = pathname === '/quartos' || Boolean(matchPath('/quartos/:room', pathname));

  const roomId = roomMatch?.params.room;

useEffect(() => {
  let active = true;

  setRoom(null);
  setRoomError('');

  if (!roomId) {
    setRoomLoading(false);
    return;
  }

  setRoomLoading(true);

  buscarTipoQuarto(roomId)
    .then(data => {
      if (active) setRoom(data);
    })
    .catch(error => {
      if (active) setRoomError(error.message);
    })
    .finally(() => {
      if (active) setRoomLoading(false);
    });

  return () => { active = false; };
}, [roomId]);

  useEffect(() => {
    if (!hash && (adminPage || catalogPage || reservationPage)) window.scrollTo(0, 0);
  }, [adminPage, catalogPage, reservationPage, pathname, search, hash]);

  async function authenticate(credentials) {
    const result = await authenticateDemo(credentials);
    if (result.error) return result.error;
    if (credentials.register) {
      navigate('/login', { replace: true, state: { ...state, registered: true } });
      return;
    }
    saveSession(result.user, credentials.remember);
    setUser(result.user);
    navigate(credentials.admin ? state?.adminReturnTo ?? '/admin' : state?.returnTo ?? '/home-logado', {
      replace: true, state: credentials.admin ? null : state?.dates,
    });
  }

  function logout() {
    saveSession(null);
    setUser(null);
    navigate('/', { replace: true });
  }

  if (adminPage) {
    if (!user) return <Navigate to="/admin/login" state={{ adminReturnTo: pathname }} replace />;
    return isAdmin ? <AdminPanel onLogout={logout} /> : <Navigate to={home} replace />;
  }
  // O histórico guarda apenas os filtros. O quarto é resolvido pelo parâmetro da URL.
  if (catalogPage || reservationPage) {
    if (reservationPage && !user) return <Navigate to="/login" replace state={{ returnTo: pathname, dates: state }} />;
    if (reservationPage && isAdmin) return <Navigate to={home} replace />;
    if (roomMatch && roomLoading) {
  return <p>Carregando acomodação...</p>;
}

if (roomMatch && (roomError || !room || room.id !== roomId)) {
  return <p>{roomError || 'Acomodação não encontrada.'}</p>;
}
    return <>
      <Header user={user} onLogout={logout} subpage />
      {reservationPage ? <GuestBooking key={pathname} user={user} dates={state} room={room} /> :
        room ? <RoomDetails key={room.id} room={room} dates={state} /> : <RoomCatalog dates={state} />}
      <Footer />
    </>;
  }
  if (!user && loggedPage) return <Navigate to="/login" replace />;
  if (user && (authPage || pathname === '/' || (isAdmin && loggedPage))) return <Navigate to={home} replace />;
  if (!authPage && !loggedPage && pathname !== '/') return <Navigate to="/" replace />;

  return <>
    <Homepage user={loggedPage ? user : null} onLogout={logout} />
    {authPage && <AuthDialog key={pathname} register={pathname === '/cadastro'} admin={adminLogin}
      navigationState={state} registered={state?.registered} onAdminLogin={() => navigate('/admin/login', { replace: true })}
      onClose={() => navigate('/', { replace: true })} onAuthenticate={authenticate} />}
  </>;
}
