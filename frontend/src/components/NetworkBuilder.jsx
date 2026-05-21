import React, { useState, useRef, useEffect } from 'react';
import { Plus, Link, Play, RefreshCw, X, Radio, ArrowRight, Settings, Server, HelpCircle } from 'lucide-react';

export default function NetworkBuilder({ calculatorData }) {
  const [nodes, setNodes] = useState([
    { id: 'n1', name: 'Router-Core', type: 'router', x: 200, y: 100, ip: '192.168.1.1', mask: '255.255.255.192', gateway: '' },
    { id: 'n2', name: 'Switch-A', type: 'switch', x: 200, y: 220, ip: '', mask: '', gateway: '' },
    { id: 'n3', name: 'PC-Ventas', type: 'pc', x: 100, y: 320, ip: '192.168.1.10', mask: '255.255.255.192', gateway: '192.168.1.1' },
    { id: 'n4', name: 'Server-DB', type: 'server', x: 300, y: 320, ip: '192.168.1.62', mask: '255.255.255.192', gateway: '192.168.1.1' }
  ]);
  const [links, setLinks] = useState([
    { id: 'l1', source: 'n1', target: 'n2' },
    { id: 'l2', source: 'n2', target: 'n3' },
    { id: 'l3', source: 'n2', target: 'n4' }
  ]);

  const [draggingNode, setDraggingNode] = useState(null);
  const [linkSource, setLinkSource] = useState(null);
  const [isCableMode, setIsCableMode] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  
  // Ping Simulator States
  const [pingSrc, setPingSrc] = useState('');
  const [pingDst, setPingDst] = useState('');
  const [pinging, setPinging] = useState(false);
  const [pingLogs, setPingLogs] = useState([]);
  const [packetPos, setPacketPos] = useState(null); // { x, y } for packet animation

  const svgRef = useRef(null);

  // Add Device
  const addDevice = (type) => {
    const id = 'n_' + Date.now();
    const names = { router: 'Router', switch: 'Switch', pc: 'PC', server: 'Server' };
    const count = nodes.filter(n => n.type === type).length + 1;
    const newNode = {
      id,
      name: `${names[type]}-${count}`,
      type,
      x: 100 + Math.random() * 100,
      y: 100 + Math.random() * 100,
      ip: '',
      mask: '',
      gateway: ''
    };
    setNodes([...nodes, newNode]);
    addLog(`Dispositivo agregado: ${newNode.name}`);
  };

  // Node Drag Handlers
  const handleMouseDown = (nodeId, e) => {
    e.preventDefault();
    if (isCableMode) {
      if (!linkSource) {
        setLinkSource(nodeId);
        addLog(`Cable: Origen seleccionado en ${nodes.find(n => n.id === nodeId).name}. Selecciona el destino.`);
      } else {
        if (linkSource === nodeId) {
          setLinkSource(null);
          setIsCableMode(false);
          addLog('Cable cancelado: no se puede conectar un dispositivo consigo mismo.');
          return;
        }
        // Create link
        const exists = links.some(l => 
          (l.source === linkSource && l.target === nodeId) ||
          (l.source === nodeId && l.target === linkSource)
        );
        if (exists) {
          addLog('Los dispositivos ya están conectados.');
        } else {
          setLinks([...links, { id: 'l_' + Date.now(), source: linkSource, target: nodeId }]);
          addLog(`Cable conectado: ${nodes.find(n => n.id === linkSource).name} <--> ${nodes.find(n => n.id === nodeId).name}`);
        }
        setLinkSource(null);
        setIsCableMode(false);
      }
    } else {
      setDraggingNode(nodeId);
    }
  };

  const handleMouseMove = (e) => {
    if (!draggingNode) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(20, Math.min(rect.width - 20, e.clientX - rect.left));
    const y = Math.max(20, Math.min(rect.height - 20, e.clientY - rect.top));

    setNodes(nodes.map(n => n.id === draggingNode ? { ...n, x, y } : n));
  };

  const handleMouseUp = () => {
    setDraggingNode(null);
  };

  // Reset Canvas
  const handleReset = () => {
    setNodes([]);
    setLinks([]);
    setPingLogs([]);
    setSelectedNode(null);
    setPacketPos(null);
    addLog('Espacio de trabajo reiniciado.');
  };

  const addLog = (msg) => {
    setPingLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 15)]);
  };

  // Run simulated Ping tests
  const runPingTest = () => {
    if (!pingSrc || !pingDst) {
      addLog('Error: Selecciona origen y destino para el Ping.');
      return;
    }
    if (pingSrc === pingDst) {
      addLog('Error: Origen y destino no pueden ser el mismo.');
      return;
    }

    const srcNode = nodes.find(n => n.id === pingSrc);
    const dstNode = nodes.find(n => n.id === pingDst);

    if (!srcNode.ip || !dstNode.ip) {
      addLog('Error: Ambos dispositivos deben tener direcciones IP asignadas.');
      return;
    }

    setPinging(true);
    setPingLogs([]);
    addLog(`Iniciando Ping desde ${srcNode.name} (${srcNode.ip}) hasta ${dstNode.name} (${dstNode.ip})...`);

    // Basic VLSM Subnetting logic check: do they share the same subnet?
    const ipToLong = (ip) => ip.split('.').reduce((acc, o) => (acc << 8) + parseInt(o, 10), 0) >>> 0;
    
    setTimeout(() => {
      try {
        const srcIpLong = ipToLong(srcNode.ip);
        const dstIpLong = ipToLong(dstNode.ip);
        
        // Simple subnet verification
        const srcMaskLong = ipToLong(srcNode.mask || '255.255.255.0');
        const dstMaskLong = ipToLong(dstNode.mask || '255.255.255.0');

        const srcNetwork = srcIpLong & srcMaskLong;
        const dstNetwork = dstIpLong & dstMaskLong;

        const sameSubnet = srcNetwork === dstNetwork;

        // Path finding (DFS) in topology links
        const adj = {};
        nodes.forEach(n => adj[n.id] = []);
        links.forEach(l => {
          adj[l.source].push(l.target);
          adj[l.target].push(l.source);
        });

        // BFS/DFS to find path
        const queue = [[pingSrc]];
        const visited = new Set([pingSrc]);
        let path = null;

        while (queue.length > 0) {
          const currPath = queue.shift();
          const node = currPath[currPath.length - 1];
          if (node === pingDst) {
            path = currPath;
            break;
          }
          for (let neighbor of adj[node] || []) {
            if (!visited.has(neighbor)) {
              visited.add(neighbor);
              queue.push([...currPath, neighbor]);
            }
          }
        }

        if (!path) {
          addLog(`Destino inalcanzable: No hay conexión física (cables) entre ${srcNode.name} y ${dstNode.name}.`);
          setPinging(false);
          return;
        }

        // Animate packet along path
        animatePacket(path, 0, () => {
          if (sameSubnet) {
            addLog(`Paquete ICMP recibido por ${dstNode.name}. Enviando respuesta echo...`);
            addLog(`Ping EXITOSO! Latencia = 1ms. 0% pérdida de paquetes.`);
          } else {
            // Inter-subnet ping requires gateways
            const gatewayNode = nodes.find(n => n.type === 'router' && n.ip === srcNode.gateway);
            if (gatewayNode) {
              addLog(`Tráfico enviado a Gateway local: Router ${gatewayNode.name} (${gatewayNode.ip}).`);
              addLog(`Router enrutando hacia la subred destino.`);
              addLog(`Ping EXITOSO! Latencia = 4ms. (Ruteado).`);
            } else {
              addLog(`FALLO: Dispositivos en subredes distintas y Gateway no configurado o inalcanzable.`);
            }
          }
          setPinging(false);
        });
      } catch (err) {
        addLog(`Error en simulación: ${err.message}`);
        setPinging(false);
      }
    }, 1000);
  };

  const animatePacket = (path, index, callback) => {
    if (index >= path.length - 1) {
      setPacketPos(null);
      callback();
      return;
    }

    const startNode = nodes.find(n => n.id === path[index]);
    const endNode = nodes.find(n => n.id === path[index + 1]);

    addLog(`Transmitiendo paquete desde ${startNode.name} hasta ${endNode.name}...`);

    let startTime = null;
    const duration = 600; // ms per link

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min(1, (timestamp - startTime) / duration);
      
      const currX = startNode.x + (endNode.x - startNode.x) * progress;
      const currY = startNode.y + (endNode.y - startNode.y) * progress;
      
      setPacketPos({ x: currX, y: currY });

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        animatePacket(path, index + 1, callback);
      }
    };

    requestAnimationFrame(step);
  };

  // Node editing
  const saveNodeSettings = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const name = data.get('name');
    const ip = data.get('ip');
    const mask = data.get('mask');
    const gateway = data.get('gateway');

    setNodes(nodes.map(n => n.id === selectedNode.id ? { ...n, name, ip, mask, gateway } : n));
    addLog(`Parámetros guardados para ${selectedNode.name}`);
    setSelectedNode(null);
  };

  // Pre-fill fields from calculated subnets
  const applySubnetPreset = (sub) => {
    if (!selectedNode) return;
    setNodes(nodes.map(n => {
      if (n.id === selectedNode.id) {
        return {
          ...n,
          ip: sub.usableStart,
          mask: sub.netmask,
          gateway: sub.suggestedGateway
        };
      }
      return n;
    }));
    addLog(`Aplicada plantilla "${sub.name}" a ${selectedNode.name}`);
    setSelectedNode(null);
  };

  return (
    <div className="space-y-6">
      {/* Topology Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-900/50 border border-slate-800 p-4 rounded-xl glass-panel">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
            Constructor de Topologías de Red
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Diseña diagramas físicos, conecta equipos, configura IPs y simula Pings.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Canvas Toolbar Column */}
        <div className="xl:col-span-1 space-y-6">
          <div className="glass-panel p-5 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Herramientas</h3>
            
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => addDevice('router')}
                className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[11px] text-slate-200 py-2 rounded flex flex-col items-center justify-center gap-1.5 transition-all"
              >
                <Server className="w-4 h-4 text-cyan-400" />
                <span>+ Router</span>
              </button>
              <button
                onClick={() => addDevice('switch')}
                className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[11px] text-slate-200 py-2 rounded flex flex-col items-center justify-center gap-1.5 transition-all"
              >
                <Server className="w-4 h-4 text-emerald-400" />
                <span>+ Switch</span>
              </button>
              <button
                onClick={() => addDevice('pc')}
                className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[11px] text-slate-200 py-2 rounded flex flex-col items-center justify-center gap-1.5 transition-all"
              >
                <Server className="w-4 h-4 text-purple-400" />
                <span>+ PC</span>
              </button>
              <button
                onClick={() => addDevice('server')}
                className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-[11px] text-slate-200 py-2 rounded flex flex-col items-center justify-center gap-1.5 transition-all"
              >
                <Server className="w-4 h-4 text-amber-400" />
                <span>+ Server</span>
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <button
                onClick={() => {
                  setIsCableMode(!isCableMode);
                  setLinkSource(null);
                }}
                className={`w-full py-2 rounded text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  isCableMode 
                    ? 'bg-amber-600 text-slate-100 hover:bg-amber-500' 
                    : 'bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300'
                }`}
              >
                <Link className="w-4 h-4" /> 
                {isCableMode ? 'Modo Cable Activo...' : 'Conectar Dispositivos'}
              </button>

              <button
                onClick={handleReset}
                className="w-full bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 text-xs py-2 rounded transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Limpiar Todo
              </button>
            </div>
          </div>

          {/* Test Connectivity Panel */}
          <div className="glass-panel p-5 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Simulador de Conectividad (Ping)</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1">Origen</label>
                <select
                  value={pingSrc}
                  onChange={(e) => setPingSrc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-2.5 py-1.5 text-xs text-slate-300 outline-none"
                >
                  <option value="">Selecciona origen...</option>
                  {nodes.filter(n => n.type !== 'switch').map(n => (
                    <option key={n.id} value={n.id}>{n.name} ({n.ip || 'Sin IP'})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1">Destino</label>
                <select
                  value={pingDst}
                  onChange={(e) => setPingDst(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-2.5 py-1.5 text-xs text-slate-300 outline-none"
                >
                  <option value="">Selecciona destino...</option>
                  {nodes.filter(n => n.type !== 'switch').map(n => (
                    <option key={n.id} value={n.id}>{n.name} ({n.ip || 'Sin IP'})</option>
                  ))}
                </select>
              </div>

              <button
                onClick={runPingTest}
                disabled={pinging}
                className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800/40 text-slate-100 font-bold py-2 rounded text-xs transition-all flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5" /> {pinging ? 'Transmitiendo...' : 'Enviar Paquete Ping'}
              </button>
            </div>
          </div>
        </div>

        {/* Canvas Visual Section */}
        <div className="xl:col-span-3 space-y-6">
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner h-[400px]">
            {/* Grid background overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:24px_24px] opacity-40"></div>
            
            <svg
              ref={svgRef}
              className="w-full h-full relative z-10 select-none cursor-default"
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              {/* Draw Cabling Links */}
              {links.map((link) => {
                const sNode = nodes.find(n => n.id === link.source);
                const dNode = nodes.find(n => n.id === link.target);
                if (!sNode || !dNode) return null;
                return (
                  <line
                    key={link.id}
                    x1={sNode.x}
                    y1={sNode.y}
                    x2={dNode.x}
                    y2={dNode.y}
                    stroke="#1e293b"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className="transition-all"
                  />
                );
              })}

              {/* Draw flying packet animation */}
              {packetPos && (
                <circle
                  cx={packetPos.x}
                  cy={packetPos.y}
                  r="6"
                  fill="#00F0FF"
                  className="glow-cyan"
                />
              )}

              {/* Draw Devices Nodes */}
              {nodes.map((node) => {
                const nodeColors = {
                  router: '#06b6d4', // Cyan
                  switch: '#10b981', // Emerald
                  pc: '#a855f7',     // Purple
                  server: '#f59e0b'  // Amber
                };
                
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer group"
                    onMouseDown={(e) => handleMouseDown(node.id, e)}
                  >
                    {/* Glowing range halo on hover */}
                    <circle
                      r="26"
                      fill="none"
                      stroke={nodeColors[node.type]}
                      strokeWidth="2"
                      strokeDasharray="4"
                      className="opacity-0 group-hover:opacity-40 transition-opacity duration-200"
                    />

                    {/* Outer base container */}
                    <circle
                      r="18"
                      fill="#0f172a"
                      stroke={nodeColors[node.type]}
                      strokeWidth="2.5"
                    />

                    {/* Cisco logo symbol approximation */}
                    <text
                      y="4"
                      fontSize="9"
                      fontWeight="bold"
                      fill="#fff"
                      textAnchor="middle"
                      fontFamily="monospace"
                    >
                      {node.type.substring(0, 3).toUpperCase()}
                    </text>

                    {/* Labels */}
                    <text
                      y="32"
                      fill="#e2e8f0"
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {node.name}
                    </text>

                    {node.ip && (
                      <text
                        y="44"
                        fill="#64748b"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {node.ip}
                      </text>
                    )}

                    {/* Gear setup icon button */}
                    <g 
                      transform="translate(14, -14)"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNode(node);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <circle r="7" fill="#06b6d4" />
                      <path d="M-3,-3 L3,3 M-3,3 L3,-3" stroke="#fff" strokeWidth="1" />
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Instruction tooltip helper */}
            <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-slate-800 text-[10px] text-slate-400 px-3 py-1.5 rounded-lg z-20 font-mono">
              <p>Arrastra equipos • Activa "Conectar" y clica 2 equipos para cablear.</p>
              <p>Clica el botón de engrane del equipo para configurar IP.</p>
            </div>
          </div>

          {/* Console / Log output terminal */}
          <div className="glass-panel rounded-xl border border-slate-800 overflow-hidden">
            <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs font-mono font-bold text-slate-400">Bitácora de Simulación</span>
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
            </div>
            <div className="bg-[#020617] p-4 h-36 font-mono text-[11px] text-slate-300 overflow-y-auto space-y-1 select-text">
              {pingLogs.map((log, index) => (
                <div key={index}>{log}</div>
              ))}
              {pingLogs.length === 0 && (
                <div className="text-slate-600">// Realiza pings o agrega cables para ver eventos aquí.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit IP Configuration Dialog */}
      {selectedNode && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md p-6 relative shadow-2xl glass-panel">
            <button
              onClick={() => setSelectedNode(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-cyan-400" />
              Configurar IP - {selectedNode.name}
            </h3>

            <form onSubmit={saveNodeSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Nombre del Dispositivo</label>
                <input
                  type="text"
                  name="name"
                  defaultValue={selectedNode.name}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-3 py-2 text-sm text-slate-200 outline-none"
                />
              </div>

              {selectedNode.type !== 'switch' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Dirección IP</label>
                      <input
                        type="text"
                        name="ip"
                        defaultValue={selectedNode.ip}
                        placeholder="e.g. 192.168.1.10"
                        className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-3 py-2 text-sm font-mono text-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Máscara Subred</label>
                      <input
                        type="text"
                        name="mask"
                        defaultValue={selectedNode.mask}
                        placeholder="e.g. 255.255.255.0"
                        className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-3 py-2 text-sm font-mono text-slate-200 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Puerta de Enlace (Gateway)</label>
                    <input
                      type="text"
                      name="gateway"
                      defaultValue={selectedNode.gateway}
                      placeholder="e.g. 192.168.1.1"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-3 py-2 text-sm font-mono text-slate-200 outline-none"
                    />
                  </div>

                  {/* Calculated subnets suggestions */}
                  {calculatorData && calculatorData.subnets && calculatorData.subnets.length > 0 && (
                    <div className="pt-2">
                      <span className="block text-xs font-semibold text-slate-400 mb-2">Plantillas de Subred Sugeridas (VLSM):</span>
                      <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                        {calculatorData.subnets.map((sub, idx) => (
                          <div
                            key={idx}
                            onClick={() => applySubnetPreset(sub)}
                            className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800/80 rounded p-2.5 cursor-pointer text-left text-xs hover:border-cyan-500/50 transition-all flex justify-between items-center"
                          >
                            <div>
                              <span className="font-bold text-slate-200 block">{sub.name}</span>
                              <span className="text-[10px] text-slate-500 block font-mono">Usables: {sub.usableRange}</span>
                            </div>
                            <span className="text-[10px] font-bold text-cyan-400 shrink-0">Aplicar</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-slate-500 bg-slate-950/50 p-4 rounded border border-slate-800 font-mono">
                  Los Switches funcionan en la Capa 2 (Enlace de datos) y no requieren direccionamiento IP para enrutar tráfico local.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setSelectedNode(null)}
                  className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-bold px-4 py-2 rounded transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-cyan-600 hover:bg-cyan-500 text-slate-100 text-xs font-bold px-4 py-2 rounded transition-all"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
