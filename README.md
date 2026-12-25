# Изобличи.ме

**Правим невидимото в обществените поръчки видимо.** Търсене, профили, карта и автоматично открити аномалии в над 116 000 договора.

Izoblichi.me turns Bulgaria's public procurement data into something anyone can search and question. It loads official contract records into an analytical database, flags patterns worth a closer look, and presents them in a fast web interface. Built by a team during a hackathon, which it won.

![Anomaly explorer](docs/anomalies.png)

## Features

- **Search** contracts, buyers and suppliers, with autocomplete and CSV export through the API
- **Profiles** for every buyer and supplier: yearly activity, top counterparties and a relationship graph
- **Map** of buyers by city, sized by spending and coloured by risk score
- **Four anomaly detectors**

| Detector | What it flags |
| --- | --- |
| Near threshold | Value within 5% below the threshold used by the project (70,000 BGN; 264,033 BGN for works) |
| No competition | At most one bid received |
| Dominance | One supplier holding at least 80% of a buyer's contracts, with at least 5 wins |
| Repeated award | The same pair in 2 or more years and 3 or more contracts, at least half with one bid or none |

An anomaly is a reason to ask a question, not evidence of wrongdoing.

## Stack

| Layer | Technology |
| --- | --- |
| Data loading | Python, DuckDB |
| API | Go, Gin, DuckDB (read-only) |
| Frontend | SvelteKit (Svelte 5), TypeScript, Tailwind CSS, daisyUI, Leaflet |
| Delivery | GitHub Actions, systemd, nginx |

The two source formats (ЦАИС ЕОП exports for 2020–2023, OCDS 1.1 releases for 2026) are unified in one `contracts_unified` view, so every query and detector works across both.

## Run it locally

You need Go, Bun and Python 3.10+. The data files are not in this repository. Put the ЦАИС ЕОП exports in `raw_data/<year>/` and `raw_data/<YYYY-MM-DD>/`, then:

```sh
# 1. Build the database
pip install -r requirements.txt
mkdir -p data && python3 scripts/load_data.py

# 2. API on :8080 (run from the backend folder)
cd src/bin/backend && go run ./src

# 3. Frontend, in a second terminal
cd src/frontend && bun install
VITE_API_BASE=http://localhost:8080/api/v1 bun run dev
```

`GET /api/v1/` lists every API endpoint and its parameters.

## Deployment

1. On an x86-64 Linux server, install nginx and run `deploy/setup.sh` as root.
2. Copy the database to `/opt/izoblichi/data/procurement.duckdb`.
3. Install `deploy/nginx.conf`, point the DNS records at the server, then add HTTPS with certbot (command in the file).
4. In the GitHub repository settings, add the secrets `DEPLOY_HOST` and `DEPLOY_SSH_KEY`, and the variable `DEPLOY_ENABLED` = `true`. Set the variable `VITE_API_BASE` if the API is not at `https://api.izoblichi.me/api/v1`.

Every push to `main` is then checked, built and deployed.

## Data notes

- Coverage is 2020–2023 and January to early June 2026. 2024 and 2025 are not included.
- Totals convert EUR to BGN at 1.95583. The few contracts in other currencies are left out of totals.
- Where a 2026 award has no contract value of its own, the tender's estimated value is used, which can overstate totals for tenders with several lots.
- The near-threshold detector covers contracts in BGN only, so most of 2026 is outside it.

## License

[GPL-2.0](LICENSE)
