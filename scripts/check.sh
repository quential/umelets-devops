#!/usr/bin/env bash
set -uo pipefail

app="${APP_URL:-http://127.0.0.1:3000}"
prom="${PROMETHEUS_URL:-http://127.0.0.1:9090}"
grafana="${GRAFANA_URL:-http://127.0.0.1:3001}"
ok=0
fail=0

check() {
  local description=$1
  shift
  if "$@"; then
    printf '[OK] %s\n' "$description"
    ((ok+=1))
  else
    printf '[FAIL] %s\n' "$description"
    ((fail+=1))
  fi
}

get() { curl --fail --silent --max-time 5 "$1"; }
responds() { get "$1" >/dev/null; }
has_text() { get "$1" | grep -F "$2" >/dev/null; }
targets_up() {
  get "$prom/api/v1/targets" | jq -e \
    '[.data.activeTargets[] | select(.health == "up") | .labels.job] | sort == ["app","node","prometheus"]' >/dev/null
}

if ! command -v jq >/dev/null; then
  printf '%s\n' 'Для проверки Prometheus установите jq.' >&2
  exit 2
fi
check 'Приложение отвечает' responds "$app/"
check 'База подключена' has_text "$app/health" '"db":"up"'
check 'Метрики HTTP публикуются' has_text "$app/metrics" 'http_requests_total'
check 'API заказов отвечает' responds "$app/api/print-orders"
check 'Prometheus: 3 цели UP' targets_up
check 'Grafana отвечает' responds "$grafana/api/health"
printf 'Итого: OK=%d, FAIL=%d\n' "$ok" "$fail"
((fail == 0))
