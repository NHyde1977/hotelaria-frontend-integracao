import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { amenities, money } from '../data/roomCatalog.js';
import { removeCategory, saveCategory } from '../services/demoHotel.js';
import { asset } from '../utils/asset.js';
import { AdminRoomCards } from './AdminRooms.jsx';

const base = '/admin/categorias';
const bedTypes = ['Casal', 'Solteiro', 'Queen size', 'King size'];
const defaultFeatures = [...amenities.map(([name]) => name), 'Cofre', 'Banheira de hidromassagem', 'Máquina de café'];
const categoryPath = (id) => base + '/' + encodeURIComponent(id);

export function AdminCategoryList({ hotel }) {
  const [capacity, setCapacity] = useState('');
  const [accessible, setAccessible] = useState(false);
  const categories = hotel.categories.filter((item) => item.capacity >= Number(capacity) && (!accessible || item.accessible));
  return <main className="admin-content admin-category-list">
    <h1>Categorias</h1>
    <Link className="button" to={base + '/cadastrar'}>Cadastrar nova categoria</Link>
    <div className="admin-filters">
      <label>Capacidade mínima<input type="number" min="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} /></label>
      <label className="admin-check"><input type="checkbox" checked={accessible} onChange={(event) => setAccessible(event.target.checked)} /> Quartos com acessibilidade</label>
    </div>
    {!categories.length && <p role="status">Nenhuma categoria encontrada.</p>}
    <div className="admin-category-grid">{categories.map((item) => <article className="admin-category" key={item.id}>
      {item.photos[0] && <img src={asset(item.photos[0])} alt={'Quarto da categoria ' + item.name} />}
      {item.accessible && <p className="admin-strip">Quarto com acessibilidade</p>}
      <div><h2>{item.name}</h2><p>{item.area} m² · Capacidade máxima: {item.capacity} pessoas</p>
        <p><strong>{money(item.rate)}</strong></p><Link className="button" to={categoryPath(item.id)}>Ver detalhes</Link></div>
    </article>)}</div>
  </main>;
}

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Não foi possível ler a foto.'));
    reader.readAsDataURL(file);
  });
}

export function AdminCategoryForm({ hotel, category, readOnly = false }) {
  const navigate = useNavigate();
  const [photos, setPhotos] = useState(category?.photos ?? []);
  const [features, setFeatures] = useState(category?.amenities ?? []);
  const [newFeature, setNewFeature] = useState('');
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const back = category ? categoryPath(category.id) : base;
  const featureOptions = readOnly ? features : [...new Set([...defaultFeatures, ...features])];

  // As fotos ficam no armazenamento local de demonstração. Em produção, subir arquivos e guardar IDs.
  async function addPhotos(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (!files.length) return;
    setError('');
    if (files.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 512000)) {
      setError('Selecione fotos JPEG, PNG ou WebP de até 500 KB cada.');
      return;
    }
    if (photos.length + files.length > 5) {
      setError('Adicione no máximo cinco fotos por categoria.');
      return;
    }
    setReading(true);
    try {
      const added = await Promise.all(files.map(readPhoto));
      setPhotos((items) => [...items, ...added]);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setReading(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (readOnly || reading) return;
    const fields = new FormData(event.currentTarget);
    const data = {
      name: fields.get('name'), description: fields.get('description').trim(),
      capacity: Number(fields.get('capacity')), area: Number(fields.get('area')),
      accessible: fields.get('accessible') === 'yes',
      beds: Object.fromEntries(bedTypes.map((bed) => [bed, Number(fields.get('bed-' + bed))])),
      amenities: features, rate: Math.round(Number(fields.get('rate')) * 100), photos,
    };
    try {
      saveCategory(data, category?.id);
      navigate(back, { state: { notice: category ? 'Categoria atualizada.' : 'Categoria cadastrada.' } });
    } catch (failure) {
      setError(failure.name === 'QuotaExceededError' ? 'O navegador está sem espaço para guardar estas fotos.' : failure.message);
    }
  }

  return <main className="admin-content admin-form-page">
    <h1>{readOnly ? 'Categoria ' + category.name : category ? 'Editar categoria' : 'Cadastrar categoria de quarto'}</h1>
    <form className="admin-form" onSubmit={submit}>
      <label>Nome<input name="name" defaultValue={category?.name} readOnly={readOnly} maxLength={80} required /></label>
      <label>Descrição<textarea name="description" rows="6" defaultValue={category?.description} readOnly={readOnly} maxLength={1000} /></label>
      <div className="admin-pair">
        <label>Capacidade máxima<input name="capacity" type="number" min="1" defaultValue={category?.capacity} readOnly={readOnly} required /></label>
        <label>Área (m²)<input name="area" type="number" min="0.01" step="0.01" defaultValue={category?.area} readOnly={readOnly} required /></label>
      </div>
      {readOnly ? <p>Acessibilidade: {category.accessible ? 'Sim' : 'Não'}</p> :
        <fieldset className="admin-inline"><legend>Acessibilidade</legend>
          <label><input type="radio" name="accessible" value="yes" defaultChecked={category?.accessible} /> Sim</label>
          <label><input type="radio" name="accessible" value="no" defaultChecked={!category?.accessible} /> Não</label>
        </fieldset>}
      <fieldset className="admin-beds"><legend>Camas e quantidades</legend>
        {bedTypes.filter((bed) => !readOnly || category.beds[bed] > 0).map((bed) => <label key={bed}>{bed}
          <input name={'bed-' + bed} type="number" min="0" step="1" defaultValue={category?.beds[bed] ?? 0} readOnly={readOnly} />
        </label>)}
      </fieldset>
      <fieldset><legend>Comodidades</legend>
        {readOnly ? (features.length ? <ul>{features.map((item) => <li key={item}>{item}</li>)}</ul> : <p>Nenhuma comodidade cadastrada.</p>) :
          <>
            <div className="admin-feature-grid">{featureOptions.map((item) => <label key={item} className="admin-check">
              <input type="checkbox" checked={features.includes(item)} onChange={(event) =>
                setFeatures(event.target.checked ? [...features, item] : features.filter((name) => name !== item))} /> {item}
            </label>)}</div>
            <div className="admin-feature-add">
              <label>Nova comodidade<input value={newFeature} maxLength={80} onChange={(event) => setNewFeature(event.target.value)} /></label>
              <button type="button" disabled={!newFeature.trim()} onClick={() => {
                const item = newFeature.trim();
                if (!features.includes(item)) setFeatures([...features, item]);
                setNewFeature('');
              }}>Adicionar comodidade</button>
            </div>
          </>}
      </fieldset>
      <label className="admin-short">Preço da diária (R$)<input name="rate" type="number" min="0.01" step="0.01" defaultValue={category ? category.rate / 100 : undefined} readOnly={readOnly} required /></label>
      <div className="admin-photos">{photos.map((photo, index) => <div key={index}>
        <img src={asset(photo)} alt={'Foto ' + (index + 1) + ' da categoria'} />
        {!readOnly && <button type="button" aria-label={'Excluir foto ' + (index + 1)} onClick={() => setPhotos(photos.filter((_, position) => position !== index))}>Excluir foto</button>}
      </div>)}</div>
      {!readOnly && <label>Adicionar fotos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={reading} onChange={addPhotos} /></label>}
      {error && <p role="alert" className="flow-error">{error}</p>}
      {readOnly ? <div className="admin-actions">
        <Link className="button admin-gold" to={back + '/editar'}>Editar</Link>
        <Link className="button" to={back + '/excluir'}>Excluir</Link>
      </div> : <div className="admin-actions">
        <Link className="button admin-gold" to={back}>Cancelar</Link>
        <button className="button" type="submit" disabled={reading}>{category ? 'Salvar' : 'Cadastrar'}</button>
      </div>}
    </form>
    {readOnly && <section className="admin-associated">
      <h2>Quartos associados à categoria</h2>
      <AdminRoomCards hotel={hotel} rooms={hotel.rooms.filter((room) => room.category === category.id)} showCategory={false} />
    </section>}
  </main>;
}

export function AdminCategoryDelete({ hotel }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const category = hotel.categories.find((item) => item.id === id);
  if (!category) return <Navigate to={base} replace />;
  const linked = hotel.rooms.some((room) => room.category === id);

  // A exclusão definitiva deve ser validada pelo serviço de Categorias, inclusive os vínculos.
  function confirm() {
    try {
      removeCategory(id);
      navigate(base, { replace: true, state: { notice: 'Categoria excluída.' } });
    } catch (failure) {
      setError(failure.message);
    }
  }

  return <main className="admin-content admin-form-page">
    <h1>Excluir categoria</h1>
    <section className="reservation-detail-section">
      <h2>{category.name}</h2>
      <p>{linked ? 'Mude a categoria dos quartos associados antes de excluir.' : 'Deseja excluir esta categoria de quarto?'}</p>
      {error && <p role="alert" className="flow-error">{error}</p>}
      <div className="admin-actions"><Link className="button admin-gold" to={categoryPath(id)}>Cancelar</Link>
        <button className="button" type="button" disabled={linked} onClick={confirm}>Confirmar exclusão</button></div>
    </section>
  </main>;
}
