# ecommerce-bun

## Como subir e executar o servidor Bun

Instale as dependências:

```sh
bun install
```

Execute o servidor em modo de desenvolvimento (com hot reload):

```sh
bun run dev
```

Acesse a aplicação em: `http://localhost:3000`

---

## Configuração do `git-flow-next`

Inicialize o `git-flow-next` no repositório com a estrutura padrão (`main` como branch principal e `develop` como branch de desenvolvimento):

```sh
git flow init -d
```

### Manter branches após finalizar (`keep`)

Para manter as branches locais após executar `finish`:

```sh
git config gitflow.feature.finish.keep true
git config gitflow.bugfix.finish.keep true
git config gitflow.release.finish.keep true
git config gitflow.hotfix.finish.keep true
git config gitflow.support.finish.keep true
```

### Tags e prefixo de tag (`tag` e `tagprefix`)

Para gerar tags automaticamente ao finalizar `release` (com prefixo `v`) e `hotfix`:

```sh
git config gitflow.branch.release.tag true
git config gitflow.branch.release.tagprefix v
git config gitflow.branch.hotfix.tag true
```

### Hook `post-flow-release-start`

Como os arquivos dentro de `.git/hooks/` não são versionados pelo Git, crie o hook `.git/hooks/post-flow-release-start` localmente para gerar automaticamente a tag de baseline `rc-<versão>` ao iniciar uma release:

```sh
cat << 'EOF' > .git/hooks/post-flow-release-start
#!/bin/sh
VERSION=${1:-$(git symbolic-ref --short HEAD | sed 's|^release/||')}
TAG_NAME="rc-$VERSION"

git tag -a "$TAG_NAME" -m "Baseline $TAG_NAME"
echo "Tag '$TAG_NAME' criada."
EOF

chmod +x .git/hooks/post-flow-release-start
```

---

## Uso do `git-flow-next`

> Como todas as configurações `*.finish.keep` estão como `true`, as branches locais não são removidas automaticamente ao executar `finish`.

### Feature (a partir de `develop`)

- Iniciar uma feature:

```sh
git flow feature start <nome-da-feature>
# Exemplo: git flow feature start cadastrar-produto
```

- Finalizar uma feature (faz merge em `develop` e mantém a branch `feature/<nome-da-feature>`):

```sh
git flow feature finish <nome-da-feature>
```

### Bugfix (a partir de `develop`)

- Iniciar um bugfix:

```sh
git flow bugfix start <nome-do-bugfix>
```

- Finalizar um bugfix (faz merge em `develop`):

```sh
git flow bugfix finish <nome-do-bugfix>
```

### Release (a partir de `develop` para `main` e `develop`)

- Iniciar uma release (**sem** o `v` no prefixo da versão, pois o `tagprefix` `v` é aplicado automaticamente apenas na tag final):

```sh
git flow release start <versao>
# Exemplo: git flow release start 1.0.0
```

  Ao iniciar a release, o hook `post-flow-release-start` cria automaticamente a tag anotada `rc-<versao>` (ex.: `rc-1.0.0`).

- Finalizar uma release (faz merge em `main` e `develop` e cria a tag `v<versao>`, ex.: `v1.0.0`):

```sh
git flow release finish <versao>
```

### Hotfix (a partir de `main`)

- Iniciar um hotfix:

```sh
git flow hotfix start <versao>
# Exemplo: git flow hotfix start 1.0.1
```

- Finalizar um hotfix (faz merge em `main` e `develop` e gera a tag da versão):

```sh
git flow hotfix finish <versao>
```
