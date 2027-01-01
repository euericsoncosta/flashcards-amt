# Flashcards Itaitinga

App de revisão para o concurso da Prefeitura de Itaitinga/CE (Edital nº 01/2026), com dois cargos. HTML, CSS e JavaScript puros, sem instalação de pacotes.

| Cargo | Data da prova no app |
| --- | --- |
| Professor de Matemática (abre por padrão) | 21/03/2027 |
| Agente Municipal de Trânsito (AMT) | 20/03/2027 |

Cada cargo tem as suas áreas de cartões e questões e o seu plano de estudos por dia. As áreas comuns aparecem nos dois.

## Publicar no GitHub Pages

1. Crie um repositório público, por exemplo `flashcards-amt`.
2. Envie o conteúdo desta pasta para a raiz do repositório, incluindo a pasta `icones`.
3. Em Settings, Pages, escolha Deploy from a branch, branch `main`, pasta `/ (root)`, e salve.
4. Em alguns minutos o app abre em `https://SEU-USUARIO.github.io/flashcards-amt/`.
5. No celular, abra o endereço no Chrome e use Adicionar à tela inicial. Depois da primeira abertura, funciona sem internet.

## Editar

| Arquivo | O que tem |
| --- | --- |
| `cartas.js` | Os cartões, por área e tema. Cada linha é `["pergunta", "resposta"],` |
| `questoes.js` | As questões de múltipla escolha |
| `plano.js` | O plano de estudos de cada cargo. `a` lista as áreas dos cartões do dia, ou `["erros"]` |
| `placas.js` | Os desenhos das placas de trânsito |
| `app.js` | O funcionamento. Cargos, datas de prova, tamanho da rodada e intervalos estão no topo |
| `estilo.css` | A aparência |
| `sw.js` | O uso sem internet |

Depois de mudar qualquer arquivo, aumente o número em `VERSAO`, no `sw.js`. Sem isso, o celular continua mostrando a versão guardada.

Mudar o texto da pergunta zera o progresso só daquele cartão. Mudar a resposta não afeta o progresso.

## Progresso

Fica no navegador do aparelho. Para trocar de celular, use Salvar cópia do progresso e Restaurar cópia, na tela inicial.

Fonte: Overpass, licença SIL Open Font License 1.1.
