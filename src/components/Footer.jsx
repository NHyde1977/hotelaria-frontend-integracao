import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import reviews from '../data/reviews.json';

export default function Footer({ admin = false }) {
  const [submitted, setSubmitted] = useState(false);
  return <footer id="contatos">
    <div className="container footer-grid">
      <section><h2 className="brand">Vista do Paraiso</h2><p>Fale conosco pelos canais disponíveis. Estamos à disposição para esclarecer dúvidas, receber sugestões e ouvir feedbacks. Sua opinião é muito importante para nós. Email:vt@email.com Telefone: (11) 99999-9999"</p></section>
      <section><h2>Links úteis</h2>
        {admin ? <><Link to="/admin/reservas">Reservas</Link><Link to="/admin/quartos">Quartos</Link></> :
          <><a href="#reserva">Reservar Quarto</a><a href="#quartos">Quartos</a></>}
        <a href="#contatos">Contatos</a>{admin ? <Link to="/admin#instalacoes">Explore</Link> : <a href="#instalacoes">Explore</a>}
      </section>
      <section><h2>Empresa</h2><span>Privacidade</span><span>Reembolso</span><span>FAQ</span><a href="#sobre">Sobre</a></section>
      <section><h2>Redes Sociais</h2><span>Facebook</span><span>Instagram</span><span>X</span><span>YouTube</span></section>
      <section><h2>Newsletter</h2><p>Inscreva-se em nossa newsletter para receber as melhores ofertas em nossas acomodações e descontos para suas férias.</p>
        <form className="newsletter" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
          <input aria-label="E-mail para newsletter" type="email" placeholder="Entrar com e-mail" required onChange={() => setSubmitted(false)} />
          <button className="button" type="submit">Enviar</button>
        </form>
        {submitted && <p role="status">E-mail validado. O envio depende da integração da newsletter.</p>}
      </section>
    </div>
    <div className="credits">Projeto Integrador V</div>
  </footer>;
}
