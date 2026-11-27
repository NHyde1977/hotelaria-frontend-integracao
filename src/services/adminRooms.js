import { apiRequest } from './api.js';
import { readSession } from './demoAuth.js';

function obterTokenAdmin() {
  const user = readSession();

  if (!user?.token) {
    throw new Error(
      'Sessão expirada. Realize novamente o login administrativo.'
    );
  }

  if (!user.roles?.includes('ADMIN')) {
    throw new Error(
      'Usuário sem permissão administrativa.'
    );
  }

  return user.token;
}

async function adminRequest(path, options = {}) {
  return apiRequest(path, {
    ...options,
    token: obterTokenAdmin()
  });
}

function adaptarQuarto(quarto) {
  return {
    id: String(quarto.id),
    number: quarto.numero,
    category: String(quarto.id_tipo_quarto),
    categoryName: quarto.tipo_quarto?.nome ?? '',
    active: quarto.status === 'ATIVO',
    status: quarto.status,
    availability: quarto.disponibilidade
  };
}

export async function listarQuartosAdmin() {
  const quartos = await adminRequest('/quartos');

  if (!Array.isArray(quartos)) {
    throw new Error(
      'A API de Quartos retornou uma lista inválida.'
    );
  }

  return quartos.map(adaptarQuarto);
}


export async function buscarQuartoAdmin(id) {
  const quarto = await adminRequest(
    `/quartos/${encodeURIComponent(id)}`
  );

  return adaptarQuarto(quarto);
}

export async function listarCategoriasAdmin() {
  const categorias = await adminRequest('/tipos-quarto');

  if (!Array.isArray(categorias)) {
    throw new Error(
      'A API retornou uma lista de categorias inválida.'
    );
  }

  return categorias.map(categoria => ({
    id: String(categoria.id),
    name: categoria.nome
  }));
}

export async function listarQuartosDisponiveisAdmin(
  checkIn,
  checkOut
) {
  const params = new URLSearchParams({
    checkin: checkIn,
    checkout: checkOut
  });

  const quartos = await adminRequest(
    `/quartos/disponiveis?${params}`
  );

  if (!Array.isArray(quartos)) {
    throw new Error(
      'A API retornou uma lista de quartos disponíveis inválida.'
    );
  }

  return quartos.map(adaptarQuarto);
}

export async function cadastrarQuartoAdmin(dados) {
  const numero = Number(dados.number);
  const categoriaId = Number(dados.category);

  if (!Number.isSafeInteger(numero) || numero <= 0) {
    throw new Error('Informe um número de quarto válido.');
  }

  if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
    throw new Error('Selecione uma categoria válida.');
  }

  const quarto = await adminRequest('/quartos', {
    method: 'POST',
    body: {
      numero,
      id_tipo_quarto: categoriaId,
      status: dados.active ? 'ATIVO' : 'INATIVO'
    }
  });

  return adaptarQuarto(quarto);
}

export async function atualizarQuartoAdmin(quartoAtual, dados) {
  const numero = Number(dados.number);
  const categoriaId = Number(dados.category);

  if (!Number.isSafeInteger(numero) || numero <= 0) {
    throw new Error('Informe um número de quarto válido.');
  }

  if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
    throw new Error('Selecione uma categoria válida.');
  }

  const body = {};

  if (numero !== Number(quartoAtual.number)) {
    body.numero = numero;
  }

  if (String(categoriaId) !== String(quartoAtual.category)) {
    body.id_tipo_quarto = categoriaId;
  }

  if (dados.active !== quartoAtual.active) {
    body.status = dados.active ? 'ATIVO' : 'INATIVO';
  }

  if (Object.keys(body).length === 0) {
    return quartoAtual;
  }

  const quarto = await adminRequest(
    `/quartos/${encodeURIComponent(quartoAtual.id)}`,
    {
      method: 'PATCH',
      body
    }
  );

  return adaptarQuarto(quarto);
}