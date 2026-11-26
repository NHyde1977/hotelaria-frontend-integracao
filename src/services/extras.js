
import { apiRequest } from './api.js';

export async function listarExtrasGratuitos(token) {
  const servicos = await apiRequest(
    '/extras/servicos?ativo=true',
    { token }
  );

  return servicos
    .filter(servico =>
      servico.ativo && Number(servico.preco) === 0
    )
    .map(servico => ({
      id: String(servico.id),
      name: servico.nome,
      description: servico.descricao,
      price: Number(servico.preco),
      duration: servico.duracaoMinutos,
      capacity: servico.capacidade
    }));
}

export async function agendarExtra({
  servicoExtraId,
  reservaId,
  date,
  time,
  quantidadePessoas = 1,
  token
}) {
  return apiRequest('/extras/agendamentos', {
    method: 'POST',
    token,
    body: {
      servicoExtraId,
      reservaId,
      dataAgendamento: date,
      horaInicio: time,
      quantidadePessoas
    }
  });
}

export async function listarAgendamentos(reservaId, token) {
  const params = new URLSearchParams({
    reservaId
  });

  return apiRequest(
    `/extras/agendamentos?${params}`,
    { token }
  );
}
