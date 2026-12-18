# УМЕЛЕЦ.Принт

Сервис заказов типографии «Умелец». После приёма заказа API записывает его в PostgreSQL и возвращает срок готовности тиража. Для `standard` срок составляет 72 часа, для `urgent` — 24 часа, для `express` — 4 часа.

Учебный проект по дисциплине «DevOps». Овчинников Эмиль Михайлович, 3Р2.24, 3 курс.

## Локальный запуск

Нужны Docker с Compose v2, OpenSSL, curl и jq. Скрипт создаёт локальный `.env` со случайными паролями и правами 600.

```bash
./scripts/init-env.sh
docker compose up -d --build --wait
docker compose ps
./scripts/check.sh
```

После первого запуска Prometheus может ждать ближайшего опроса до 15 секунд. Если исходные порты заняты, задайте `APP_PORT`, `PROMETHEUS_PORT` и `GRAFANA_PORT` в `.env` и передайте соответствующие `APP_URL`, `PROMETHEUS_URL` и `GRAFANA_URL` скрипту проверки. Порты опубликованы только на loopback.

| Адрес | Назначение |
|---|---|
| <http://127.0.0.1:3000/> | Название сервиса |
| <http://127.0.0.1:3000/health> | Готовность API и PostgreSQL |
| <http://127.0.0.1:3000/api/print-orders> | Список заказов |
| <http://127.0.0.1:3000/metrics> | Метрики приложения |
| <http://127.0.0.1:9090/targets> | Цели Prometheus |
| <http://127.0.0.1:3001/d/umelets/umelets> | Дашборд Grafana, просмотр доступен на локальной машине |

```bash
curl -fsS -H 'Content-Type: application/json' --data \
  '{"client":"Демо-клиент","item":"Буклеты","copies":50,"urgency":"express"}' \
  http://127.0.0.1:3000/api/print-orders
```

`POST /api/print-orders` возвращает 201 и `ready_hours`. `GET /api/print-orders/:id` читает заказ, `DELETE` на том же маршруте возвращает 204. Ошибочные данные дают 400, а неизвестный номер — 404. При остановке `db` маршрут `/health` отвечает 503 и самопроверка завершается с кодом 1.

`docker compose down` останавливает стенд. Именованные тома сохраняются.

## Тесты

```bash
npm ci
npm run lint
npm test
```

Для `npm run test:integration` требуется отдельная база PostgreSQL. Задайте `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` и `DB_NAME` с суффиксом `_test`. Тесты очищают таблицу заказов в этой базе между сценариями. В CI отдельный контейнер PostgreSQL создаётся на время job test.

## Docker Hub

```bash
APP_IMAGE=quential/umelets-api:1.0 docker compose pull app
APP_IMAGE=quential/umelets-api:1.0 docker compose up -d --no-build --wait
```

## Развёртывание через Ansible

1. Установите Ansible и коллекцию из `ansible/requirements.yml`.
2. В каталоге `ansible` выполните `ansible-vault create secrets.yml`. Введите поля из `secrets.example.yml`, задав случайные пароли для PostgreSQL и Grafana. Сохраните пароль Vault отдельно.
3. Освободите порты стенда, например командой `docker compose down` из корня проекта. При необходимости добавьте `/opt` в доступные Docker Desktop каталоги.
4. Запустите плейбук. Повторный запуск с теми же параметрами должен показать `changed=0`.

```bash
ansible-galaxy collection install -r ansible/requirements.yml
ansible-playbook -i ansible/inventory.ini ansible/deploy.yml --check -K --ask-vault-pass
ansible-playbook -i ansible/inventory.ini ansible/deploy.yml -K --ask-vault-pass
```

Плейбук грузит `ghcr.io/quential/umelets-devops:latest` и применяет Compose в `/opt/umelets`. Для воспроизводимого выпуска можно передать `-e app_tag=sha-<полный-хеш>`. Для каталога пользователя доступны `-e app_dir=/путь` и `-e '{"use_become":false}'`.

## Доказательства

- [Схемы стенда и конвейера](docs/architecture.md)
- [Pull Request и Git-flow](https://github.com/quential/umelets-devops/pulls?q=is%3Apr)
- [Конвейер CI/CD](https://github.com/quential/umelets-devops/actions/workflows/ci-cd.yml)
- Экспресс-заказ: [красный запуск](https://github.com/quential/umelets-devops/actions/runs/50278254782) и [зелёный запуск](https://github.com/quential/umelets-devops/actions/runs/50278440261)
- Экспресс-заказ: [красный запуск](https://github.com/quential/umelets-devops/actions/runs/50278254782) и [зелёный запуск](https://github.com/quential/umelets-devops/actions/runs/50278440261)
- [Тег v1.0.0](https://github.com/quential/umelets-devops/tree/v1.0.0)
- [Пакет GHCR](https://github.com/quential/umelets-devops/pkgs/container/umelets-devops)
- [Теги Docker Hub](https://hub.docker.com/r/quential/umelets-api/tags)

## Портфолио

- Паспорт проекта [PDF](portfolio/Pasport_proekta_Ovchinnikov.pdf) · [DOCX](portfolio/Pasport_proekta_Ovchinnikov.docx)
- Презентация [PDF](portfolio/Prezentatsiya_Ovchinnikov.pdf) · [PPTX](portfolio/Prezentatsiya_Ovchinnikov.pptx)
- [Отчёт со скриншотами этапов 0–13](portfolio/Otchet_Ovchinnikov.pdf)
