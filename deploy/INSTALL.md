# Server installation

Written so that a person or a CLI coding agent can follow it from top to bottom.

**Result:** the site at `https://SITE_DOMAIN`, the API at `https://API_DOMAIN`, both behind nginx and managed by systemd.

## Rules for an agent

- Ask the owner for the values below before starting. Do not guess them.
- The server may host other things. Do not change, stop or overwrite existing sites, services or firewall rules. If a port or path is taken, stop and ask.
- Stop at the first failed check and report it.
- Never print private keys or commit them to the repository.

## Values needed

| Name | Example |
| --- | --- |
| `SITE_DOMAIN` | `izoblichi.me` |
| `API_DOMAIN` | `api.izoblichi.me` |
| `EMAIL` | address for certificate expiry notices |

The database, `procurement.duckdb` (about 71 MB), is not in the repository. The owner copies it from their own computer:

```sh
scp procurement.duckdb root@SERVER_IP:/root/procurement.duckdb
```

## 1. Check the server

Requires x86-64 Linux with systemd and root access. The commands assume Ubuntu 22.04+ or Debian 12+.

```sh
uname -m                             # must print x86_64
ss -ltnp | grep -E ':(80|443|3001|8080)\b'   # 3001 and 8080 must be free; nginx may already hold 80/443
free -h && df -h /                   # about 2 GB RAM (or swap) for the build, 5 GB free disk
ls -lh /root/procurement.duckdb
getent hosts SITE_DOMAIN API_DOMAIN  # both must resolve to this server
```

If DNS is not set up, the owner must add A records for `SITE_DOMAIN`, `www.SITE_DOMAIN` and `API_DOMAIN`.

## 2. Install packages

```sh
apt-get update
apt-get install -y git curl unzip build-essential nginx certbot python3-certbot-nginx
```

Install Go 1.26.3 or newer from <https://go.dev/dl/> (distribution packages are usually too old), following the instructions there. Check with `go version`.

## 3. Get the code and prepare the server

```sh
git clone https://github.com/themihov/izoblichime.git /opt/izoblichi-src
cd /opt/izoblichi-src
bash deploy/setup.sh
test -x /root/.bun/bin/bun || { mkdir -p /root/.bun/bin; ln -s "$(command -v bun)" /root/.bun/bin/bun; }
/root/.bun/bin/bun --version
install -m 644 /root/procurement.duckdb /opt/izoblichi/data/procurement.duckdb
```

`setup.sh` creates `/opt/izoblichi`, installs Bun if needed, and registers the `izoblichi-backend` and `izoblichi-frontend` services.

## 4. Build and start the API

```sh
cd /opt/izoblichi-src/src/bin/backend
go build -o /opt/izoblichi/backend/backend ./src
systemctl restart izoblichi-backend
sleep 3
curl -fsS http://127.0.0.1:8080/health          # "status":"ok"
curl -fsS http://127.0.0.1:8080/api/v1/stats    # total_contracts 116147, total_value_bgn about 70995236089
```

If `total_value_bgn` is about 46552672294, an old backend is running.

## 5. Configure nginx and HTTPS

The API must be reachable at its public address before the site can work, so do this before step 6.

```sh
cp /opt/izoblichi-src/deploy/nginx.conf /etc/nginx/sites-available/izoblichi
# Only if the domains differ from izoblichi.me / api.izoblichi.me:
sed -i 's/api\.izoblichi\.me/@@API@@/g; s/izoblichi\.me/SITE_DOMAIN/g; s/@@API@@/API_DOMAIN/g' /etc/nginx/sites-available/izoblichi
ln -s /etc/nginx/sites-available/izoblichi /etc/nginx/sites-enabled/izoblichi
nginx -t && systemctl reload nginx
certbot --nginx --redirect --agree-tos -m EMAIL -d SITE_DOMAIN -d www.SITE_DOMAIN -d API_DOMAIN
curl -fsS https://API_DOMAIN/health
```

`--agree-tos` accepts the Let's Encrypt terms, so confirm with the owner first.

## 6. Build and start the site

The API address is fixed at build time.

```sh
cd /opt/izoblichi-src/src/frontend
bun install --frozen-lockfile
VITE_API_BASE=https://API_DOMAIN/api/v1 bun run build
rm -rf /opt/izoblichi/frontend/build
cp -r build /opt/izoblichi/frontend/build
systemctl restart izoblichi-frontend
```

## 7. Final checks

```sh
systemctl is-active izoblichi-backend izoblichi-frontend
systemctl is-enabled izoblichi-backend izoblichi-frontend
for p in / /contracts /anomalies /map /suppliers/831646048 /contracts/ocds/21496; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "https://SITE_DOMAIN$p"     # all 200
done
certbot renew --dry-run
```

From another computer, `http://SERVER_IP:8080/health` should not answer. The API listens on every interface, so block ports 8080 and 3001 from outside with the firewall already in use on the server or at the hosting provider. Keep SSH, 80 and 443 open.

Then open the site in a browser, search for a company and click a city on the map.

## Updating

```sh
cd /opt/izoblichi-src && git pull
```

Then repeat steps 4 and 6. To replace the data, copy the new database over the old one and run `systemctl restart izoblichi-backend`.

## Troubleshooting

| Symptom | Look at |
| --- | --- |
| Service will not start | `journalctl -u izoblichi-backend -n 50` or `-u izoblichi-frontend` |
| Every page shows error 500 | The site cannot reach the API. Test `https://API_DOMAIN/api/v1/stats` from the server, then check the `VITE_API_BASE` used in step 6 |
| 502 from nginx | The matching service is down |
| Build is killed | Not enough memory. Add swap and retry |
