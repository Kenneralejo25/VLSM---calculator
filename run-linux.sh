#!/bin/bash

# Simple runner script
echo "Iniciando NetSim VLSM Server..."

# Check if PM2 is installed
if command -v pm2 &> /dev/null; then
    echo "PM2 detectado. Iniciando en segundo plano..."
    pm2 start backend/server.js --name netsim-vlsm
    echo "Servidor ejecutándose de fondo en el puerto 5000."
    echo "Usa 'pm2 status' para monitorearlo."
else
    echo "PM2 no detectado. Iniciando en primer plano (bloqueante)..."
    cd backend
    npm start
fi
