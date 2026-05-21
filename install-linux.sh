#!/bin/bash

# exit immediately if a command exits with a non-zero status
set -e

echo "=========================================================================="
echo "          Instalador NetSim VLSM - Linux AWS EC2 Instance Setup           "
echo "=========================================================================="

# 1. Update system packages
echo "[1/5] Actualizando paquetes del sistema..."
sudo apt-get update -y || sudo yum update -y

# 2. Check and Install Node.js & NPM if not available
if ! command -v node &> /dev/null; then
    echo "[2/5] Node.js no detectado. Instalando Node.js LTS..."
    # Using NodeSource for Ubuntu/Debian
    if [ -f /etc/debian_version ]; then
        curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
        sudo apt-get install -y nodejs
    else
        # Amazon Linux / RedHat fallback
        curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
        sudo yum install -y nodejs
    fi
else
    echo "[2/5] Node.js ya está instalado: $(node -v)"
fi

# 3. Setup Backend dependencies
echo "[3/5] Instalando dependencias del Backend..."
cd backend
npm install
cd ..

# 4. Setup Frontend & Build
echo "[4/5] Instalando dependencias y compilando Frontend React..."
cd frontend
npm install
npm run build
cd ..

# 5. Process Manager 2 (PM2) Setup for background tasks
echo "[5/5] Instalando PM2 de manera global para persistir procesos..."
sudo npm install -g pm2 || echo "Advertencia: No se pudo instalar PM2 globalmente. Se requiere privilegios sudo."

echo "=========================================================================="
echo "          Instalación completada con éxito en tu servidor Linux!           "
echo "=========================================================================="
echo "Para arrancar el servidor en segundo plano usando PM2 ejecuta:"
echo "  pm2 start backend/server.js --name netsim-vlsm"
echo "Para arrancar en modo desarrollo directamente:"
echo "  cd backend && npm start"
echo "=========================================================================="
