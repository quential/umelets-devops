#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
set -o noclobber
if [[ -f .env ]]; then
  printf '%s\n' 'Используется существующий .env.'
  exit 0
fi
printf 'DOCKERHUB_USER=\nDB_NAME=umelets\nDB_USER=umelets\nDB_PASSWORD=%s\nGRAFANA_PASSWORD=%s\n' \
  "$(openssl rand -hex 24)" "$(openssl rand -hex 24)" > .env
printf '%s\n' 'Создан .env с правами 600.'
