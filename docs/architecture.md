# Архитектура «УМЕЛЕЦ.Принт»

## Стенд

```mermaid
flowchart LR
    Client["Оператор / curl"] -->|"HTTP :3000"| App["Express / Node.js 20"]
    App -->|"SQL :5432"| DB[("PostgreSQL 16")]
    DB --- Volume[("Том postgres_data")]
    Prom["Prometheus :9090"] -->|"GET /metrics, 15 с"| App
    Prom -->|"scrape :9100"| Node["node-exporter"]
    Prom -->|"самосбор"| Prom
    Engineer["Инженер"] -->|"дашборд :3001"| Grafana["Grafana"]
    Grafana -->|"PromQL"| Prom
```

- **app** проверяет поля, вычисляет срок и обслуживает API и метрики.
- **db** хранит заказы между пересозданиями контейнеров.
- **Prometheus** опрашивает три цели и вычисляет правила оповещений.
- **node-exporter** отдаёт системные метрики. На Docker Desktop они относятся к Linux-окружению Docker.
- **Grafana** получает данные из Prometheus. Дашборд и источник данных подключаются из файлов.

## Путь изменения

```mermaid
flowchart LR
    Feature["feature/*"] -->|"Pull Request"| Develop["develop"]
    Develop -->|"release/1.0.0 + Pull Request"| Main["main"]
    Main -->|"push после слияния"| Lint["lint"]
    Lint --> Test["test + PostgreSQL"]
    Test --> Build["build-and-push"]
    Build --> GHCR["GHCR: sha-… и latest"]
    GHCR -->|"pull"| Ansible["Ansible + Compose: /opt/umelets"]
```

В Pull Request выполняются lint и test. Задача build-and-push получает право `packages: write` только для публикации после push в main. Ansible записывает конфигурацию и запускает Compose из готового образа. Тег SHA подходит для повторяемого развёртывания конкретной версии.

Срок рассчитывается в `src/rules.js`, а обработчик записывает в PostgreSQL готовое значение `ready_hours`. При изменении правила уже принятый заказ сохраняет срок, обещанный при его создании.
