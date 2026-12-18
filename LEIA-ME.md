# Traço Studio 1.0.1

Editor raster para desenho no navegador, inspirado na organização visual da referência fornecida (Photoshop). Interface própria, em português. O projeto foi desenvolvido em HTML, CSS e JavaScript com Canvas 2D. Não usa CDN nem serviços externos para desenhar. Não é um substituto completo do Photoshop.

## Deploy rápido: public_html

1. Extraia `traco-studio.zip`.
2. Copie **o conteúdo** da pasta `public_html` para a pasta `public_html` da hospedagem. `index.html`, `app.js` e `core.js` devem ficar juntos.
3. Acesse `https://seu-dominio.com/`. Se preferir uma subpasta, envie para `public_html/traco/` e acesse `https://seu-dominio.com/traco/`.
4. Use HTTPS para instalação como PWA e modo offline. O host precisa servir `.js` como JavaScript e `.webmanifest` como JSON; hospedagens estáticas usuais já fazem isso. Caso um arquivo seja bloqueado por regras antigas de rewrite, exclua a pasta do editor dessas regras.

Não há build, instalador, credenciais iniciais, banco, PHP ou Node em produção. Em Netlify, envie a pasta `public_html` como deploy estático; no Git, use `dist` como pasta de publicação, sem comando de build. Essa é uma aplicação local no navegador: um servidor público disponibiliza o editor, mas não recebe os desenhos.

## Uso local

Abra um terminal na pasta `public_html` e execute `python -m http.server 8000` (no Windows também pode usar `py -m http.server 8000`). Abra `http://localhost:8000` no navegador. Não abra `index.html` diretamente por `file://`: o aplicativo usa módulos JavaScript e um service worker. Python é necessário apenas para esse servidor local de teste.

## Funcionalidades implementadas

- Pincel, lápis, borracha, preenchimento com tolerância e conta-gotas da composição visível.
- Retângulos, elipses, linhas e texto rasterizado em camada própria.
- Seleção retangular, cópia/recorte internos, colagem em nova camada, apagamento e recorte do documento.
- Camadas com visibilidade, bloqueio, nome, opacidade, modos de mesclagem, reordenação, duplicação e mesclagem.
- Posição, escala, rotação e espelhamento horizontal da camada.
- Brilho, contraste, escala de cinza e inversão de cores na camada ativa.
- Importação PNG, JPG, WebP, GIF (primeiro quadro) e BMP; exportação PNG, JPG e WebP conforme suporte do navegador.
- Arquivo `.traco` para salvar e reabrir camadas; salvamento automático de um projeto por navegador em IndexedDB.
- Temas claro/escuro, zoom, pan, réguas, grade, modo desenho, tela cheia e atalhos.
- PWA com assets locais, manifesto e cache offline após o primeiro acesso bem-sucedido.

A seleção limita pincéis, formas e preenchimento. O texto adicionado é rasterizado; mover, redimensionar e girar operam na camada. Brilho/contraste alteram pixels. A mesclagem exige que as duas camadas estejam desbloqueadas. Desbloqueie o Papel ou crie outra camada para editar o fundo. Dê dois cliques no nome de uma camada para renomear.

## Modo desenho

Clique em **Modo desenho**, na barra superior, para ocultar menus, ferramentas e painéis. O desenho ocupa toda a janela e mantém a ferramenta, a cor e a camada atuais. Clique no botão flutuante **Mostrar menus** ou pressione **Esc** para voltar. **Tab** alterna o modo quando você não está editando um campo; os atalhos das ferramentas, desfazer/refazer e zoom continuam disponíveis.

## Arquivos e backups

**Salvar** baixa um `.traco` editável. **Exportar** baixa uma imagem achatada. Exportar PNG não salva as camadas. O salvamento automático é local, por navegador, perfil e endereço do site: limpar os dados, trocar o domínio ou usar outro dispositivo não transporta o desenho. Faça backups em `.traco`, especialmente antes de criar ou abrir outro documento. Modo anônimo, restrições do navegador ou falta de espaço podem impedir salvamento local.

O editor não envia imagens a uma API. O histórico é limitado a 16 estados e 40 MB de snapshots comprimidos; o histórico não é incluído no arquivo `.traco`. Limites: 4096 px por lado, 16 MP por documento, 24 camadas e 64 MP somados entre as camadas. Projetos complexos exigem mais memória.

## Instalação e atualização

Em navegadores compatíveis, Ajuda → Instalar aplicativo aparece quando a instalação é oferecida. No iOS: Compartilhar → Adicionar à Tela de Início. O primeiro acesso exige internet e HTTPS; o offline depende do cache concluído. Para atualizar a aplicação, substitua os arquivos e incremente `CACHE` em `sw.js`. Feche todas as abas antigas e reabra: a nova versão assume quando o service worker anterior deixa de controlar abas. Não apague os dados do site para atualizar sem exportar o projeto antes.

## Limitações e validação

Não lê PSD/PSB; não oferece objetos vetoriais editáveis, máscaras de camada, filtros não destrutivos, CMYK, preenchimento generativo, gestão ICC, tipografia avançada ou edição profissional completa. Não há contas, colaboração ou sincronização entre dispositivos. Não é possível reconstruir comportamentos internos de um software apenas pela captura.

21 testes do motor raster passaram usando Canvas em Node: composição, opacidade, mesclagem, preenchimento, seleção, apagamento, undo/redo, validação e roundtrip dos projetos, recorte, transforms, duplicação e ajustes. Sintaxe JS, IDs, referências DOM, controles e arquivos PWA foram verificados estaticamente. A interface, pointer events, pressão real de caneta, IndexedDB, download, instalação e offline **não foram testados em um navegador neste ambiente**. A comparação visual por screenshots/SSIM não foi executada. Consulte `RELATORIO.md`.

## Código

`index.html`: interface. `style.css`: temas e responsividade. `app.js`: interações e persistência. `core.js`: motor raster. `sw.js`: cache offline. `manifest.webmanifest`: instalação. Todo o código de produção é servido diretamente. Os testes do repositório usam `@napi-rs/canvas` apenas em desenvolvimento (`npm install`, `npm test`); essa dependência não vai à hospedagem.
