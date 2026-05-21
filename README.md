# NetSim VLSM — Subnetting Suite & Cisco Dashboard

NetSim VLSM es una suite profesional de direccionamiento IP y simulación de redes de capa 3 diseñada para administradores de TI, ingenieros de red y estudiantes. Permite realizar cálculos matemáticos complejos de división de subredes utilizando **Máscaras de Subred de Longitud Variable (VLSM)**, construir diagramas de topología física interactivos, configurar direcciones IP y ejecutar simulaciones de conectividad (Ping ICMP) a través de interfaces visuales o una terminal Cisco IOS emulada.

---

## 🚀 Arquitectura y Tecnologías
*   **Frontend**: React (Vite) + Tailwind CSS + Lucide Icons + Canvas Confetti. SPA de alto rendimiento con transiciones fluidas, diseño glassmorphism y adaptabilidad responsive para móviles, tablets y monitores ultraanchos.
*   **Backend**: Node.js + Express.js API. Proporciona los algoritmos de enrutamiento y VLSM, y gestiona la persistencia de datos históricos de red y topologías guardadas en archivos JSON.
*   **Servicio Unificado**: En producción, Express.js sirve el empaquetado optimizado del frontend (`frontend/dist`), lo que permite correr todo el sistema en una sola instancia con un único proceso Node.

---

## 📂 Estructura del Proyecto
```
vlsm-calculator/
├── backend/
│   ├── database/          # Persistencia en archivos JSON
│   │   ├── history.json
│   │   └── topologies.json
│   ├── server.js          # API REST & Servidor de Estáticos
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # Módulos: Dashboard, VLSMCalculator, CiscoCLI, etc.
│   │   ├── App.jsx        # Dashboard Layout & Router
│   │   ├── index.css      # Estilos globales y efectos neon
│   │   └── main.jsx       # Punto de entrada de React
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
├── install-linux.sh       # Instalador automatizado para AWS EC2 Linux
└── run-linux.sh           # Iniciador del servidor
```

---

## 🛠️ Instalación y Ejecución Local

Para probarlo localmente (requiere tener Node.js instalado):

1.  **Instalar dependencias del Servidor**:
    ```bash
    cd backend
    npm install
    ```
2.  **Instalar dependencias y compilar el Frontend**:
    ```bash
    cd ../frontend
    npm install
    npm run build
    ```
3.  **Iniciar el Servidor Express**:
    ```bash
    cd ../backend
    npm start
    ```
4.  Abre tu navegador en `http://localhost:5000`.

---

## ☁️ Despliegue en AWS EC2 (Linux Ubuntu/Amazon Linux)

Sigue estos pasos detallados para desplegar la suite en una instancia **AWS EC2 Free Tier**:

### Paso 1: Conectarte a tu Instancia EC2 por SSH
```bash
ssh -i "tu-llave.pem" ubuntu@tu-ip-publica-ec2
```

### Paso 2: Clonar o Subir los archivos del Proyecto
Sube la carpeta `vlsm-calculator` usando `scp`, Git o SFTP a tu instancia de AWS.

### Paso 3: Ejecutar el Instalador Automatizado
Asigna permisos de ejecución al script instalador y córrelo. Éste instalará Node.js, compilará el frontend y dejará listo el ambiente:
```bash
chmod +x install-linux.sh
./install-linux.sh
```

### Paso 4: Mantener la Aplicación Corriendo 24/7 (PM2)
Usamos **PM2** (instalado por el script anterior) para correr el proceso de Node en segundo plano de manera continua:
```bash
# Iniciar el proceso del servidor
pm2 start backend/server.js --name netsim-vlsm

# Habilitar PM2 para que inicie automáticamente si la máquina se reinicia
pm2 startup
pm2 save
```

Para verificar que el proceso esté corriendo correctamente, puedes usar:
```bash
pm2 status
pm2 logs netsim-vlsm
```

### Paso 5: Abrir Puertos en AWS EC2 (Security Groups)
Por defecto, la aplicación escucha en el puerto `5000`. Para acceder desde el exterior:
1.  Ve a tu consola web de **AWS EC2 Console**.
2.  Selecciona tu instancia y haz clic en la pestaña **Security** (Seguridad).
3.  Haz clic en tu **Security Group** activo.
4.  Haz clic en **Edit inbound rules** (Editar reglas de entrada).
5.  Añade una regla:
    *   **Type**: Custom TCP (TCP personalizado)
    *   **Port Range**: `5000`
    *   **Source**: `Anywhere-IPv4` (`0.0.0.0/0`)
6.  Guarda las reglas.
7.  Accede a la app escribiendo en el navegador: `http://<IP_PUBLICA_DE_TU_EC2>:5000`.

*Nota: Si prefieres correr la aplicación en el puerto estándar `80` (HTTP), puedes cambiar el puerto en `backend/server.js` a `80` y ejecutar la aplicación usando privilegios sudo: `sudo PORT=80 pm2 start backend/server.js --name netsim-vlsm` (abriendo previamente el puerto 80 en las reglas de AWS).*
