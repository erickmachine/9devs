#!/bin/bash
# =======================================================
# 9Devs — Deploy script for VPS (Ubuntu 22.04)
# Run this script as root or a sudo user on your VPS.
# Usage: bash deploy.sh
# =======================================================

set -e

APP_DIR="/var/www/9devs"
REPO_URL="https://github.com/SEU_USUARIO/9devs.git"   # <-- update with your Git repo
BRANCH="main"
NODE_VERSION="20"

echo "==> [1/8] Installing system dependencies..."
apt-get update -qq
apt-get install -y -qq git curl wget unzip nginx postgresql postgresql-contrib

echo "==> [2/8] Installing Node.js $NODE_VERSION (via nvm)..."
if ! command -v node &> /dev/null; then
  curl -fsSL https://fnm.vercel.app/install | bash
  export PATH="$HOME/.local/share/fnm:$PATH"
  eval "$(fnm env)"
  fnm install "$NODE_VERSION"
  fnm use "$NODE_VERSION"
  fnm default "$NODE_VERSION"
fi

echo "==> [3/8] Installing pnpm..."
if ! command -v pnpm &> /dev/null; then
  npm install -g pnpm
fi

echo "==> [4/8] Installing PM2..."
if ! command -v pm2 &> /dev/null; then
  npm install -g pm2
  pm2 startup systemd -u root --hp /root
fi

echo "==> [5/8] Setting up PostgreSQL database..."
# You can change the DB name, user, and password below
DB_NAME="ninedevs"
DB_USER="ninedevs_user"
DB_PASS="$(openssl rand -base64 16)"

sudo -u postgres psql -tc "SELECT 1 FROM pg_user WHERE usename='${DB_USER}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASS}';"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${DB_NAME}'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};"

DATABASE_URL="postgresql://${DB_USER}:${DB_PASS}@localhost:5432/${DB_NAME}"
echo ""
echo "   DATABASE_URL=${DATABASE_URL}"
echo "   Save this! You will need it in your .env.production file."
echo ""

echo "==> [6/8] Cloning / updating repository..."
mkdir -p "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git pull origin "$BRANCH"
else
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

echo "==> [7/8] Installing npm packages and building..."
cd "$APP_DIR"

if [ ! -f ".env.production" ]; then
  echo "   WARNING: .env.production not found!"
  echo "   Copy .env.example to .env.production and fill in the values before continuing."
  echo "   cp .env.example .env.production && nano .env.production"
  exit 1
fi

pnpm install --frozen-lockfile
pnpm build

echo "==> [7b/8] Running database migrations..."
sudo -u postgres psql -d "$DB_NAME" -f "$APP_DIR/scripts/001-create-schema.sql"

echo "==> [7c/8] Setting up cron for automatic fund release (every hour)..."
CRON_JOB="0 * * * * DATABASE_URL=${DATABASE_URL} node ${APP_DIR}/scripts/release-funds.mjs >> /var/log/9devs-release.log 2>&1"
(crontab -l 2>/dev/null | grep -v "release-funds"; echo "$CRON_JOB") | crontab -
echo "   Cron job added: funds released hourly."

echo "==> [8/8] Starting app with PM2..."
mkdir -p /var/log/pm2
pm2 startOrRestart "$APP_DIR/ecosystem.config.js" --env production
pm2 save

echo "==> Configuring Nginx..."
cp "$APP_DIR/nginx.conf" /etc/nginx/sites-available/9devs
ln -sf /etc/nginx/sites-available/9devs /etc/nginx/sites-enabled/9devs
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo ""
echo "======================================================"
echo "  9Devs deployed successfully!"
echo "  Site running at: http://129.121.38.161"
echo ""
echo "  Proximos passos:"
echo "  1. Edite .env.production com suas credenciais InfinitePay:"
echo "       INFINITEPAY_HANDLE=jeisiel-erick"
echo "       INFINITEPAY_API_KEY=sua_api_key"
echo "       INFINITEPAY_WEBHOOK_SECRET=seu_secret"
echo "  2. Atualize 'SEU_DOMINIO.COM.BR' em nginx.conf e execute:"
echo "       certbot --nginx -d SEU_DOMINIO.COM.BR"
echo "  3. Configure o webhook no painel InfinitePay:"
echo "       URL: https://SEU_DOMINIO.COM.BR/api/payments/webhook"
echo "       Eventos: payment.approved, payment.refunded, payment.chargeback"
echo "  4. Para criar o primeiro admin, execute no PostgreSQL:"
echo "       UPDATE users SET role='admin' WHERE email='SEU_EMAIL';"
echo "======================================================"
