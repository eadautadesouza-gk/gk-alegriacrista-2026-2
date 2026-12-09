# Hinário GK 2026

Site do hinário: página dos convidados (`index.html`) e área de admin (`admin.html`).
As músicas e as configurações ficam em `data/songs.js`. O site também abre direto no computador (dois cliques no `index.html`), mas o admin só funciona depois de publicado no GitHub.

## Publicar no GitHub Pages (uma vez só)

1. Entre em github.com e clique em **New repository**. Dê um nome, por exemplo `hinario-gk-2026`, deixe como **Public** e clique em **Create repository**.
2. Na página do repositório vazio, clique em **uploading an existing file**.
3. Arraste para lá **todo o conteúdo** desta pasta (os arquivos `index.html`, `admin.html`, `.nojekyll`, `LEIA-ME.md` e as pastas `assets` e `data`). Clique em **Commit changes**.
4. Vá em **Settings › Pages**. Em *Source* escolha **Deploy from a branch**, branch **main**, pasta **/ (root)**, e clique em **Save**.
5. Em 1 a 2 minutos o site fica no ar em `https://SEU-USUARIO.github.io/hinario-gk-2026/`. Esse é o link para os convidados (dá para gerar um QR Code dele).

## Usar o admin

1. Abra `https://SEU-USUARIO.github.io/hinario-gk-2026/admin.html`.
2. Crie a chave de acesso seguindo o passo a passo que aparece na própria página ("Como criar a chave"). Ela só precisa de acesso de **Contents: Read and write** a este repositório.
3. Cole a chave e clique em **Entrar**. O usuário e o repositório já vêm preenchidos.
4. Adicione, edite, reordene ou exclua músicas. Em "Evento e Spotify" você muda os textos e o link da playlist.
5. Clique em **Publicar no site**. O site dos convidados atualiza em 1 a 2 minutos.

A chave fica guardada só no navegador onde você entrou. Clique em **Sair** se estiver num computador emprestado.

## Cifras

Cole a cifra com os acordes na linha de cima da letra, como nas cifras de violão. O site detecta as linhas de acordes sozinho: no modo **Letra** elas somem, e no modo **Cifra** aparecem coloridas, com botões para mudar o tom.
