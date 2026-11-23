# Integração do Vista do Paraíso com os microsserviços

O frontend executa os dois fluxos em demonstração por padrão. Em desenvolvimento, é possível ativar as chamadas ao gateway para Pagamentos. As mutações, a autorização e os cálculos de produção devem ser validados no backend.

| Etapa | Ponto no frontend | Contrato identificado ou pendência |
| --- | --- | --- |
| Cadastro do hóspede, login e login administrativo | `AppRoutes.authenticate` e `services/demoAuth.js` | O código local de Reservas consulta o microsserviço de Usuários por ID. Confirmar com a equipe de Usuários os endpoints de cadastro/login, os dados obrigatórios, o formato da sessão e a representação do perfil administrativo. A sessão precisa fornecer o UUID do usuário para criação da reserva. |
| Seleção de quarto e disponibilidade | `services/demoHotel.js` → `availableRooms` | Confirmar com Quartos e Reservas o endpoint de consulta por período e capacidade. Na criação, o serviço de Reservas valida disponibilidade e retorna HTTP 409 em caso de conflito. |
| Criar reserva | `services/demoHotel.js` → `createBooking` | Reservas recebe `POST /reservas` com `quartoId` inteiro, `dataPrevisaoCheckin` e `dataPrevisaoCheckout` no formato YYYY-MM-DD e `hospedes` com `usuarioId` UUID, `tipo` (`TITULAR` ou `HOSPEDE`) e `autorizadoCheckin` booleano. A resposta 201 contém a reserva em `PENDENTE_PAGAMENTO` e o `valor_total_contratado` como string decimal. O formulário demo usa quantidade de hóspedes. A integração precisa obter os IDs exigidos pelo DTO antes de enviar múltiplos hóspedes. |
| Agendar extra gratuito | `services/demoHotel.js` → `scheduleExtra` | Definir com Serviços Extras os contratos de catálogo e agendamento, vinculando ID do serviço, UUID da reserva, data e horário. O backend valida o período, disponibilidade do horário e valor zero. |
| Pagamento integral | `services/demoHotel.js` → `payBooking` | O gateway já encaminha `POST /pagamentos` com `reserva_id` UUID, `valor` numérico positivo em reais, `tipo: "TOTAL"` e `metodo` (`PIX`, `CREDITO`, `DEBITO` ou `DINHEIRO`). O retorno é o registro do pagamento. Há também `GET /pagamentos/reserva/:reserva_id`. Na integração, usar o total contratual validado no servidor e acertar idempotência para evitar cobrança duplicada em retentativas. |
| Confirmação e consulta | Status exibido em `GuestBooking.jsx` | Após pagamento aprovado, a integração servidor a servidor usa `PATCH /reservas/:id/confirmar`, sem corpo, de `PENDENTE_PAGAMENTO` para `CONFIRMADA`. A interface deve consultar o estado em `GET /reservas/:id`. Confirmar com a equipe o mecanismo que propaga a aprovação e o contrato para listar apenas as reservas do hóspede. |
| Cadastro de quarto e de serviço extra | `services/demoHotel.js` → `addRoom` e `addExtra` | Confirmar os contratos administrativos. O demo usa nome, categoria, capacidade e diária para o quarto, e nome e custo zero para o extra. Reservas já possui cliente de consulta ao microsserviço de Quartos. |
| Check-in e check-out | `services/demoHotel.js` → `updateStay`, chamado em `AdminPanel.jsx` | Reservas tem `GET /reservas` para listagem e `PATCH /reservas/:id/checkin` e `PATCH /reservas/:id/checkout`, sem corpo. As transições são `CONFIRMADA` → `EM_HOSPEDAGEM` → `CHECKOUT_REALIZADO`. Cada PATCH retorna a reserva atualizada. |

Os caminhos acima são os dos controladores locais. O gateway inspecionado expõe módulos de Pagamentos e Faturas. É preciso publicar as demais operações no gateway e aplicar autorização por perfil e titularidade. A chave interna exigida pelos PATCH de Reservas fica no servidor.

Os clientes internos de Reservas consultam `GET /usuarios/:id` e `GET /quartos/:id`. O modelo de Pagamentos usa `PENDENTE` como status padrão. A criação do pagamento, por si só, não confirma a hospedagem. A equipe precisa validar como o pagamento chega a `APROVADO` antes de ligar a confirmação automática.

## Roteiro da demonstração

1. Abra `/`, clique em **Reserve Agora**, escolha **Registrar** e crie uma conta. Faça login após o cadastro. Também é possível usar `carlos.sf@gmail.com` / `demo123`.
2. Clique em **Reservar** para abrir `/quartos`. Escolha **Ver detalhes** para abrir a acomodação selecionada, ou **Reservar** para abrir o formulário. Informe as datas e a ocupação, grave a reserva, confira o resumo e agende um extra gratuito. Clique em **Pagamento**, escolha a forma e realize o pagamento simulado. Confira o status **Confirmada**.
3. Volte à Home e use **Sair** no menu de perfil. No modal de login, escolha **Logar como Administrador**. Use `admin@vistadoparaiso.com` / `admin123`.
4. Cadastre um quarto e um serviço extra. Na reserva confirmada, realize o check-in e depois o check-out. Os cadastros passam a aparecer na seleção de novas reservas na mesma origem do navegador.

Contas de hóspede criadas pelo formulário vivem em memória até recarregar a aplicação. Reservas, quartos e extras ficam no armazenamento local do navegador. Os valores da demonstração usam centavos inteiros e não há cobrança real.

### Administração de quartos e categorias

- `/admin` é a homepage ADM. O menu **Reservas** abre o check-in e check-out e o menu **Extras** mantém o cadastro de serviços gratuitos.
- `/admin/quartos` lista e filtra os quartos por data, disponibilidade e status. Os formulários de cadastro e edição enviam número, status e chave da categoria para `saveRoom`.
- `/admin/categorias` lista as categorias. Cada detalhe apresenta os dados, os quartos associados e o acesso para editar. `saveCategory` grava nome, descrição, capacidade, área, acessibilidade, camas, comodidades, fotos e diária. `removeCategory` bloqueia a exclusão enquanto houver quartos vinculados.
- A categoria fornece os atributos dos quartos cadastrados ou editados no painel. Alterações de categoria atualizam o catálogo local e preservam o nome e o total registrados nas reservas existentes. Quartos inativos ficam fora da disponibilidade para hóspedes.
- Ao ligar os microsserviços, substituir essas operações locais pelo contrato de Quartos e Categorias no gateway. Nas fotos, trocar as Data URLs locais por upload e referências retornadas pelo backend.

### Reservas, check-out e extras na administração

- `/admin/reservas` lista as reservas e filtra por datas previstas e número. `/admin/reservas/:id` carrega os detalhes. O adaptador está em `src/services/adminReservations.js`. Em desenvolvimento, habilite a leitura de Reservas com `VITE_USE_RESERVATIONS_API=true` e `HOTEL_RESERVAS_URL=http://127.0.0.1:3002` no `.env.local`. A URL precisa corresponder à porta em que o serviço está rodando. Reinicie o Vite. O proxy aceita apenas GET para `/reservas` e `/reservas/:id`. O serviço consulta o banco via Prisma.
- O contrato atual retorna IDs de Usuários e Quartos. Quando o gateway compuser nomes, números de quarto e categorias, ajuste o mapeamento do adaptador. Para volumes maiores, mover filtros e paginação para o backend.
- Check-in e check-out chamam `PATCH /reservas/:id/checkin` e `PATCH /reservas/:id/checkout` pelo gateway. O gateway local inspecionado ainda precisa publicar essas rotas, verificar o perfil ADM e anexar `x-internal-api-key` no servidor. A chave não entra no frontend.
- O modal de check-out consulta `GET /pagamentos/reserva/:id`. Com saldo em aberto, registra `POST /pagamentos` do tipo `SALDO` e aguarda aprovação. Com saldo zero e sem pagamento pendente, permite confirmar a saída. Configure `HOTEL_GATEWAY_URL` para apontar ao gateway de teste. O cálculo do saldo, a autorização, o tratamento de concorrência e a transição de check-out devem ser validados no backend antes do uso em produção.
- `/admin/extras` lista e cadastra os serviços gratuitos no armazenamento local. Troque `readHotel` e `addExtra` pelo contrato do serviço de Extras. A tela `/admin/categorias/:id/excluir` chama `removeCategory` após confirmação e impede excluir categorias vinculadas a quartos. O contrato remoto de exclusão pertence ao serviço de Categorias.

## Teste com o API Gateway de desenvolvimento

Com o gateway e o microsserviço de Pagamentos em execução, crie um `.env.local` na raiz do frontend e reinicie `npm run dev`.

```dotenv
VITE_USE_PAYMENTS_GATEWAY=true
HOTEL_GATEWAY_URL=http://127.0.0.1:3000
```

O modal delega a operação a `src/services/payments.js`. O proxy do Vite encaminha `/api-hotel/pagamentos` ao gateway. O adaptador consulta os pagamentos da reserva antes do POST e usa os dados retornados para exibir o status. Se o pagamento ficar pendente, reabra o modal e clique em **Consultar pagamento**. O POST registra o pagamento e o gateway atual não fornece tokenização de cartão ou autorização financeira pelo frontend.

Use essa configuração com dados de teste. O ID enviado atualmente é o UUID da reserva de demonstração. Para produção, substitua-o pelo UUID emitido pelo microsserviço de Reservas, derive o valor contratado no servidor e use o estado da reserva retornado pelo próprio backend. O gateway deve garantir autorização por titularidade e idempotência. Os campos de cartão do Figma precisarão de um provedor de pagamento. O fluxo local identifica o titular pela sessão e acompanhantes pelo nome, enquanto o microsserviço exige os UUIDs de Usuários.
