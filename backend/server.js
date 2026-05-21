const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Local Database paths
const DB_DIR = path.join(__dirname, 'database');
const HISTORY_FILE = path.join(DB_DIR, 'history.json');
const TOPOLOGIES_FILE = path.join(DB_DIR, 'topologies.json');

// Ensure database files exist
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR);
}
if (!fs.existsSync(HISTORY_FILE)) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify([]));
}
if (!fs.existsSync(TOPOLOGIES_FILE)) {
  fs.writeFileSync(TOPOLOGIES_FILE, JSON.stringify([]));
}

// IP Conversion Helper Functions
function ipToLong(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(isNaN) || parts.some(p => p < 0 || p > 255)) {
    throw new Error('Invalid IP Address format');
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function longToIp(long) {
  return [
    (long >>> 24) & 255,
    (long >>> 16) & 255,
    (long >>> 8) & 255,
    long & 255
  ].join('.');
}

function getMaskFromCidr(cidr) {
  if (cidr === 0) return '0.0.0.0';
  return longToIp((0xFFFFFFFF << (32 - cidr)) >>> 0);
}

function getWildcardFromCidr(cidr) {
  if (cidr === 0) return '255.255.255.255';
  return longToIp(~(0xFFFFFFFF << (32 - cidr)) >>> 0);
}

// VLSM Calculation Engine
function runVLSM(baseIpStr, baseCidr, subnetsInput) {
  try {
    const baseIpLong = ipToLong(baseIpStr);
    const totalBaseIps = Math.pow(2, 32 - baseCidr);
    const maxAllowedIp = baseIpLong + totalBaseIps - 1;

    // Deep copy and validate subnets
    const subnets = subnetsInput.map((s, idx) => ({
      id: s.id || `sub_${idx}`,
      name: s.name || `Subred ${idx + 1}`,
      hostsRequested: parseInt(s.hosts, 10)
    }));

    // Check for negative or invalid hosts
    if (subnets.some(s => isNaN(s.hostsRequested) || s.hostsRequested <= 0)) {
      return { success: false, error: 'La cantidad de hosts solicitados debe ser un número entero mayor a 0.' };
    }

    // Sort by requested hosts descending
    subnets.sort((a, b) => b.hostsRequested - a.hostsRequested);

    let currentIp = baseIpLong;
    const computedSubnets = [];
    const explanations = [];

    explanations.push(`Iniciando cálculo VLSM para la red base ${baseIpStr}/${baseCidr}.`);
    explanations.push(`Total de IPs disponibles en la red base: ${totalBaseIps.toLocaleString()} direcciones.`);
    explanations.push(`Ordenando las subredes de mayor a menor según la cantidad de hosts solicitados para optimizar el espacio.`);

    for (let i = 0; i < subnets.length; i++) {
      const subnet = subnets[i];
      const hostsNeeded = subnet.hostsRequested;
      
      // Calculate subnet block size: hosts + 1 gateway + 1 network + 1 broadcast (hosts + 2, min 4)
      const totalNeeded = hostsNeeded + 2; 
      
      // Find smallest power of 2 >= totalNeeded
      let power = 2;
      let bits = 1;
      while (power < totalNeeded) {
        power *= 2;
        bits++;
      }
      const cidr = 32 - bits;

      // Align current IP to block boundary (multiple of power)
      const remainder = currentIp % power;
      let alignmentOffset = 0;
      if (remainder !== 0) {
        alignmentOffset = power - remainder;
        currentIp += alignmentOffset;
      }

      const netAddress = currentIp;
      const gatewayAddress = netAddress + 1;
      const broadcastAddress = netAddress + power - 1;
      const usableStart = netAddress + 1;
      const usableEnd = netAddress + power - 2;
      const maskStr = getMaskFromCidr(cidr);
      const wildcardStr = getWildcardFromCidr(cidr);
      const hostsAvailable = power - 2;
      const wastage = hostsAvailable - hostsNeeded;
      const wastagePercent = ((wastage / hostsAvailable) * 100).toFixed(1);

      // Check for overflow
      if (broadcastAddress > maxAllowedIp) {
        return {
          success: false,
          error: `Espacio insuficiente en la red base. No se pudo asignar la subred "${subnet.name}" (${hostsNeeded} hosts). Se excede el rango máximo de la red base (${longToIp(maxAllowedIp)}).`
        };
      }

      const resultSubnet = {
        id: subnet.id,
        name: subnet.name,
        hostsRequested: subnet.hostsRequested,
        hostsAvailable,
        cidr,
        networkAddress: longToIp(netAddress),
        netmask: maskStr,
        wildcardMask: wildcardStr,
        usableRange: `${longToIp(usableStart)} - ${longToIp(usableEnd)}`,
        usableStart: longToIp(usableStart),
        usableEnd: longToIp(usableEnd),
        broadcastAddress: longToIp(broadcastAddress),
        suggestedGateway: longToIp(gatewayAddress),
        wastage,
        wastagePercent
      };

      computedSubnets.push(resultSubnet);

      explanations.push(`Subred "${subnet.name}": Solicita ${hostsNeeded} hosts. Se añade 2 (Red/Broadcast) = ${totalNeeded} direcciones. Bloque de potencia de 2 más cercano: ${power} (máscara /${cidr}). Dirección de Red alineada a: ${longToIp(netAddress)}.`);

      // Advance pointer for next subnet
      currentIp += power;
    }

    const totalUsedIps = currentIp - baseIpLong;
    const totalWastage = computedSubnets.reduce((acc, curr) => acc + curr.wastage, 0);
    const overallWastagePercent = ((totalUsedIps - subnets.reduce((acc, curr) => acc + curr.hostsRequested, 0)) / totalUsedIps * 100).toFixed(1);

    return {
      success: true,
      baseNetwork: `${baseIpStr}/${baseCidr}`,
      totalBaseIps,
      totalUsedIps,
      overallWastagePercent,
      subnets: computedSubnets,
      explanations
    };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// ----------------- API ENDPOINTS -----------------

// Calculate VLSM Subnetting
app.post('/api/calculate', (req, res) => {
  const { baseIp, baseCidr, subnets } = req.body;
  if (!baseIp || !baseCidr || !subnets || !Array.isArray(subnets)) {
    return res.status(400).json({ success: false, error: 'Parámetros inválidos.' });
  }

  const result = runVLSM(baseIp, parseInt(baseCidr, 10), subnets);
  
  if (result.success) {
    // Save to local history
    try {
      const history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
      const newRecord = {
        id: 'hist_' + Date.now(),
        timestamp: new Date().toISOString(),
        request: { baseIp, baseCidr, subnets },
        result
      };
      history.unshift(newRecord);
      // Keep only last 20 records
      if (history.length > 20) {
        history.pop();
      }
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
    } catch (dbErr) {
      console.error('Error saving history:', dbErr);
    }
  }

  res.json(result);
});

// Retrieve History
app.get('/api/history', (req, res) => {
  try {
    const history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    res.json({ success: true, history });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Clear History
app.delete('/api/history', (req, res) => {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify([]));
    res.json({ success: true, message: 'Historial eliminado con éxito.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Topologies endpoints (visual drag and drop saves)
app.get('/api/topologies', (req, res) => {
  try {
    const topologies = JSON.parse(fs.readFileSync(TOPOLOGIES_FILE, 'utf8'));
    res.json({ success: true, topologies });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/topologies', (req, res) => {
  try {
    const { name, nodes, links, subnets } = req.body;
    if (!name || !nodes || !links) {
      return res.status(400).json({ success: false, error: 'Datos de topología incompletos.' });
    }

    const topologies = JSON.parse(fs.readFileSync(TOPOLOGIES_FILE, 'utf8'));
    const newTopology = {
      id: 'topo_' + Date.now(),
      name,
      timestamp: new Date().toISOString(),
      nodes,
      links,
      subnets
    };
    topologies.unshift(newTopology);
    fs.writeFileSync(TOPOLOGIES_FILE, JSON.stringify(topologies, null, 2));
    res.json({ success: true, topology: newTopology });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------- STATIC FRONTEND SERVING -----------------

// Serve React Frontend static files from the build directory
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

// Fallback to SPA router
app.get('*', (req, res) => {
  const indexHtml = path.join(frontendDistPath, 'index.html');
  if (fs.existsSync(indexHtml)) {
    res.sendFile(indexHtml);
  } else {
    res.status(404).send('Servidor ejecutándose. Frontend no ha sido compilado aún.');
  }
});

app.listen(PORT, () => {
  console.log(`[NetSim VLSM Server] Escuchando en el puerto ${PORT}`);
});
