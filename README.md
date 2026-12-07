# Sistema de Moeda Estudantil

Este repositório contém o projeto do **Sistema de Moeda Estudantil**, desenvolvido para o Laboratório 3 de Projeto de Software. O objetivo do sistema é estimular o reconhecimento do mérito estudantil através de uma moeda virtual, distribuída por professores e trocada por alunos em empresas parceiras.

## Aparência

![Tela inicial](<Artefatos/log.png>)

## 🚀 Início Rápido

```powershell
cd backend
npm install
npm start
```

Acesse **http://localhost:3001**. Professor de teste: `ana.souza@prof.com` / `123456`.

📄 Guia completo de execução, usuários de teste e roteiro de testes: **[COMO_TESTAR.md](COMO_TESTAR.md)**

---

## 🏗️ Modelagem do Sistema (Artefatos)

Abaixo estão as referências para os diagramas arquiteturais e estruturais do projeto.

### Diagrama de Casos de Uso

Ilustra as interações dos atores (Aluno, Professor e Empresa Parceira) com as funcionalidades do sistema.

![Diagrama de Casos de Uso](<Artefatos/Diagrama de Casos de Uso - Sistema de Moeda Estudantil.png>)

### Diagrama de Classes

Apresenta a estrutura de entidades, atributos, métodos e os relacionamentos de negócio.

![Diagrama de Classes](<Artefatos/Diagrama de Classes - Sistema de Moeda Estudantil.png>)

### Diagrama de Componentes

Demonstra a arquitetura baseada no padrão MVC e na estratégia de acesso a dados DAO.

![Diagrama de Componentes](<Artefatos/Diagrama de Componentes - Sistema de Moeda Estudantil.png>)

### Diagrama DER

Demonstra as entidades, atributos e relacionamentos do banco de dados.

![Diagrama DER](<Artefatos/Diagrama DER - Sistema de Moeda Estudantil.svg>)

### Diagrama de Visão Geral de Interação (Lab04S01)

Mostra o fluxo de controle entre as interações do sistema. Cada nó `ref` aponta para um dos diagramas de sequência abaixo.

![Diagrama de Visão Geral de Interação](<Artefatos/Diagramas de Sequência/DVGI_Visao_geral_de_interacao.png>)

### Diagramas de Sequência (Lab04S01)

Cada diagrama segue a implementação: as linhas de vida são as classes reais (`PortalView` → `Controller` → `DAO` → `Model`), e cada mensagem é um método existente no receptor. Os fluxos de erro usam `break`, as transações do Sequelize usam `critical` e as interações reutilizadas usam `ref`.

| Código | Interação | História |
|---|---|---|
| DS01 | [Autenticar usuário](<Artefatos/Diagramas de Sequência/DS01_Autenticar_usuario.png>) | US09 |
| DS02 | [Verificar acesso autenticado (middleware)](<Artefatos/Diagramas de Sequência/DS02_Verificar_acesso_autenticado.png>) | US09 |
| DS03 | [Cadastrar aluno](<Artefatos/Diagramas de Sequência/DS03_Cadastrar_aluno.png>) | US01 |
| DS04 | [Cadastrar empresa parceira](<Artefatos/Diagramas de Sequência/DS04_Cadastrar_empresa_parceira.png>) | — |
| DS05 | [Enviar moedas](<Artefatos/Diagramas de Sequência/DS05_Enviar_moedas.png>) | US05 |
| DS06 | [Consultar extrato do aluno](<Artefatos/Diagramas de Sequência/DS06_Consultar_extrato_do_aluno.png>) | US02 |
| DS07 | [Consultar extrato do professor](<Artefatos/Diagramas de Sequência/DS07_Consultar_extrato_do_professor.png>) | US06 |
| DS08 | [Manter vantagens (cadastrar, editar, remover)](<Artefatos/Diagramas de Sequência/DS08_Manter_vantagens.png>) | US07 |
| DS09 | [Resgatar vantagem](<Artefatos/Diagramas de Sequência/DS09_Resgatar_vantagem.png>) | US03, US04, US08 |
| DS10 | [Validar cupom](<Artefatos/Diagramas de Sequência/DS10_Validar_cupom.png>) | US08 |
| DS11 | [Notificar por e-mail](<Artefatos/Diagramas de Sequência/DS11_Notificar_por_email.png>) | US04, US08 |
| DS12 | [Consultar caixa de e-mails](<Artefatos/Diagramas de Sequência/DS12_Consultar_caixa_de_emails.png>) | US04, US08 |
| DS13 | [Manter alunos (painel admin)](<Artefatos/Diagramas de Sequência/DS13_Manter_alunos_painel_admin.png>) | CRUD |
| DS14 | [Manter empresas parceiras (painel admin)](<Artefatos/Diagramas de Sequência/DS14_Manter_empresas_painel_admin.png>) | CRUD |

As fontes PlantUML ficam em [`Artefatos/Diagramas de Sequência/fontes`](<Artefatos/Diagramas de Sequência/fontes>). Para regenerar os PNGs (Java 8+ e [plantuml.jar](https://plantuml.com/download)):

```bash
cd "Artefatos/Diagramas de Sequência/fontes"
java -jar plantuml.jar -tpng -charset UTF-8 -o .. *.puml
```

---

## 🏛️ Arquitetura e Padrões de Projeto

O Sistema de Moeda Estudantil utiliza a arquitetura **MVC (Model-View-Controller)**, complementada pelo padrão de projeto **DAO (Data Access Object)**. Essa organização permite separar as responsabilidades da aplicação, facilitando a manutenção, a organização e a evolução do sistema.

### MVC (Model-View-Controller)

O padrão MVC organiza a aplicação em três componentes principais:

- **Model (Modelo):** representa as entidades e os dados do sistema, como alunos, usuários e empresas parceiras.
- **View (Visão):** corresponde à interface com a qual os usuários interagem, permitindo visualizar informações e acessar as funcionalidades do sistema.
- **Controller (Controlador):** recebe e processa as requisições, coordenando as operações necessárias para atender às solicitações dos usuários.

No projeto, essa separação pode ser observada na organização das pastas `models`, `controllers` e `frontend`.

### DAO (Data Access Object)

O padrão DAO é utilizado para separar as operações de acesso e persistência dos dados da lógica de controle da aplicação. Ele centraliza operações como consultas, inserções, atualizações e exclusões no banco de dados.

No projeto, esse padrão está representado pela pasta `backend/src/dao`, que contém arquivos como `AlunoDAO.js` e `EmpresaParceiraDAO.js`.

### Organização dos Componentes

A estrutura do projeto está organizada da seguinte forma:

| Diretório ou arquivo | Responsabilidade |
|---|---|
| `backend/src/models/` | Representação das entidades e dos dados do sistema. |
| `backend/src/controllers/` | Processamento das requisições e coordenação das operações. |
| `backend/src/dao/` | Acesso e persistência dos dados no banco de dados. |
| `backend/src/routes/` | Definição das rotas e direcionamento das requisições aos controladores. |
| `backend/src/config/` | Configurações da aplicação, incluindo a conexão com o banco de dados. |
| `backend/database.sqlite` | Banco de dados SQLite utilizado para armazenar as informações. |
| `frontend/` | Arquivos responsáveis pela interface do usuário, incluindo HTML, CSS e JavaScript. |

### Fluxo Geral da Aplicação

De maneira simplificada, o funcionamento segue o fluxo abaixo:

1. O usuário interage com a interface do sistema (**View**).
2. A requisição é encaminhada por uma rota (**Routes**).
3. O controlador (**Controller**) coordena o processamento da solicitação.
4. Quando necessário, o controlador utiliza o DAO para consultar ou modificar os dados.
5. O DAO realiza as operações de persistência no banco de dados (**SQLite**).
6. O resultado é retornado para ser apresentado ao usuário pela interface.

Essa organização promove a separação de responsabilidades e reduz o acoplamento entre as partes do sistema.

---

## 🧩 Release 3 – Padrões de Projeto (Lab05S01)

O enunciado pede **duas** funcionalidades. Para ter uma margem de segurança, o grupo escolheu **três**. Elas se complementam e formam um único fluxo: a configuração define o prazo dos cupons, a fábrica cria o cupom e o resgate controla o ciclo de vida desse cupom.

| # | Funcionalidade (enunciado) | Padrão GoF | Padrões GRASP de apoio |
|---|---|---|---|
| 1 | 2.1 Gerenciamento centralizado das configurações | **Singleton** (criacional) | Information Expert, Low Coupling, Protected Variations |
| 2 | 2.3 Controle do ciclo de vida dos resgates | **State** (comportamental) | Polymorphism, High Cohesion, Controller |
| 3 | 2.4 Emissão de cupons e comprovantes de resgate | **Factory Method** (criacional) | Creator, Polymorphism, Pure Fabrication |

```mermaid
flowchart LR
  CFG["ConfiguracaoSistema (Singleton)"] -- validadeCupomDias --> FAB["DocumentoFactory (Factory Method)"]
  CFG -- creditoSemestralProfessor --> PDAO[ProfessorDAO]
  RES["Resgate (State)"] -- emitirCupom() --> FAB
  FAB -- DocumentoResgate --> RES
  RES -- notificações --> MAIL[EmailService]
```

As fontes PlantUML ficam em [`Artefatos/Lab05 - Padroes de Projeto/fontes`](<Artefatos/Lab05 - Padroes de Projeto/fontes>). Para regenerar os PNGs: `java -jar plantuml.jar -tpng -charset UTF-8 -o .. *.puml`.

### 1. Gerenciamento centralizado das configurações → Singleton

**Problema identificado.** Hoje os parâmetros de negócio estão fixos no código e espalhados pelo projeto. Por exemplo, `CREDITO_SEMESTRAL = 1000` fica em `ProfessorDAO.js`, e o prazo do cupom não existe. Se cada módulo criasse seu próprio objeto de configuração, um módulo poderia usar 1.000 moedas enquanto outro já usaria um valor novo, o que gera inconsistência.

**Responsabilidades.**
- `ConfiguracaoSistema`: ser o único ponto de acesso aos parâmetros `creditoSemestralProfessor`, `validadeCupomDias`, `percentualMaximoBeneficio` e `valorMinimoEnvio`. Também carrega os valores do banco, mantém um cache em memória, valida e persiste as alterações.
- `ConfiguracaoController`: expor `GET/PUT /api/configuracoes` e garantir que só o perfil **ADMIN** possa fazer alterações (middleware `auth`).
- Módulos consumidores (`ProfessorDAO`, `TransacaoDAO`, `DocumentoFactory`): apenas **leem** os valores com `ConfiguracaoSistema.getInstancia().obter(chave)`.

**Justificativa do padrão.** O desafio do enunciado é *"garantir que diferentes módulos compartilhem uma única instância"*, que é exatamente a intenção do **Singleton**: garantir que uma classe tenha uma única instância e oferecer um ponto global de acesso a ela. Alternativas descartadas:
- Variáveis globais ou constantes em vários arquivos: não permitem atualização em tempo de execução nem validação.
- Ler o banco a cada uso: funciona, mas multiplica as consultas e não resolve o acesso centralizado.

No Node.js, o cache de módulos do `require` facilita a implementação: exportar uma única instância ou usar `getInstancia()` com inicialização preguiçosa (*lazy*). Do lado GRASP, a classe é a **Information Expert** sobre os parâmetros. Ela gera **Low Coupling**, porque os módulos dependem de uma interface `obter/atualizar` e não do banco, e aplica **Protected Variations**, já que mudar a origem dos valores (`.env`, banco, serviço externo) não afeta os consumidores.

**Integração com a arquitetura existente.** A classe fica em uma nova pasta `backend/src/config/ConfiguracaoSistema.js`, ao lado de `database.js`, que já é uma instância única do Sequelize. Os valores são persistidos em uma nova tabela `configuracoes (chave, valor)` acessada por um `ConfiguracaoDAO`, o que mantém o padrão DAO. Mudanças necessárias:
- `ProfessorDAO.garantirCreditoSemestral` troca a constante pelo valor da configuração.
- `TransacaoDAO` passa a usar a configuração para validar o envio mínimo.
- A rota de configurações entra em `server.js` e a tela em `admin.html`.

**Diagrama de Estados – `ConfiguracaoSistema`**

![DE01](<Artefatos/Lab05 - Padroes de Projeto/DE01_Configuracao_do_sistema.png>)

**Diagrama de Visão Geral – gerenciar configurações**

![VG01](<Artefatos/Lab05 - Padroes de Projeto/VG01_Gerenciar_configuracoes.png>)

### 2. Controle do ciclo de vida dos resgates → State

**Problema identificado.** Hoje o resgate é só uma `Transacao` do tipo `RESGATE` com o booleano `cupom_utilizado`. Não há como representar os estados cancelado ou expirado. Se esses estados fossem adicionados com `if/switch` sobre um campo `status`, cada operação (`confirmar`, `cancelar`, `expirar`, `emitirCupom`) teria de repetir as mesmas condições, e uma transição proibida, como Confirmado → Solicitado, poderia passar sem ser notada.

**Responsabilidades.**
- `Resgate` (contexto): guarda o estado atual (persistido na coluna `status`) e **delega** cada operação a ele.
- `EstadoResgate` (classe base abstrata): define `emitirCupom()`, `confirmar()`, `cancelar()` e `expirar()`. Por padrão, cada um lança `TransicaoInvalidaError`.
- Estados concretos `EstadoSolicitado`, `EstadoAguardandoUtilizacao`, `EstadoConfirmado`, `EstadoCancelado` e `EstadoExpirado`: cada um sobrescreve **apenas** as transições que permite e executa as ações dessa transição. Exemplos: estornar moedas no cancelamento, definir `dataExpiracao` e notificar por e-mail.
- `VantagemController` / `AlunoPortalController`: recebem as requisições e chamam o contexto (GRASP **Controller**).

**Justificativa do padrão.** O enunciado pergunta *"como organizar os comportamentos e as regras de transição sem concentrar diversas condições em estruturas condicionais extensas"*. O **State** permite que o objeto mude de comportamento quando seu estado interno muda. Cada estado vira uma classe, então:
- As regras ficam coesas (**High Cohesion**) e localizadas: tudo o que pode acontecer em "Aguardando utilização" está em uma única classe.
- As transições inválidas são bloqueadas por padrão: um estado final não sobrescreve nada, então Confirmado → Solicitado é impossível.
- Um novo estado, como "Em análise", entra como uma nova classe, sem mexer nas outras (aberto/fechado). Esse é o GRASP **Polymorphism**: a variação por tipo fica em classes polimórficas, não em condicionais.

O **Strategy** foi descartado porque as estratégias não conhecem umas às outras nem trocam o próprio contexto. Aqui, é o próprio estado que decide qual será o próximo.

**Integração com a arquitetura existente.**
- O modelo `Transacao` ganha `status` (ENUM dos 5 estados) e `data_expiracao`. O campo `cupom_utilizado` passa a ser derivado de `status = CONFIRMADO`, o que mantém o histórico existente.
- `TransacaoDAO.validarCupom` passa a chamar `resgate.confirmar()`.
- Novas rotas `POST /resgates/:id/cancelar` e uma rotina periódica (`setInterval` no `server.js`) que chama `expirar()`.
- As transições rodam dentro de `sequelize.transaction`, como já é feito no envio de moedas.
- O `EmailService` é reutilizado nas notificações.

**Diagrama de Estados – `Resgate`**

![DE02](<Artefatos/Lab05 - Padroes de Projeto/DE02_Ciclo_de_vida_do_resgate.png>)

**Diagrama de Visão Geral – controlar ciclo de vida do resgate**

![VG02](<Artefatos/Lab05 - Padroes de Projeto/VG02_Controlar_ciclo_de_vida_do_resgate.png>)

### 3. Emissão de cupons e comprovantes → Factory Method

**Problema identificado.** Hoje o cupom é apenas uma string gerada por `gerarCodigoCupom()` dentro do `TransacaoDAO`, e o HTML do e-mail é montado no `AlunoPortalController`. O enunciado pede documentos diferentes por categoria:
- **cupom de restaurante**: desconto e estabelecimento;
- **comprovante de mensalidade**: valor e identificação do aluno;
- **voucher de produto**: produto e instruções de retirada.

Colocar essa lógica em um único método com `if (categoria === ...)` concentraria toda a criação em uma só classe.

**Responsabilidades.**
- `DocumentoResgate` (abstrata): contém as operações **comuns**, como `gerarCodigo()`, identificação do resgate e do aluno, definição da validade e `paraEmail()`. Também declara o gancho `preencher()`, que cada tipo concreto implementa.
- Produtos concretos: `CupomRestaurante`, `ComprovanteMensalidade` e `VoucherProduto`.
- `CriadorDocumento` (abstrata): declara o **factory method** `criarDocumento()` e implementa `emitir(resgate)`, que usa esse método.
- Criadores concretos: `CriadorCupomRestaurante`, `CriadorComprovanteMensalidade` e `CriadorVoucherProduto`.
- `DocumentoFactory`: um registro `categoria → criador` que identifica o tipo da vantagem e devolve o criador adequado, sem usar `switch`.

**Justificativa do padrão.** O desafio é *"criar diferentes tipos de cupons sem concentrar toda a lógica de instanciação em uma única classe"*. O **Factory Method** define uma interface para criar um objeto e deixa as subclasses decidirem qual classe concreta instanciar. Com isso:
- O código cliente (o estado `Solicitado`) depende só das abstrações `CriadorDocumento` e `DocumentoResgate`.
- Uma nova categoria, como "Curso", exige apenas um novo produto e um novo criador registrados no mapa.
- O algoritmo comum de emissão (gerar código → preencher → validar → enviar) fica em um só lugar.

O **Abstract Factory** foi descartado porque não há *famílias* de objetos relacionados, só um produto por categoria. A **Simple Factory** com `switch` também foi descartada porque é justamente a condicional extensa que o enunciado quer evitar. No GRASP:
- **Creator**: o criador concreto tem os dados para inicializar o documento.
- **Polymorphism**: cada documento sabe se preencher.
- **Pure Fabrication**: `DocumentoFactory` não representa um conceito do domínio, mas reduz o acoplamento.

**Integração com a arquitetura existente.**
- A entidade `Vantagem` ganha o atributo `categoria` (`RESTAURANTE`, `MENSALIDADE`, `PRODUTO`), escolhido no cadastro feito pela empresa (US07).
- As classes ficam em `backend/src/services/documentos/`.
- `gerarCodigoCupom()` sai do `TransacaoDAO` e vai para `DocumentoResgate.gerarCodigo()`.
- O `AlunoPortalController` deixa de montar o HTML e usa `documento.paraEmail()` com o `EmailService` existente.
- A validade vem do Singleton (`validadeCupomDias`), e a emissão é disparada pelo `EstadoSolicitado.emitirCupom()` da funcionalidade 2.

**Diagrama de Estados – `DocumentoResgate`**

![DE03](<Artefatos/Lab05 - Padroes de Projeto/DE03_Documento_de_resgate.png>)

**Diagrama de Visão Geral – emitir cupons e comprovantes**

![VG03](<Artefatos/Lab05 - Padroes de Projeto/VG03_Emitir_cupons_e_comprovantes.png>)

---

## 📝 Histórias de Usuário (User Stories)

As histórias de usuário foram extraídas com base nos requisitos do sistema e separadas pelo tipo de ator.

### 🎓 Aluno

- **US01 - Cadastro no Sistema:** Como um *aluno*, eu quero *me cadastrar no sistema informando nome, email, CPF, RG, endereço, instituição de ensino e curso*, para que *eu possa criar minha conta e ingressar no sistema de mérito*.
- **US02 - Consulta de Extrato:** Como um *aluno*, eu quero *consultar o extrato da minha conta*, para que *eu possa visualizar o total de moedas que possuo e o histórico de recebimentos e trocas*.
- **US03 - Troca por Vantagens:** Como um *aluno*, eu quero *selecionar e trocar minhas moedas por vantagens cadastradas*, para que *eu obtenha descontos, mensalidades ou materiais em empresas parceiras*.
- **US04 - Recebimento de Notificação:** Como um *aluno*, eu quero *receber uma notificação por e-mail contendo o código do cupom ao realizar uma troca*, para que *eu possa utilizar esse código presencialmente na empresa parceira*.

### 👨‍🏫 Professor

- **US05 - Envio de Moedas:** Como um *professor*, eu quero *enviar moedas para um aluno, indicando o valor e escrevendo um motivo obrigatório*, para que *eu possa reconhecer seu mérito estudantil (bom comportamento, participação etc.)*.
- **US06 - Consulta de Saldo e Histórico:** Como um *professor*, eu quero *consultar o extrato da minha conta*, para que *eu saiba quantas moedas ainda tenho disponíveis para distribuir no semestre e veja para quem já enviei*.

### 🏢 Empresa Parceira

- **US07 - Cadastro de Vantagens:** Como uma *empresa parceira*, eu quero *cadastrar uma vantagem incluindo descrição, foto do produto e custo em moedas*, para que *os alunos possam visualizar e resgatar essas ofertas*.
- **US08 - Conferência de Troca (Notificação):** Como uma *empresa parceira*, eu quero *receber um e-mail com um código gerado pelo sistema sempre que um aluno resgatar uma vantagem minha*, para que *eu possa conferir e validar a troca de forma segura presencialmente*.

### 🔐 Segurança e Acesso Geral (Todos os Usuários)

- **US09 - Autenticação no Sistema:** Como um *usuário (aluno, professor ou parceiro)*, eu quero *fazer login utilizando uma senha cadastrada*, para que *eu possa acessar o sistema e realizar minhas ações de forma segura e autenticada*.

---

## 🛠️ Tecnologias Utilizadas

- **Backend:** Node.js.
- **Banco de dados:** SQLite.
- **Frontend:** HTML, CSS e JavaScript.

**Arquitetura:** MVC (Model-View-Controller).

**Padrão de acesso a dados:** DAO (Data Access Object).
