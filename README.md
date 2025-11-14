# Sistema para Profissionais Liberais

Sistema completo de gestão para profissionais liberais (médicos, dentistas, psicólogos, advogados, contadores, etc.) com foco em conformidade legal (LGPD) e gestão financeira/tributária.

## Funcionalidades Principais

### 1. Agenda de Consultas/Atendimentos
- Agendamento de consultas com verificação de conflitos
- Múltiplos status (agendado, confirmado, em andamento, concluído, cancelado)
- Verificação de horários disponíveis
- Integração com convênios

### 2. Prontuário Eletrônico
- Criação e gerenciamento de prontuários por consulta
- Templates personalizados por especialidade
- Criptografia de campos sensíveis (conformidade LGPD)
- Histórico completo do paciente
- Campos personalizáveis por profissional

### 3. Controle de Honorários e RPA
- Emissão de recibos profissionais (PDF)
- Geração de RPA com cálculo automático de INSS e IRRF
- Controle de status (emitido, pago, cancelado)
- Numeração automática de documentos

### 4. Cálculo de Impostos
Suporte para múltiplos regimes tributários:
- **MEI**: Cálculo de DAS fixo
- **Simples Nacional**: Cálculo por anexo
- **Lucro Presumido**: Cálculo de IR e ISS
- **Autônomo PF**: Cálculo de INSS, IRPF e ISS

### 5. Gestão de Convênios e Reembolsos
- Cadastro de convênios/planos de saúde
- Tabelas de procedimentos por convênio
- Relatórios de atendimentos por convênio
- Controle de valores para reembolso

### 6. Controle de Despesas Dedutíveis
- Registro de despesas por categoria
- Marcação de despesas dedutíveis
- Upload de documentos fiscais (NF, recibos)
- Relatórios por categoria

### 7. Relatórios para IR
- Relatório anual de receitas e despesas
- Cálculo de impostos pagos (INSS, IRPF, ISS)
- Detalhamento por categoria de despesa
- Breakdown mensal de receitas

### 8. Arquivo de Documentos (LGPD)
- Upload seguro de documentos
- Criptografia automática de arquivos
- Controle de retenção de dados
- Log de acesso completo (auditoria)
- Exclusão automática após período de retenção

### 9. Integração com Conselhos de Classe
Validação de registro profissional:
- CRM (Medicina)
- CRO (Odontologia)
- CRP (Psicologia)
- OAB (Advocacia)
- CRC (Contabilidade)
- CREA (Engenharia)
- CAU (Arquitetura)

## Arquitetura do Sistema

### Backend
- **Node.js** + **TypeScript**
- **Express** para API REST
- **Prisma ORM** + **PostgreSQL**
- **JWT** para autenticação
- **PDFKit** para geração de recibos/RPAs
- **AES-256-GCM** para criptografia (LGPD)
- **Winston** para logs
- **Zod** para validação

### Frontend (a ser desenvolvido)
- **React** + **TypeScript**
- **Vite** para build
- **React Router** para navegação
- **Axios** para API calls
- **Tailwind CSS** para estilização

### Banco de Dados
- **PostgreSQL** com schema completo
- Modelos principais:
  - Users & Professionals & Patients
  - Appointments
  - MedicalRecords & Templates
  - Receipts & RPAs
  - Expenses & TaxCalculations
  - Insurances & Contracts
  - Documents
  - AuditLogs

## Instalação e Configuração

### Pré-requisitos
- Node.js 18+
- PostgreSQL 14+
- npm ou yarn

### 1. Clone o repositório
```bash
git clone <repository-url>
cd profissionaisLiberais
```

### 2. Instale as dependências
```bash
npm install
```

### 3. Configure o banco de dados
```bash
# Copie o arquivo de exemplo
cp backend/.env.example backend/.env

# Edite o arquivo .env com suas configurações
# DATABASE_URL="postgresql://user:password@localhost:5432/profissionais_liberais"
```

### 4. Execute as migrações
```bash
cd backend
npm run prisma:migrate
```

### 5. Inicie o servidor
```bash
# Backend
npm run dev:backend

# Frontend (quando estiver pronto)
npm run dev:frontend

# Ou ambos simultaneamente
npm run dev
```

## API Endpoints

### Autenticação
- `POST /api/auth/register` - Registrar usuário
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Perfil do usuário (autenticado)

### Agendamentos
- `POST /api/appointments` - Criar agendamento
- `GET /api/appointments/:id` - Buscar agendamento
- `GET /api/appointments/professional/:id` - Listar por profissional
- `GET /api/appointments/patient/:id` - Listar por paciente
- `GET /api/appointments/professional/:id/available-slots` - Horários disponíveis
- `PUT /api/appointments/:id` - Atualizar agendamento
- `PATCH /api/appointments/:id/status` - Atualizar status
- `DELETE /api/appointments/:id` - Deletar agendamento

### Prontuários
- `POST /api/medical-records` - Criar prontuário
- `GET /api/medical-records/:id` - Buscar prontuário
- `GET /api/medical-records/patient/:id` - Listar por paciente
- `PUT /api/medical-records/:id` - Atualizar prontuário

### Templates de Prontuário
- `POST /api/medical-records/templates/professional/:id` - Criar template
- `GET /api/medical-records/templates/professional/:id` - Listar templates
- `PUT /api/medical-records/templates/:id` - Atualizar template
- `DELETE /api/medical-records/templates/:id` - Deletar template

### Financeiro - Recibos
- `POST /api/financial/receipts` - Criar recibo
- `GET /api/financial/receipts/professional/:id` - Listar recibos
- `PATCH /api/financial/receipts/:id/status` - Atualizar status

### Financeiro - RPAs
- `POST /api/financial/rpas` - Criar RPA
- `GET /api/financial/rpas/professional/:id` - Listar RPAs
- `PATCH /api/financial/rpas/:id/status` - Atualizar status

### Financeiro - Despesas
- `POST /api/financial/expenses` - Criar despesa
- `GET /api/financial/expenses/professional/:id` - Listar despesas
- `PUT /api/financial/expenses/:id` - Atualizar despesa
- `DELETE /api/financial/expenses/:id` - Deletar despesa

### Financeiro - Impostos
- `POST /api/financial/taxes/calculate/:id` - Calcular impostos do mês
- `GET /api/financial/taxes/professional/:id` - Listar cálculos
- `GET /api/financial/taxes/ir-report/:id` - Relatório anual IR

### Convênios
- `POST /api/insurances` - Criar convênio (admin)
- `GET /api/insurances` - Listar convênios
- `PUT /api/insurances/:id` - Atualizar convênio
- `DELETE /api/insurances/:id` - Deletar convênio

### Contratos de Convênio
- `POST /api/insurances/contracts` - Criar contrato
- `GET /api/insurances/contracts/professional/:id` - Listar contratos
- `PUT /api/insurances/contracts/:id` - Atualizar contrato
- `DELETE /api/insurances/contracts/:id` - Deletar contrato
- `GET /api/insurances/reimbursement-report/:id` - Relatório de reembolso

### Documentos
- `POST /api/documents/upload` - Upload de documento
- `GET /api/documents` - Listar documentos
- `GET /api/documents/:id` - Buscar documento
- `GET /api/documents/:id/download` - Download de documento
- `PATCH /api/documents/:id/retention` - Atualizar retenção
- `DELETE /api/documents/:id` - Deletar documento
- `GET /api/documents/:id/access-log` - Log de acesso (LGPD)

### Conselhos de Classe
- `GET /api/councils/validate/:type/:number/:state` - Validar registro

## Conformidade LGPD

O sistema implementa as seguintes medidas de conformidade com a LGPD:

### 1. Criptografia de Dados Sensíveis
- Algoritmo: AES-256-GCM
- Campos de prontuários médicos são criptografados
- Documentos são criptografados antes de armazenamento
- Senhas são hasheadas com bcrypt

### 2. Auditoria Completa
- Tabela `audit_logs` registra todas as ações
- Log de acesso a documentos sensíveis
- Registro de IP e User-Agent
- Histórico de alterações

### 3. Controle de Retenção
- Configuração de período de retenção por documento
- Exclusão automática após vencimento
- Sistema de limpeza periódica

### 4. Direitos do Titular
- Acesso aos dados (endpoint de profile)
- Exclusão de dados (soft delete com log)
- Portabilidade (endpoints de export)
- Log de consentimento

### 5. Segurança
- Autenticação JWT
- Autorização por roles
- Rate limiting (a ser implementado)
- HTTPS obrigatório em produção

## Estrutura de Pastas

```
profissionaisLiberais/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Schema do banco de dados
│   ├── src/
│   │   ├── controllers/           # Controllers da API
│   │   ├── services/              # Lógica de negócio
│   │   ├── routes/                # Rotas da API
│   │   ├── middlewares/           # Middlewares (auth, audit, etc)
│   │   ├── utils/                 # Utilitários (encryption, jwt, etc)
│   │   └── index.ts               # Entry point
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/                       # A ser desenvolvido
├── package.json
└── README.md
```

## Variáveis de Ambiente

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/profissionais_liberais"

# JWT
JWT_SECRET="your-secret-key-change-in-production"
JWT_EXPIRES_IN="7d"

# Server
PORT=3000
NODE_ENV="development"

# Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR="./uploads"

# Encryption (LGPD)
ENCRYPTION_KEY="your-32-character-encryption-key"

# APIs de Conselhos (opcional)
CRM_API_KEY=""
CRO_API_KEY=""
# ... outros conselhos
```

## Próximos Passos

### Frontend
- [ ] Setup React + Vite
- [ ] Componentes de UI
- [ ] Dashboard profissional
- [ ] Agenda visual (calendar)
- [ ] Formulários de prontuário
- [ ] Relatórios financeiros
- [ ] Upload de documentos

### Backend
- [ ] Rate limiting
- [ ] Email notifications
- [ ] Backup automático
- [ ] Cronjobs para limpeza LGPD
- [ ] Webhooks de integração
- [ ] API de terceiros (pagamentos, etc)

### DevOps
- [ ] Docker setup
- [ ] CI/CD pipeline
- [ ] Monitoring e alertas
- [ ] Documentação OpenAPI/Swagger

## Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## Licença

MIT License

## Suporte

Para dúvidas e suporte, abra uma issue no GitHub.

---

**ATENÇÃO**: Este sistema lida com dados sensíveis de saúde e financeiros. Certifique-se de:
- Usar HTTPS em produção
- Configurar backups regulares
- Manter dependências atualizadas
- Realizar auditorias de segurança
- Seguir as melhores práticas de LGPD
