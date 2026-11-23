import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { asset } from '../utils/asset.js';
import Icon from './Icon.jsx';

const links = [
  ['Home', '/admin'], ['Quartos', '/admin/quartos'], ['Categorias', '/admin/categorias'],
  ['Reservas', '/admin/reservas'], ['Extras', '/admin/extras'],
];

export default function AdminHeader({ onLogout }) {
  return <header className="admin-header">
    <Link to="/admin" className="logo" aria-label="Início administrativo"><Icon name="imgLogo" /></Link>
    <nav aria-label="Navegação administrativa">{links.map(([label, to]) =>
      <NavLink key={to} to={to} end={to === '/admin'}>{label}</NavLink>)}</nav>
    <details className="account-menu">
      <summary aria-label="Menu administrativo"><img src={asset('admin-avatar.png')} alt="" /><span>ADMIN</span><span className="account-chevron" aria-hidden="true" /></summary>
      <button type="button" onClick={onLogout}>Sair</button>
    </details>
  </header>;
}
