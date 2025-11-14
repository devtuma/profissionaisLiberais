# Guia de Contribuição

Obrigado por considerar contribuir para o Sistema de Profissionais Liberais!

## Como Contribuir

### Reportar Bugs

Antes de criar um issue de bug:
1. Verifique se o bug já não foi reportado
2. Inclua informações detalhadas sobre o ambiente
3. Forneça passos para reproduzir o bug
4. Inclua screenshots se aplicável

### Sugerir Melhorias

Sugestões são bem-vindas! Ao sugerir uma melhoria:
1. Descreva claramente a funcionalidade desejada
2. Explique por que seria útil
3. Forneça exemplos de uso se possível

### Pull Requests

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças seguindo os padrões abaixo
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## Padrões de Código

### TypeScript/JavaScript
- Use TypeScript sempre que possível
- Siga as regras do ESLint configurado
- Mantenha funções pequenas e focadas
- Documente funções complexas

### Commits
Use mensagens descritivas seguindo o padrão:
- `feat: adiciona nova funcionalidade`
- `fix: corrige bug`
- `docs: atualiza documentação`
- `style: formatação de código`
- `refactor: refatoração de código`
- `test: adiciona ou corrige testes`
- `chore: tarefas de manutenção`

### Backend
- Sempre valide inputs com Zod
- Use o middleware de audit para operações sensíveis
- Implemente testes para novas features
- Mantenha a conformidade LGPD

### Frontend
- Use componentes funcionais com hooks
- Mantenha estado global com Zustand
- Valide formulários com react-hook-form + Zod
- Use Tailwind CSS para estilos

## Testes

Antes de enviar um PR:
- Execute os testes existentes
- Adicione testes para novas funcionalidades
- Verifique se não há erros de TypeScript

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

## LGPD e Segurança

Ao trabalhar com dados sensíveis:
- Use criptografia para dados pessoais
- Implemente logs de auditoria
- Respeite períodos de retenção
- Não exponha dados sensíveis em logs

## Dúvidas?

Abra um issue com a tag "question" ou entre em contato com os mantenedores.

Obrigado por contribuir!
