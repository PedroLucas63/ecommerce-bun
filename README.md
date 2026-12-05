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

### Hooks de Release (`pre-flow-release-start`, `post-flow-release-start` e `post-commit`)

Como os arquivos dentro de `.git/hooks/` não são versionados pelo Git, crie os hooks abaixo localmente para garantir o padrão `release/<X.Y>` e gerar automaticamente as tags `rc-<X.Y>.0` (no início da release) e `rc-<X.Y>.Z` (a cada novo commit na branch de release):

```sh
cat << 'EOF' > .git/hooks/pre-flow-release-start
#!/bin/sh
VERSION=${1#release/}

if ! echo "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+$'; then
  echo "Erro: A branch de release deve estar no formato release/<X.Y> (ex.: git flow release start 2.3)." >&2
  exit 1
fi
EOF

cat << 'EOF' > .git/hooks/post-flow-release-start
#!/bin/sh
VERSION=${1:-$(git symbolic-ref --short HEAD | sed 's|^release/||')}
VERSION=${VERSION#release/}

if ! echo "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+$'; then
  echo "Erro: A versão da release ('$VERSION') deve estar no formato X.Y (ex.: 2.3)." >&2
  exit 1
fi

TAG_NAME="rc-$VERSION.0"

git tag -a "$TAG_NAME" -m "Baseline $TAG_NAME"
echo "Tag '$TAG_NAME' criada."
EOF

cat << 'EOF' > .git/hooks/post-commit
#!/bin/sh
BRANCH=$(git symbolic-ref --short HEAD 2>/dev/null) || exit 0

case "$BRANCH" in
  release/*) ;;
  *) exit 0 ;;
esac

VERSION=${BRANCH#release/}
if ! echo "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+$'; then
  echo "Aviso: Branch '$BRANCH' não segue o formato release/<X.Y>; tag rc não criada." >&2
  exit 0
fi

BASE_TAG="rc-$VERSION.0"
if ! git rev-parse -q --verify "refs/tags/$BASE_TAG" >/dev/null; then
  echo "Aviso: Tag base '$BASE_TAG' não encontrada; tag rc não criada." >&2
  exit 0
fi

COMMIT_COUNT=$(git rev-list --count "$BASE_TAG..HEAD")
if [ "$COMMIT_COUNT" -le 0 ]; then
  exit 0
fi

TAG_NAME="rc-$VERSION.$COMMIT_COUNT"
git tag -f -a "$TAG_NAME" -m "Release Candidate $TAG_NAME"
echo "Tag '$TAG_NAME' criada."
EOF

chmod +x .git/hooks/pre-flow-release-start .git/hooks/post-flow-release-start .git/hooks/post-commit
```

---

## Uso do `git-flow-next`

> **Importante:** O comando `git flow ... finish` **não deve ser utilizado**, pois o servidor remoto não aceita commits/pushes diretos nas branches `main` e `develop`.
> Em vez de usar `finish`, envie a branch (e eventuais tags) para o remoto e abra um Pull Request utilizando o GitHub CLI (`gh`).

### Feature (a partir de `develop`)

- Iniciar uma feature:

```sh
git flow feature start <nome-da-feature>
# Exemplo: git flow feature start cadastrar-produto
```

- Enviar a branch e abrir PR para `develop`:

```sh
git push -u origin feature/<nome-da-feature>
gh pr create --base develop
```

### Bugfix (a partir de `develop`)

- Iniciar um bugfix:

```sh
git flow bugfix start <nome-do-bugfix>
```

- Enviar a branch e abrir PR para `develop`:

```sh
git push -u origin bugfix/<nome-do-bugfix>
gh pr create --base develop
```

### Release (a partir de `develop` para `main` e `develop`)

- Iniciar uma release sempre no formato `<X.Y>` (ex.: `2.3`, criando a branch `release/2.3`):

```sh
git flow release start <X.Y>
# Exemplo: git flow release start 2.3
```

  - Ao iniciar a release, o hook `pre-flow-release-start` valida o formato `<X.Y>` e o `post-flow-release-start` cria automaticamente a tag anotada `rc-<X.Y>.0` (ex.: `rc-2.3.0`).
  - Após cada commit na branch `release/<X.Y>`, o hook `post-commit` cria automaticamente a tag `rc-<X.Y>.Z`, onde `Z` é o número de commits após `rc-<X.Y>.0` (ex.: no 10º commit da release `2.3`, é criada a tag `rc-2.3.10`).

- Enviar a branch, as tags de RC e abrir os PRs para `main` e `develop` (não usar `git flow release finish`):

```sh
git push -u origin release/<X.Y> --follow-tags
gh pr create --base main
gh pr create --base develop
```

### Hotfix (a partir de `main`)

- Iniciar um hotfix:

```sh
git flow hotfix start <versao>
# Exemplo: git flow hotfix start 1.0.1
```

- Enviar a branch e abrir os PRs para `main` e `develop` (não usar `git flow hotfix finish`):

```sh
git push -u origin hotfix/<versao>
gh pr create --base main
gh pr create --base develop
```
