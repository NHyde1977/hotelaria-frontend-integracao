import React from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { asset } from '../utils/asset.js';

const nav = [['Home', '#home'], ['Explore', '#instalacoes'], ['Quartos', '#quartos'], ['Sobre', '#sobre'], ['Contatos', '#contatos'], ['Extras', '#instalacoes']];

export default function Header({ user, onLogout, subpage = false }) {
  const home = user ? '/home-logado' : '/';
  return <header id="home">
      {subpage ? <Link className="logo" to={home} aria-label="Vista do Paraíso, início"><Icon name="imgLogo" /></Link> :
        <a className="logo" href="#home" aria-label="Vista do Paraíso, início"><Icon name="imgLogo" /></a>}
      <nav aria-label="Navegação principal">{nav.filter(([label]) => !user || label !== 'Extras').map(([label, href]) =>
        label === 'Quartos' && subpage ? <Link key={label} to="/quartos">{label}</Link> :
          <a key={label} href={subpage ? home + href : href}>{label}</a>)}</nav>
      {user ? <details className="account-menu">
        <summary aria-label={`Menu de ${user.name}`}><img alt="" src={asset('imgD302E4D06D9Afae957B686985215270A2.png')} /><span>{user.name}</span><span className="account-chevron" aria-hidden="true" /></summary>
        <button type="button" onClick={onLogout}>Sair</button>
      </details> : <Link className="button header-button" to="/login">Reserve Agora</Link>}
    </header>;
}
