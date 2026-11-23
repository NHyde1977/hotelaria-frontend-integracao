# Vista do Paraíso — Frontend

Sistema de Reservas para Hotelaria desenvolvido para o Projeto Integrador V do Senac. O frontend usa React, JavaScript (JSX), React Router DOM v6, Vite, CSS, Oxlint e fontes locais via Fontsource.

## Executar no Windows

Use Node.js 24 LTS com npm. Abra a pasta `hotelaria-frontend` no VS Code e execute no terminal integrado:

```powershell
node --version
npm --version
npm ci
npm run dev
```

Abra o endereço **Local** exibido pelo Vite, normalmente `http://localhost:5173/`. Se a porta estiver ocupada, use a porta informada pelo terminal. Para repetir o teste com os mesmos dados, mantenha o mesmo navegador, protocolo, host e porta. Por exemplo, `localhost` e `127.0.0.1` possuem armazenamentos separados.

| Comando | Finalidade |
| --- | --- |
| `npm ci` | Instalar as dependências conforme o lockfile |
| `npm run dev` | Iniciar o servidor de desenvolvimento |
| `npm run lint` | Verificar o código com Oxlint |
| `npm run build` | Gerar o frontend em `dist/` |
| `npm run preview` | Servir localmente o último build, depois de executar `npm run build` |

## Preparar a demonstração

Os roteiros abaixo usam autenticação, reservas e pagamentos de demonstração. Os microsserviços são opcionais nesse modo. Se você já ativou as APIs, coloque estas duas opções em `.env.local`, na raiz do frontend, e reinicie o Vite:

```dotenv
VITE_USE_RESERVATIONS_API=false
VITE_USE_PAYMENTS_GATEWAY=false
```

| Perfil de demonstração | E-mail | Senha |
| --- | --- | --- |
| Administrador | `admin@vistadoparaiso.com` | `admin123` |
| Hóspede pré-cadastrado | `carlos.sf@gmail.com` | `demo123` |

O catálogo inicial inclui Standard, Superior e Deluxe. As reservas, os quartos, as categorias e os extras ficam no armazenamento local do navegador. Uma conta criada pelo formulário só existe em memória, até recarregar ou fechar a aplicação. **Lembre-me** mantém a sessão do hóspede no armazenamento local. Sem essa opção, a sessão usa o armazenamento da aba.

## Roteiro de validação de ponta a ponta

Faça as três etapas na ordem abaixo para usar no fluxo do hóspede o quarto e o extra criados pelo ADM.

### 1. Administrador — cadastrar um quarto e um serviço extra

1. Na página inicial, clique em **Reserve Agora → Logar como Administrador**. Entre com a conta administrativa de demonstração. O destino esperado é a homepage ADM em `/admin`.
2. No menu ADM, clique em **Quartos → Cadastrar novo quarto**. Informe um número livre, como `901`, marque **Ativo**, escolha **Standard** e clique em **Cadastrar**. Confira o quarto na listagem. O quarto herda capacidade, diária e demais atributos da categoria.
3. No menu ADM, clique em **Extras**. Informe um nome, como `Passeio de teste`, e clique em **Cadastrar serviço extra**. Confira o serviço na lista por **R$ 0,00**.
4. Abra o menu **ADMIN** e clique em **Sair**.

### 2. Hóspede — cadastrar, entrar, reservar, agendar extra e pagar

1. Na página inicial, clique em **Reserve Agora → Registrar**. Preencha nome, e-mail de teste e uma senha com pelo menos seis caracteres. Clique em **Registrar**.
2. No modal **Login**, use a conta recém-criada, sem recarregar a página. Confira se foi redirecionado para `/home-logado`.
3. Clique em **Reservar** na home. No catálogo, encontre o **Quarto 901** e clique em **Ver detalhes**. Confira se os detalhes são do quarto selecionado e clique em **Reservar**. Também é possível reservar direto pelo cartão do catálogo.
4. Em **Gravar reserva**, informe datas futuras, com check-out posterior ao check-in, e escolha **1 adulto**. Confira o quarto, a diária e o total. Clique em **Reservar** para abrir **Confirmar reserva**. Para uma reserva com mais pessoas, você pode cadastrar acompanhantes no resumo.
5. Na etapa de agendamento, escolha **Passeio de teste**, uma data a partir do check-in e anterior ao check-out e um horário futuro. Clique em **Agendar extra**. Confira se o extra custa **R$ 0,00** e se o total da hospedagem permanece igual. O fluxo atual permite um extra por reserva.
6. Clique em **Pagamento**, escolha **Pix**, por exemplo, e clique em **Realizar pagamento**. O modo de demonstração simula o pagamento integral, sem cobrança real. Confira o status **Confirmada** e anote o número completo da reserva.
7. Abra o menu com o nome do hóspede e clique em **Sair**.

### 3. Administrador — realizar check-in e check-out

1. Entre novamente como ADM e abra **Reservas**. Informe o número anotado, clique em **Buscar** e use o ícone de lupa para abrir a reserva. Também há filtros pelas datas previstas de check-in e check-out.
2. Confira o titular, o quarto, o total e o extra agendado. Clique em **Check-in**. O status esperado é **Em hospedagem**.
3. Clique em **Check-out** para abrir o modal de pagamento. Para a reserva paga integralmente, o valor pago deve ser igual ao total e o saldo deve ser **R$ 0,00**.
4. Clique em **Confirmar check-out**. Confira o status **Check-out realizado** nos detalhes ou na listagem.

### Validações adicionais do ADM

- Em **Quartos**, aplique os filtros de data, disponibilidade e status. Use **Editar** para trocar número, categoria ou status. Um quarto inativo deixa de aparecer para novas reservas.
- Em **Categorias**, use **Cadastrar nova categoria** para informar nome, descrição, capacidade, área, acessibilidade, camas, comodidades, fotos e diária. Em **Ver detalhes → Editar**, confira os dados e os quartos vinculados.
- Em **Ver detalhes → Excluir**, o sistema abre a confirmação. Teste com uma categoria criada para esse fim. Se houver quartos vinculados, é preciso transferi-los para outra categoria antes de excluir.
- Ao alterar a diária de uma categoria, confira a nova diária no catálogo. Reservas já gravadas preservam o valor contratado.

## Rotas principais

| Rota | Tela ou comportamento |
| --- | --- |
| `/`, `/login`, `/cadastro` | Homepage pública e modais de acesso do hóspede |
| `/home-logado` | Homepage do hóspede com sessão |
| `/quartos`, `/quartos/:room` | Catálogo e detalhes da acomodação |
| `/reserva`, `/reserva/:room` | Minhas reservas e formulário do quarto selecionado |
| `/admin/login`, `/admin` | Login e homepage ADM |
| `/admin/quartos` | Lista, cadastro em `/cadastrar` e edição em `/:id/editar` |
| `/admin/categorias` | Lista, cadastro em `/cadastrar`, detalhes em `/:id`, edição e exclusão em `/:id/editar` e `/:id/excluir` |
| `/admin/reservas`, `/admin/reservas/:id` | Lista, detalhes, check-in e modal de check-out |
| `/admin/extras` | Lista e cadastro de serviços gratuitos |

## Integração com os microsserviços

O projeto tem integrações opcionais de desenvolvimento. O caminho completo de demonstração deve ser validado separadamente, porque uma reserva gravada no navegador não é criada no banco do serviço de Reservas.

1. Inicie os componentes de backend que deseja testar conforme a documentação de cada repositório. Para listar reservas reais, o serviço de Reservas precisa estar rodando com seu banco configurado e ter registros cadastrados. Para consultar ou registrar pagamentos, o API Gateway e o microsserviço de Pagamentos precisam estar rodando e conectados.
2. Configure `.env.local` na raiz do frontend. Use somente as opções necessárias ao teste e ajuste as portas conforme o ambiente.

   ```dotenv
   VITE_USE_RESERVATIONS_API=true
   HOTEL_RESERVAS_URL=http://127.0.0.1:3002
   VITE_USE_PAYMENTS_GATEWAY=true
   HOTEL_GATEWAY_URL=http://127.0.0.1:3000
   ```

3. Reinicie `npm run dev`. No ADM, abra **Reservas** para validar a listagem. Para um teste isolado da leitura, habilite apenas `VITE_USE_RESERVATIONS_API` e deixe a flag do pagamento do hóspede desativada. O check-out de reservas reais ainda requer o gateway de Pagamentos.
4. Para retornar ao roteiro de demonstração, desative as duas flags e reinicie o Vite.

| Integração | Implementação atual |
| --- | --- |
| Leitura de Reservas | O Vite encaminha apenas GET pelo prefixo `/api-reservas`. O microsserviço usa Prisma para consultar a lista e a reserva por UUID. Quando o retorno só contém IDs, a interface usa os identificadores disponíveis. |
| Pagamento do hóspede | Com `VITE_USE_PAYMENTS_GATEWAY=true`, o modal usa o gateway via `/api-hotel`. O pagamento integral real do serviço atual aceita **Crédito**. O UUID no frontend ainda é de uma reserva local de teste. |
| Pagamento no check-out | Em modo de Reservas integrado, o modal consulta pagamentos pelo gateway. Com saldo em aberto, registra um pagamento do tipo `SALDO` e aguarda aprovação. Saldo zero e ausência de pagamentos pendentes liberam a confirmação. |
| Check-in e check-out integrados | O frontend encaminha o PATCH ao gateway. O gateway local precisa publicar essas rotas, validar o perfil ADM e anexar a chave interna no servidor. |
| Usuários, catálogo e extras | Autenticação, criação de reserva pelo hóspede, quartos, categorias e extras continuam locais. Os contratos e pontos de substituição estão no mapa de integração. |

Use os modos integrados apenas no ambiente de desenvolvimento. As flags com prefixo `VITE_` ficam disponíveis ao navegador. Mantenha credenciais, chaves internas e acesso ao banco no backend. Os detalhes dos endpoints, payloads e responsabilidades estão no [mapa de integração com os microsserviços](./INTEGRACAO-MICROSSERVICOS.md).

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `src/main.jsx`, `src/App.jsx`, `src/routes/AppRoutes.jsx` | Entrada, estilos e fontes, roteamento e sessão |
| `src/pages/` | Homepage, catálogo, reserva e telas ADM |
| `src/components/` | Cabeçalhos, rodapé, busca e modais |
| `src/services/demoAuth.js`, `src/services/demoHotel.js` | Autenticação e dados de demonstração |
| `src/services/adminReservations.js`, `src/services/payments.js` | Adaptadores de Reservas e Pagamentos |
| `src/data/`, `public/assets/` | Catálogo inicial, depoimentos, imagens e ícones |
| `vite.config.js`, `.oxlintrc.json` | Configuração do Vite, proxies de desenvolvimento e lint |

## Se algo não aparecer

| Sintoma | O que conferir |
| --- | --- |
| A conta recém-cadastrada deixou de entrar | Se a página foi recarregada, cadastre a conta novamente ou use o hóspede pré-cadastrado. |
| O ADM não encontra a reserva feita pelo hóspede | Confira o mesmo navegador e endereço, o número e os filtros de data. Para consultar reservas locais, deixe `VITE_USE_RESERVATIONS_API=false`. |
| O quarto cadastrado não aparece | Confira se está **Ativo**, se a capacidade atende à busca e se não há reserva conflitante para o período. |
| **Pagamento** ainda não está disponível | Agende primeiro um extra gratuito e confira o agendamento no resumo. |
| O check-out integrado está pendente | Consulte o pagamento novamente após a aprovação. Se o gateway responder com rota inexistente no PATCH final, confira a publicação da rota de check-out. |
| O servidor abrir em outra porta | Use o endereço exibido no terminal. Para acessar os dados de uma demonstração anterior, use novamente a origem onde eles foram gravados. |

