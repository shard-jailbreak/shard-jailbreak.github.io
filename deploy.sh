#!/usr/bin/env bash
# Deploy the SHARD page to Cloudflare Pages.
#
# wrangler uploads the whole directory and does NOT honour .gitignore, so the
# raw camera originals (~1 GB of .mov / .zip / HEVC) would be pushed too — and
# Cloudflare Pages rejects any single file over 25 MiB. We stage a clean copy
# first, verify it, then deploy that.
#
#   ./deploy.sh                 -> project "shard-site"
#   ./deploy.sh my-project      -> project "my-project"
#   SKIP_GIT_CHECK=1 ./deploy.sh  -> deploy without the git freshness check
#
# This script publishes the WORKING TREE, not origin/main. Several people push
# to this repo, so it refuses to deploy from a checkout that is behind the
# remote — otherwise a teammate's pushed fix silently disappears from the live
# site while still being present in git.

set -euo pipefail
cd "$(dirname "$0")"

PROJECT="${1:-shard-site}"

if [ -z "${SKIP_GIT_CHECK:-}" ] && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  BRANCH="$(git rev-parse --abbrev-ref HEAD)"
  if git rev-parse --abbrev-ref "@{upstream}" >/dev/null 2>&1; then
    if git fetch --quiet origin 2>/dev/null; then
      BEHIND="$(git rev-list --count "HEAD..@{upstream}")"
      if [ "$BEHIND" -gt 0 ]; then
        echo "ERROR: $BRANCH is $BEHIND commit(s) behind @{upstream}." >&2
        echo "Deploying now would publish a stale page and drop this work:" >&2
        git --no-pager log --oneline --format='  %h %an: %s' "HEAD..@{upstream}" >&2
        echo >&2
        echo "Run 'git pull --rebase' first, or SKIP_GIT_CHECK=1 ./deploy.sh to override." >&2
        exit 1
      fi
    else
      echo "WARNING: could not reach origin; deploying without a freshness check." >&2
    fi
  fi
  if ! git diff --quiet || ! git diff --cached --quiet; then
    echo "NOTE: deploying uncommitted local changes." >&2
  fi
fi

# Headless auth: wrangler login is OAuth (needs a browser + localhost callback),
# so authenticate with an API token instead. Keep these out of the repo.
[ -f "$HOME/.cloudflare.env" ] && . "$HOME/.cloudflare.env"
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] && [ ! -d "$HOME/.config/.wrangler" ]; then
  cat >&2 <<'MSG'
ERROR: no Cloudflare credentials.

Create a token at dash.cloudflare.com -> My Profile -> API Tokens ->
Create Token -> Custom token, with permission:
    Account | Cloudflare Pages | Edit

Then, on this machine:
    umask 077
    cat > ~/.cloudflare.env <<'EOF'
    export CLOUDFLARE_API_TOKEN=<token>
    export CLOUDFLARE_ACCOUNT_ID=<account id>
    EOF

This script sources that file automatically.
MSG
  exit 1
fi

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

rsync -a --quiet \
  --exclude '.git' \
  --exclude 'deploy.sh' \
  --exclude 'node_modules/' \
  --exclude 'package.json' \
  --exclude 'package-lock.json' \
  --exclude '.cloudflare.env' \
  --exclude '*.env' \
  --exclude 'static/media/videos/Videos/' \
  --exclude 'static/media/videos/*.mov' \
  --exclude 'static/media/videos/spot_*.mp4' \
  --exclude 'static/media/videos/*.zip' \
  ./ "$STAGE/"

echo "Staged $(du -sh "$STAGE" | cut -f1) across $(find "$STAGE" -type f | wc -l) files"

if find "$STAGE" -type f -size +25M | grep -q .; then
  echo "ERROR: these exceed Cloudflare's 25 MiB per-file limit:" >&2
  find "$STAGE" -type f -size +25M -printf '  %10s  %P\n' >&2
  exit 1
fi

# Wrangler v4 requires Node 20+; fall back to the v3 line on older Node.
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -ge 20 ]; then WRANGLER="wrangler@4"; else WRANGLER="wrangler@3"; fi
echo "Node $NODE_MAJOR -> using $WRANGLER"

# --branch is REQUIRED. Without it wrangler infers the branch from git, and any
# branch that isn't the project's production branch ("main") silently deploys to
# a preview URL instead of shard-site.pages.dev.
npx --yes "$WRANGLER" pages deploy "$STAGE" --project-name "$PROJECT" --branch main
