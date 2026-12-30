#!/bin/bash
# Connects this folder to GitHub and Instagram, then offers to post.
# Keys are typed here, hidden, and go only to GitHub's encrypted secrets.
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"
REPO=youlane-posters
say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
stop() { printf '\n%s\n' "$1" >&2; exit 1; }
yes_to() { local a; read -r -p "$1 [y/N] " a; [[ "$a" == [yY]* ]]; }
# Passes the key through standard input, so it never shows in the process list.
get() { printf 'header = "Authorization: Bearer %s"\n' "$2" | curl -sS -m 30 -K - "$1"; }

command -v node >/dev/null || stop "Node.js is missing. Ask Claude to install it."
command -v gh >/dev/null || stop "The GitHub tool (gh) is missing. Ask Claude to install it."

say "1 of 4: GitHub"
gh auth status -h github.com >/dev/null 2>&1 || gh auth login -h github.com -p https -w -s workflow
OWNER=$(gh api user -q .login)
echo "Signed in as $OWNER"

say "2 of 4: Buffer, which posts to Instagram for you"
echo "In Buffer: connect Instagram first, then make a key at publish.buffer.com/settings/api"
echo "with every permission ticked. To stop, press Ctrl + C."
NAME=
while [ -z "$NAME" ]; do
  read -r -s -p "Paste the key here (nothing will show), then press Enter: " KEY || stop "Stopped."
  echo
  KEY=$(printf %s "$KEY" | tr -d '[:space:]')
  [ -n "$KEY" ] || { echo "Nothing was pasted. Copy the key first, then press Cmd + V here."; continue; }
  echo "Got ${#KEY} characters. Checking with Buffer..."
  FOUND=$(BUFFER_KEY="$KEY" node scripts/buffer.mjs whoami 2>&1) || { echo "$FOUND" | grep -m1 'Error:' || true; echo "Buffer did not accept that key."; continue; }
  [ -n "$FOUND" ] || { echo "The key works, but no Instagram account is connected in Buffer yet. Connect it, then paste the key again."; continue; }
  while IFS=$'\t' read -r -u 3 ORG CHANNEL LABEL _ STATE; do
    [ "$STATE" = on ] || { echo "@$LABEL needs to be connected again in Buffer."; continue; }
    if yes_to "Post to @$LABEL?"; then NAME=$LABEL; break; fi
  done 3<<< "$FOUND"
done

say "3 of 4: OpenRouter key, for new posters every week"
read -r -s -p "Paste it here, or press Enter to add it later: " OR; echo
OR=$(printf %s "$OR" | tr -d '[:space:]')
if [ -n "$OR" ]; then
  get https://openrouter.ai/api/v1/key "$OR" | grep -q '"data"' || stop "OpenRouter did not accept that key."
fi

say "4 of 4: Upload"
if ! gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "This makes a PUBLIC repository, $OWNER/$REPO, with the posters and scripts in this folder."
  echo "Your app's code and your keys are not in it."
  yes_to "Create it?" || stop "Stopped. Nothing was uploaded."
  gh repo create "$REPO" --public >/dev/null
fi
[ -d .git ] || git init -q -b main
git config user.name "$OWNER"
git config user.email "$(gh api user -q .id)+$OWNER@users.noreply.github.com" # Keeps your address private.
git config credential.helper ''
git config --add credential.helper '!gh auth git-credential'
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
git add -A
git diff --cached --quiet || git commit -qm "Youlane posters"
if git ls-remote --exit-code origin main >/dev/null 2>&1; then git pull -q --rebase origin main; fi

# Secrets go in before the workflows, so a scheduled run never lacks them.
printf %s "$KEY" | gh secret set BUFFER_KEY --repo "$OWNER/$REPO"
gh variable set BUFFER_ORG --body "$ORG" --repo "$OWNER/$REPO"
gh variable set BUFFER_CHANNEL --body "$CHANNEL" --repo "$OWNER/$REPO"
[ -z "$OR" ] || printf %s "$OR" | gh secret set OPENROUTER_KEY --repo "$OWNER/$REPO"
gh api -X PUT "repos/$OWNER/$REPO/actions/permissions/workflow" \
  -f default_workflow_permissions=write -F can_approve_pull_request_reviews=true >/dev/null
git push -q -u origin main
echo "Uploaded: https://github.com/$OWNER/$REPO"
# Off until the question below is answered. GitHub needs a moment to notice it.
OFF=
for _ in 1 2 3 4 5 6; do gh workflow disable post.yml --repo "$OWNER/$REPO" 2>/dev/null && OFF=1 && break; sleep 5; done
[ -n "$OFF" ] || gh workflow list --all --repo "$OWNER/$REPO" | grep -q disabled || stop "Could not pause posting while asking. Run this again."

say "Ready. Next poster:"
if command -v node >/dev/null; then node scripts/publish.mjs --dry; fi
echo
if yes_to "Publish it to @$NAME now, and then one every 30 minutes?"; then
  gh workflow enable post.yml --repo "$OWNER/$REPO"
  for _ in 1 2 3 4 5 6; do gh workflow run post.yml --repo "$OWNER/$REPO" && break; sleep 5; done
  sleep 6
  RUN=$(gh run list --repo "$OWNER/$REPO" --workflow post.yml --limit 1 --json databaseId -q '.[0].databaseId')
  [ -n "$RUN" ] || stop "The run did not start. Try Actions on GitHub."
  gh run watch "$RUN" --repo "$OWNER/$REPO" --exit-status >/dev/null || stop "Posting failed. See: https://github.com/$OWNER/$REPO/actions"
  git pull -q --rebase origin main
  echo "Published: https://www.instagram.com/$NAME/"
  echo "To pause: gh workflow disable post.yml --repo $OWNER/$REPO   (enable starts it again)"
else
  echo "Not posted, and automatic posting is off. To start it:"
  echo "  gh workflow enable post.yml --repo $OWNER/$REPO"
fi
