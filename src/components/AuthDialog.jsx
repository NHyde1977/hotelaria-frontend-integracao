import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { asset } from '../utils/asset.js';
import './AuthDialog.css';

export default function AuthDialog({ register, admin, registered, navigationState, onClose, onAdminLogin, onAuthenticate }) {
  const dialog = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState(registered ? 'Cadastro concluído. Entre com seu e-mail e senha.' : '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    if (register && !name) {
      setMessage('Informe seu nome de usuário.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const error = await onAuthenticate({
  register,
  admin,
  name,
  email: data.get('email').trim().toLowerCase(),
  password: data.get('password'),
  remember: data.has('remember'),
  cpf: data.get('cpf'),
  birthDate: data.get('birthDate'),
  sex: data.get('sex'),
});
      if (error) setMessage(error);
    } catch {
      setMessage('Não foi possível realizar a autenticação. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className={`auth-dialog ${register ? 'register-dialog' : 'login-dialog'}`} aria-labelledby="auth-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="auth-layout">
      <div className="auth-visual" aria-hidden="true">
        <img alt="" src={asset(register ? 'register-imgJovemMulherOuvindoMusicaPngTransparente21.png' : 'auth-photo.png')} />
      </div>
      <div className="auth-panel">
        <button className="auth-close" type="button" aria-label="Fechar" onClick={onClose}>×</button>
        <form className="auth-form" onSubmit={submit} onChange={() => setMessage('')}>
          <h1 id="auth-title" className={register || admin ? 'auth-welcome' : 'visually-hidden'}>{admin ? 'Login administrativo' : register ? 'Bem-vindo ao Vista do Paraíso!' : 'Login no Vista do Paraíso'}</h1>
          <nav className="auth-switch" aria-label="Acesso à conta">
            <Link to="/login" state={navigationState} replace aria-current={register || admin ? undefined : 'page'}>Login</Link>
            {!admin && <Link to="/cadastro" state={navigationState} replace aria-current={register ? 'page' : undefined}>Registrar</Link>}
          </nav>
          <p className="auth-description">{admin ? 'Entre com suas credenciais administrativas.' : register ? 'Crie sua conta para acessar a área do hóspede.' : 'Entre com seu e-mail e senha para acessar a área do hóspede.'}</p>
          <label htmlFor="auth-email">E-mail</label>
          <input id="auth-email" name="email" type="email" autoComplete="email" placeholder={register ? 'sarahsantos@gmail.com' : 'carlos.sf@gmail.com'} maxLength={150} required autoFocus />
          {register && <>
  <label htmlFor="auth-name">Nome completo</label>
  <input
    id="auth-name"
    name="name"
    autoComplete="name"
    placeholder="Sarah Santos"
    minLength={2}
    maxLength={100}
    required
  />

  <label htmlFor="auth-cpf">CPF</label>
  <input
    id="auth-cpf"
    name="cpf"
    type="text"
    inputMode="numeric"
    placeholder="Somente números"
    pattern="[0-9]{11}"
    maxLength={11}
    required
  />

  <label htmlFor="auth-birthDate">Data de nascimento</label>
  <input
    id="auth-birthDate"
    name="birthDate"
    type="date"
    max={new Date().toLocaleDateString('sv-SE')}
    required
  />

  <label htmlFor="auth-sex">Sexo</label>
  <select id="auth-sex" name="sex" defaultValue="" required>
    <option value="" disabled>Selecione</option>
    <option value="MASCULINO">Masculino</option>
    <option value="FEMININO">Feminino</option>
    <option value="OUTRO">Outro</option>
    <option value="NAO_INFORMADO">Prefiro não informar</option>
  </select>
</>}
          <label htmlFor="auth-password">Senha</label>
          <div className="password-field">
            <input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} placeholder="••••••" minLength={register ? 8 : undefined} maxLength={72} required />
            <button type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
              <img alt="" src={asset(register ? 'register-imgGroup.svg' : 'imgGroup.svg')} />
            </button>
          </div>
          {!register && !admin && <div className="auth-options">
            <label><input type="checkbox" name="remember" /> Lembre-me</label>
            <div>
              <button type="button" onClick={() => setMessage('A redefinição de senha depende da integração com a API.')}>Esqueceu a senha?</button>
              <button className="admin-option" type="button" onClick={onAdminLogin}>Logar como Administrador</button>
            </div>
          </div>}
          {message && <p className="auth-message" role="status">{message}</p>}
          <button className="button auth-submit" type="submit" disabled={busy}>{register ? 'Registrar' : 'Login'}</button>
        </form>
      </div>
    </div>
  </dialog>;
}
