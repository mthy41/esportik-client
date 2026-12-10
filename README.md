# Esportik

Frontend da Semana Acadêmica de Educação Física, feito com SvelteKit.

```sh
npm ci
cp .env.example .env
npm run dev
```

Abra http://localhost:5173 com o backend em execução. O frontend consulta
`GET /modalities` pelo endereço definido em `API_BASE_URL`. O exemplo aponta
para o gateway local na porta 8000.

Para verificar se o gateway está servindo a lista, execute no terminal:

```sh
curl -i http://localhost:8000/modalities
```

`npm run check` verifica os tipos e `npm run build` gera a versão de produção.
