#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "Pulling latest code..."
git pull --ff-only

echo "Installing backend dependencies..."
cd backend && npm ci --omit=dev && cd ..

echo "Building frontend..."
cd frontend-studants && npm ci && npm run build && cd ..

echo "Restarting backend..."
cd backend && pm2 reload ecosystem.config.cjs --env production && cd ..

echo "Deployed at $(date)"
