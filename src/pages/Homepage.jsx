import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { asset } from '../utils/asset.js';
import Booking from '../components/Booking.jsx';
import Footer from '../components/Footer.jsx';
import Header from '../components/Header.jsx';
import reviews from '../data/reviews.json';

const facilities = [
  ['Piscinas', 'imgMakiSwimming0'], ['Wifi', 'imgVector12'],
  ['Restaurantes', 'imgVector13'], ['Academia', 'imgVector14'],
  ['Sala de Jogos', 'imgVector6'], ['Atendimento 24/7', 'imgVector7'],
  ['Lavanderia', 'imgVector8'], ['Estacionamento', 'imgVector9'],
];
const rooms = [
  [10, 2, 'Aparelho de televisão, roupas de cama extras e café da manhã'],
  [11, 4, 'Aparelho de televisão, roupas de cama extras, café da manhã e lareira'],
  [12, 8, 'Aparelho de TV, roupas de cama extras, café da manhã, lareira, e apoio na cama'],
];
const guests = [['Anthony Bruff', '2 Mar. 2023'], ['Regina Gella', '25 Mar. 2023'], ['Jamiyu Aliyu', '5 Abr. 2023']];


export default function Homepage({ user, onLogout, admin = false }) {
  return <>
    {!admin && <Header user={user} onLogout={onLogout} />}
    <main className={admin ? 'admin-home' : undefined}>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-content">
          <div className="hero-copy">
            <p className="brand">Vista do Paraiso</p>
            <h1 id="hero-title">Um hotel para todos,<br /> momentos repletos de<br /> emoção</h1>
            <p className="hero-description">{user ? <>Every moment feels like the first time<br /> in paradise view</> : <>Cada momento parece a primeira vez<br /> com vista para o paraíso</>}</p>
            {!admin && <div className="hero-actions">
              <Link className="button reserve" to="/quartos">Reservar</Link>
              <a className="tour" href="#instalacoes"><span className="play"><Icon name="imgEllipse1" /><Icon name="imgVector" /></span>Faça um Tour</a>
            </div>}
          </div>
          <img className="hero-photo" src={asset('imgRectangle5.png')} alt="Hotel com piscina e espreguiçadeiras" />
        </div>
        {!admin && <Booking key={Boolean(user)} loggedIn={Boolean(user)} />}
      </section>
      <section className="container facilities" id="instalacoes">
        <h2>{admin ? 'Serviços e Instalações' : 'Nossas Instalações'}</h2><p>e fornecemos serviços adicionais para os mais variados públicos</p>
        <ul>{facilities.map(([label, icon]) => <li key={label}><Icon name={icon} /><span>{label === 'Atendimento 24/7' ? <>Atendimento<br />24/7</> : label}</span></li>)}</ul>
      </section>

      <section className="rooms" id="quartos">
        <div className="container">
          <h2>Quartos luxuosos</h2><p className="rooms-intro">Todos os quartos foram projetados para o seu conforto.</p>
          <div className="room-grid">{rooms.map(([id, count, description], index) => <article key={id}>
            <div className="room-image"><img src={asset('imgRectangle' + id + '.png')} alt={`Acomodação ${index + 1}`} loading="lazy" />
            <span><strong>{count}</strong> Rooms available</span></div>
            <p>{description}</p>
          </article>)}</div>
        </div>
      </section>
      <section className="testimonials" id="extras">
        <h2>Depoimentos</h2>
        <div className="reviews" tabIndex="0" aria-label="Lista de depoimentos">
          {guests.map(([name, date], index) => <article key={name}>
            <div className="review-top"><span>{date}</span><span aria-label="5 estrelas" role="img"><Icon name="imgGroup10" /></span></div>
            <blockquote><Icon className="quote-open" name="imgVector10" />{reviews[index]}<Icon className="quote-close" name="imgVector11" /></blockquote>
            <div className="guest"><img src={asset('imgEllipse' + (index + 5) + '.png')} alt="" loading="lazy" />{name}</div>
          </article>)}
        </div>
      </section>
            <section className="about" id="sobre" aria-labelledby="about-title">
        <div className="container about-grid">
          <article className="about-manager">
            <div className="about-photo">
              <img src={asset('imgTestImg.png')} alt="Cristina James, gerente do Vista do Paraíso" loading="lazy" />
            </div>
            <h3>Vista do Paraíso Hotelaria</h3>
          </article>
          <div className="about-copy">
            <h2>SOBRE</h2>
            <p>O Vista do Paraíso nasceu da intenção de transformar cada estadia em uma experiência acolhedora e inesquecível. Combinamos conforto, hospitalidade e atenção aos detalhes para receber famílias, casais e viajantes de todas as partes.</p>
            <p>Nossa equipe trabalha com dedicação para proporcionar momentos especiais em ambientes preparados para o descanso e o bem-estar. Cada serviço é pensado para que você se sinta em casa, desde a recepção até o cuidado com cada espaço do hotel.</p>
            <p>Fundado com a missão de oferecer atendimento próximo e experiências marcantes, o Vista do Paraíso valoriza pessoas, amizades e novas histórias. Estamos prontos para tornar sua viagem ainda mais confortável e prazerosa.</p>
            <p>Venha viver momentos inesquecíveis conosco e descubra o que significa se hospedar em um lugar onde cada detalhe é pensado para você. Assim, cada visita ao Vista do Paraíso se torna uma experiência única e memorável.</p>
            <p>Nosso compromisso é com a excelência, a hospitalidade e a criação de memórias que durarão para sempre. Esperamos recebê-lo em breve e proporcionar uma estadia que supere suas expectativas.</p>
            <p>Vista do Paraíso Hotelaria: onde cada estadia é uma experiência acolhedora e inesquecível.</p>
          </div>
        </div>
        <div className="container about-clients">
          <h2 id="about-title">Clientes</h2>
          <div className="client-list" aria-label="Principais parceiros">
            <span className="client-logo"><strong>Hotel</strong> D'Água</span>
            <span className="client-logo client-emblem">JS</span>
            <span className="client-logo"><strong>H</strong> Hospedagem</span>
            <span className="client-logo client-leaf">Vista Verde</span>
          </div>
        </div>
      </section>
    </main>
    {!admin && <Footer />}
  </>;
}
