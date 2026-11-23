import React, { useEffect, useRef, useState } from 'react';
import { money } from '../data/roomCatalog.js';
import { gatewayEnabled, methods, submitPayment } from '../services/payments.js';
import { asset } from '../utils/asset.js';

export default function PaymentDialog({ user, booking, onClose, onPaid }) {
  const dialog = useRef(null);
  const inFlight = useRef(false);
  const [method, setMethod] = useState('PIX');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = booking.payment?.status === 'PENDENTE';

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  // A API atual recebe método e valor. Os dados de cartão do protótipo exigem um provedor de pagamento.
  async function submit(event) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      onPaid(await submitPayment(user, booking.id, method, pending));
    } catch (failure) {
      setError(failure.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className="payment-dialog" aria-labelledby="payment-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
    <button className="payment-close" aria-label="Fechar pagamento" type="button" disabled={busy} onClick={onClose}>×</button>
    <form onSubmit={submit}>
      <section>
        <img src={asset('imgLogo.svg')} alt="Vista do Paraíso" className="payment-logo" />
        <h2 id="payment-title"><img src={asset('payment-imgCreditCard1.svg')} alt="" /> Pagamento</h2>
        <p>{gatewayEnabled ? 'Pagamento integral via gateway de desenvolvimento.' : 'Pagamento integral de demonstração.'}</p>
        {pending ? <p role="status">Pagamento registrado. Aguardando aprovação.</p> :
          <label>Forma de pagamento<select value={method} onChange={(event) => setMethod(event.target.value)}>
            {Object.entries(methods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>}
        {error && <p role="alert" className="flow-error">{error}</p>}
        <button className="button" type="submit" disabled={busy}>{busy ? 'Aguarde…' : pending ? 'Consultar pagamento' : 'Realizar pagamento'}</button>
      </section>
      <aside className="payment-summary">
        <h3>Dados do pagamento</h3>
        <dl><dt>Quarto</dt><dd>{booking.roomName}</dd><dt>Forma</dt><dd>{methods[booking.payment?.method ?? method]}</dd>
          <dt>Percentual</dt><dd>100%</dd><dt>Serviço extra</dt><dd>{money(0)}</dd></dl>
        <p>Valor total</p><strong>{money(booking.total)}</strong>
        <img src={asset('payment-imgFileLinesSolid1.svg')} alt="" />
      </aside>
    </form>
  </dialog>;
}
