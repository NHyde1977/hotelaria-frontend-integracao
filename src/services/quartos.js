import { apiRequest } from './api.js';

function adaptarTipoQuarto(tipo) {
  const fotos = (tipo.fotos ?? []).map(
    foto => `/api-hotel${foto.url}`
  );

  return {
    id: String(tipo.id),
    name: tipo.nome,
    category: String(tipo.id),
    capacity: tipo.capacidade_maxima,
    rate: Math.round(Number(tipo.preco_diaria) * 100),
    accessible: Boolean(tipo.acessibilidade),
    description: tipo.descricao,
    area: Number(tipo.area),

    photo: fotos[0] ?? null,
    gallery: fotos,

    features: (tipo.comodidades ?? []).map(
      comodidade => comodidade.nome
    ),

    beds: (tipo.camas ?? []).map(
      cama => `${cama.quantidade} × ${cama.tipo_cama}`
    ).join(', ')
  };
}

export async function listarTiposQuarto() {
  const tipos = await apiRequest('/tipos-quarto');

  return tipos.map(adaptarTipoQuarto);
}

export async function buscarTipoQuarto(id) {
  const tipo = await apiRequest(
    `/tipos-quarto/${encodeURIComponent(id)}`
  );

  return adaptarTipoQuarto(tipo);
}

export async function listarQuartosDisponiveis(checkIn, checkOut) {
  const params = new URLSearchParams({
    checkin: checkIn,
    checkout: checkOut
  });

  const tipos = await apiRequest(
    `/tipos-quarto/disponiveis?${params}`
  );

  return tipos.map(adaptarTipoQuarto);
}