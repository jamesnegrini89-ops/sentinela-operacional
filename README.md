# Sentinela Operacional

Aplicativo PWA não oficial para apoio à redação e conferência de históricos policiais.

## Modos de geração

1. **Assistente offline por regras e modelos**: funciona em qualquer aparelho após a primeira abertura.
2. **IA local opcional**: baixa um modelo de aproximadamente 1 GB, utiliza WebGPU e executa a geração no próprio navegador.

## Segurança

- Não publique a base do POP em repositório público.
- Importe o arquivo JSON localmente em cada aparelho.
- Não utilize o GitHub como banco de dados de ocorrências.
- Revise qualquer texto antes do uso oficial.
- A IA local pode errar ou inventar informações; elimine qualquer frase não confirmada.

## Estrutura

- `index.html`
- `manifest.webmanifest`
- `service-worker.js`
- `css/styles.css`
- `js/app.js`
- `js/db.js`
- `js/rules.js`
- `js/local-ai.js`
- `data/base-procedimentos.json`
- `data/base-juridica.json`
- `icons/`

## GitHub Pages

Publique a branch `main` a partir da pasta `/ (root)`.
