#!/bin/bash
set -e

# ─── CONFIGURATION (edit these once) ─────────────────────────────────────────
EC2_IP="3.105.82.113"
KEY_PATH="$(cd "$(dirname "$0")" && pwd)/ltd-plm-server.pem"
EC2_USER="ubuntu"
# ─────────────────────────────────────────────────────────────────────────────

SSH_CMD="ssh -i $KEY_PATH -o StrictHostKeyChecking=no $EC2_USER@$EC2_IP"
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ "$EC2_IP" = "YOUR_EC2_IP_HERE" ]; then
  echo "ERROR: Edit deploy.sh and set your EC2_IP and KEY_PATH first."
  exit 1
fi

echo "==> [1/5] Building React frontend..."
cd "$PROJECT_DIR/client"
npm install --silent
npm run build
echo "    Build complete."

echo "==> [2/5] Uploading .env..."
scp -i "$KEY_PATH" -o StrictHostKeyChecking=no "$PROJECT_DIR/.env" "$EC2_USER@$EC2_IP:~/.env"

echo "==> [3/5] Uploading server code (preserving uploads/)..."
rsync -avz --delete \
  --exclude 'node_modules' \
  --exclude 'uploads' \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/server/" "$EC2_USER@$EC2_IP:~/server/"

echo "==> [4/5] Uploading frontend build..."
rsync -avz --delete \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/client/dist/" "$EC2_USER@$EC2_IP:~/dist/"

echo "==> [5/5] Installing deps, updating frontend, restarting server..."
$SSH_CMD << 'REMOTE'
set -e

# Load nvm so node/npm are available in non-interactive SSH
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

# Ensure uploads directory exists
mkdir -p ~/server/uploads

# Install server dependencies
cd ~/server
npm install --production

# Copy frontend to Nginx root
sudo cp -r ~/dist/* /var/www/ltd-plm/
sudo chown -R www-data:www-data /var/www/ltd-plm

# Restart Node server
pm2 restart ltd-plm

echo "--- Deploy complete! ---"
pm2 status
REMOTE

echo ""
echo "Deployment finished successfully!"
