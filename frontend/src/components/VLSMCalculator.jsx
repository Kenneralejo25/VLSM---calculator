import React, { useState } from 'react';
import { Plus, Trash2, Calculator, Download, HelpCircle, FileText, Share2, Info } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function VLSMCalculator({ data, setData, history, refreshHistory }) {
  const [baseIp, setBaseIp] = useState(data.baseIp || '192.168.1.0');
  const [baseCidr, setBaseCidr] = useState(data.baseCidr || 24);
  const [subnets, setSubnets] = useState(data.subnets || [
    { id: '1', name: 'LAN Ventas', hosts: 60 },
    { id: '2', name: 'LAN R&D', hosts: 25 },
    { id: '3', name: 'LAN Admin', hosts: 10 },
    { id: '4', name: 'Enlace WAN', hosts: 2 }
  ]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Validate IP Format
  const validateIp = (ip) => {
    const parts = ip.split('.');
    if (parts.length !== 4) return false;
    return parts.every(part => {
      const num = parseInt(part, 10);
      return !isNaN(num) && num >= 0 && num <= 255 && part === num.toString();
    });
  };

  // Add Subnet Row
  const addSubnet = () => {
    const newId = (subnets.length > 0 ? Math.max(...subnets.map(s => parseInt(s.id, 10) || 0)) + 1 : 1).toString();
    setSubnets([...subnets, { id: newId, name: `Subred ${newId}`, hosts: 10 }]);
  };

  // Remove Subnet Row
  const removeSubnet = (id) => {
    if (subnets.length <= 1) {
      setError('Debes ingresar al menos una subred.');
      return;
    }
    setSubnets(subnets.filter(s => s.id !== id));
  };

  // Update Row Content
  const updateSubnet = (id, field, value) => {
    setSubnets(subnets.map(s => {
      if (s.id === id) {
        return { ...s, [field]: value };
      }
      return s;
    }));
  };

  // Run Calculation
  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setResult(null);

    if (!validateIp(baseIp)) {
      setError('Formato de Dirección IP Base inválido. Debe ser como: 192.168.1.0');
      return;
    }

    const cidrNum = parseInt(baseCidr, 10);
    if (isNaN(cidrNum) || cidrNum < 0 || cidrNum > 30) {
      setError('La máscara CIDR base debe estar entre 0 y 30 (para permitir subredes viables).');
      return;
    }

    if (subnets.some(s => !s.name.trim())) {
      setError('Todas las subredes deben tener un nombre válido.');
      return;
    }

    if (subnets.some(s => isNaN(parseInt(s.hosts, 10)) || parseInt(s.hosts, 10) <= 0)) {
      setError('El tamaño de hosts solicitados debe ser un entero mayor que 0.');
      return;
    }

    setLoading(true);

    // Save state to parent to keep configuration preserved when tabs change
    setData({ baseIp, baseCidr, subnets });

    try {
      const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseIp, baseCidr: cidrNum, subnets })
      });

      const resData = await response.json();
      if (resData.success) {
        setResult(resData);
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#06b6d4', '#3b82f6', '#10b981']
        });
        refreshHistory();
      } else {
        setError(resData.error || 'Ocurrió un error inesperado.');
      }
    } catch (err) {
      console.warn('Backend offline, running fallback calculations in frontend...', err);
      // Fallback calculation directly in React if API is offline (e.g. running standalone static build)
      const fallbackResult = runVLSMFallback(baseIp, cidrNum, subnets);
      if (fallbackResult.success) {
        setResult(fallbackResult);
        confetti({ particleCount: 50, spread: 50, origin: { y: 0.8 } });
      } else {
        setError(fallbackResult.error);
      }
    } finally {
      setLoading(false);
    }
  };

  // Client-side fallback VLSM logic
  const runVLSMFallback = (ipStr, cidrVal, subnetsArr) => {
    // Basic IP conversion
    const ipToLongVal = (ip) => ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
    const longToIpVal = (long) => [
      (long >>> 24) & 255,
      (long >>> 16) & 255,
      (long >>> 8) & 255,
      long & 255
    ].join('.');

    try {
      const baseIpLong = ipToLongVal(ipStr);
      const totalBaseIps = Math.pow(2, 32 - cidrVal);
      const maxAllowedIp = baseIpLong + totalBaseIps - 1;

      const subnetsCopy = subnetsArr.map((s, idx) => ({
        id: s.id,
        name: s.name,
        hostsRequested: parseInt(s.hosts, 10)
      })).sort((a, b) => b.hostsRequested - a.hostsRequested);

      let currentIp = baseIpLong;
      const computedSubnets = [];
      const explanations = [
        `[Fallback Local] Iniciando cálculo VLSM para ${ipStr}/${cidrVal}.`,
        `Ordenando las subredes de mayor a menor para una división óptima.`
      ];

      for (let s of subnetsCopy) {
        const totalNeeded = s.hostsRequested + 2;
        let power = 2;
        let bits = 1;
        while (power < totalNeeded) {
          power *= 2;
          bits++;
        }
        const cidr = 32 - bits;

        const remainder = currentIp % power;
        if (remainder !== 0) {
          currentIp += (power - remainder);
        }

        const netAddress = currentIp;
        const broadcastAddress = netAddress + power - 1;

        if (broadcastAddress > maxAllowedIp) {
          return {
            success: false,
            error: `Espacio insuficiente. No se pudo asignar "${s.name}" (${s.hostsRequested} hosts). Excede el rango límite.`
          };
        }

        computedSubnets.push({
          id: s.id,
          name: s.name,
          hostsRequested: s.hostsRequested,
          hostsAvailable: power - 2,
          cidr,
          networkAddress: longToIpVal(netAddress),
          netmask: longToIpVal((0xFFFFFFFF << (32 - cidr)) >>> 0),
          wildcardMask: longToIpVal(~(0xFFFFFFFF << (32 - cidr)) >>> 0),
          usableRange: `${longToIpVal(netAddress + 1)} - ${longToIpVal(netAddress + power - 2)}`,
          usableStart: longToIpVal(netAddress + 1),
          usableEnd: longToIpVal(netAddress + power - 2),
          broadcastAddress: longToIpVal(broadcastAddress),
          suggestedGateway: longToIpVal(netAddress + 1),
          wastage: (power - 2) - s.hostsRequested,
          wastagePercent: ((((power - 2) - s.hostsRequested) / (power - 2)) * 100).toFixed(1)
        });

        explanations.push(`Subred "${s.name}": ${s.hostsRequested} hosts. Máscara /${cidr}. Rango: ${longToIpVal(netAddress)} - ${longToIpVal(broadcastAddress)}.`);
        currentIp += power;
      }

      return {
        success: true,
        baseNetwork: `${ipStr}/${cidrVal}`,
        totalBaseIps,
        totalUsedIps: currentIp - baseIpLong,
        overallWastagePercent: (((currentIp - baseIpLong - subnetsArr.reduce((acc, curr) => acc + parseInt(curr.hosts, 10), 0)) / (currentIp - baseIpLong)) * 100).toFixed(1),
        subnets: computedSubnets,
        explanations
      };
    } catch (e) {
      return { success: false, error: e.message };
    }
  };

  // Exporters
  const downloadJSON = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vlsm-subnetting-${result.baseNetwork.replace('/', '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCSV = () => {
    if (!result) return;
    let csv = 'Nombre,Hosts Requeridos,Hosts Disponibles,Prefijo,Dir Red,Mascara,Rango Usable,Broadcast,Wastage %\n';
    result.subnets.forEach(s => {
      csv += `"${s.name}",${s.hostsRequested},${s.hostsAvailable},/${s.cidr},${s.networkAddress},${s.netmask},"${s.usableRange}",${s.broadcastAddress},${s.wastagePercent}%\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vlsm-subnetting-${result.baseNetwork.replace('/', '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Colors for subnet blocks visualization
  const blockColors = [
    'bg-cyan-500/20 border-cyan-500/80 text-cyan-400 hover:bg-cyan-500/35',
    'bg-emerald-500/20 border-emerald-500/80 text-emerald-400 hover:bg-emerald-500/35',
    'bg-purple-500/20 border-purple-500/80 text-purple-400 hover:bg-purple-500/35',
    'bg-amber-500/20 border-amber-500/80 text-amber-400 hover:bg-amber-500/35',
    'bg-pink-500/20 border-pink-500/80 text-pink-400 hover:bg-pink-500/35',
    'bg-blue-500/20 border-blue-500/80 text-blue-400 hover:bg-blue-500/35',
    'bg-indigo-500/20 border-indigo-500/80 text-indigo-400 hover:bg-indigo-500/35',
  ];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-900/50 border border-slate-800 p-4 rounded-xl glass-panel">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Calculator className="w-5 h-5 text-cyan-400" />
            Calculadora VLSM Inteligente
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Define subredes y genera segmentación óptima para tu red de infraestructura.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Input Settings Column */}
        <div className="xl:col-span-1 space-y-6">
          <form onSubmit={handleCalculate} className="glass-panel p-5 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800/80 pb-2 flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-400" /> Red Base
            </h3>

            {/* Base IP input */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">IP Red Base</label>
                <input
                  type="text"
                  value={baseIp}
                  onChange={(e) => setBaseIp(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded px-3 py-2 text-sm font-mono text-slate-200 outline-none transition-all"
                  placeholder="192.168.1.0"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">CIDR</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-slate-500 font-mono text-sm">/</span>
                  <input
                    type="number"
                    value={baseCidr}
                    min="0"
                    max="30"
                    onChange={(e) => setBaseCidr(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded pl-5 pr-2 py-2 text-sm font-mono text-slate-200 outline-none transition-all"
                    placeholder="24"
                  />
                </div>
              </div>
            </div>

            {/* Subnets Setup */}
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center">
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Requerimientos de Subred</label>
                <button
                  type="button"
                  onClick={addSubnet}
                  className="bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700/80 text-[10px] text-cyan-400 font-bold px-2 py-1 rounded transition-all flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Agregar
                </button>
              </div>

              <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                {subnets.map((sub, index) => (
                  <div key={sub.id} className="flex gap-2 items-center">
                    <span className="text-[10px] font-mono text-slate-500 w-4 shrink-0 text-right">{index + 1}.</span>
                    <input
                      type="text"
                      value={sub.name}
                      onChange={(e) => updateSubnet(sub.id, 'name', e.target.value)}
                      placeholder="Nombre subred"
                      className="w-full bg-slate-950/80 border border-slate-800/80 focus:border-cyan-500 rounded px-2.5 py-1.5 text-xs text-slate-300 outline-none transition-all"
                    />
                    <div className="relative w-28 shrink-0">
                      <input
                        type="number"
                        value={sub.hosts}
                        min="1"
                        onChange={(e) => updateSubnet(sub.id, 'hosts', e.target.value)}
                        placeholder="Hosts"
                        className="w-full bg-slate-950/80 border border-slate-800/80 focus:border-cyan-500 rounded pl-2.5 pr-8 py-1.5 text-xs text-slate-300 font-mono outline-none transition-all"
                      />
                      <span className="absolute right-2 top-1.5 text-[9px] font-bold text-slate-500 uppercase">Host</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSubnet(sub.id)}
                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-red-950/30 border border-red-800/80 text-red-300 text-xs p-3 rounded leading-normal">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800/50 text-slate-100 font-bold py-2 rounded text-sm transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-slate-200 border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <Calculator className="w-4 h-4" /> Calcular Subredes
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results Column */}
        <div className="xl:col-span-2 space-y-6">
          {result ? (
            <div className="space-y-6">
              {/* Proportional Blocks Visualizer */}
              <div className="glass-panel p-5 rounded-xl border border-slate-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                  Asignación Visual del Espacio de IPs (Proporcional)
                </h3>
                <div className="bg-slate-950 border border-slate-900 rounded-lg p-2.5 flex flex-wrap gap-1">
                  {result.subnets.map((sub, idx) => {
                    const blockIpCount = sub.hostsAvailable + 2;
                    const percentWidth = Math.max(8, (blockIpCount / result.totalBaseIps) * 100);
                    const colorIndex = idx % blockColors.length;
                    
                    return (
                      <div
                        key={sub.id}
                        style={{ width: `${percentWidth}%`, minWidth: '80px' }}
                        className={`flex-grow border rounded p-2 text-center transition-all ${blockColors[colorIndex]}`}
                      >
                        <span className="block text-[10px] font-bold truncate">{sub.name}</span>
                        <span className="block text-[9px] font-mono mt-0.5 truncate">{sub.networkAddress}/{sub.cidr}</span>
                        <span className="block text-[8px] opacity-80 font-mono mt-0.5">Hosts: {sub.hostsRequested}/{sub.hostsAvailable}</span>
                      </div>
                    );
                  })}
                  
                  {/* WASTED or unused space in the parent network */}
                  {result.totalBaseIps > result.totalUsedIps && (
                    <div
                      style={{ width: `${((result.totalBaseIps - result.totalUsedIps) / result.totalBaseIps) * 100}%`, minWidth: '60px' }}
                      className="flex-grow border border-dashed border-slate-800 bg-slate-900/30 text-slate-600 rounded p-2 text-center"
                    >
                      <span className="block text-[10px] font-bold">No Asignado</span>
                      <span className="block text-[8px] font-mono mt-0.5">
                        {result.totalBaseIps - result.totalUsedIps} IPs Libres
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Subnets Table */}
              <div className="glass-panel rounded-xl border border-slate-800 overflow-hidden">
                <div className="bg-slate-950/60 border-b border-slate-800 px-4 py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Segmentación de Subredes Computada</h3>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                      IP base: {result.baseNetwork} • Wastage Total: {result.overallWastagePercent}%
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={downloadCSV}
                      className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700/80 text-[10px] text-slate-300 font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                    <button
                      onClick={downloadJSON}
                      className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700/80 text-[10px] text-slate-300 font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> JSON
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="bg-cyan-600 hover:bg-cyan-500 text-[10px] text-slate-100 font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" /> Exportar PDF
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto print:w-full">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950/40 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-2.5 px-3">Subred</th>
                        <th className="py-2.5 px-3">Dirección Red</th>
                        <th className="py-2.5 px-3">Máscara / CIDR</th>
                        <th className="py-2.5 px-3">Rango IPs Usables</th>
                        <th className="py-2.5 px-3">Broadcast</th>
                        <th className="py-2.5 px-3">Gateway</th>
                        <th className="py-2.5 px-3 text-right">Desperdicio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50 font-mono">
                      {result.subnets.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-950/40 transition-colors">
                          <td className="py-3 px-3 font-sans font-semibold text-slate-200">{sub.name}</td>
                          <td className="py-3 px-3 text-cyan-400 font-bold">{sub.networkAddress}</td>
                          <td className="py-3 px-3 text-slate-300">
                            {sub.netmask} <span className="text-slate-500">/{sub.cidr}</span>
                          </td>
                          <td className="py-3 px-3 text-slate-300 text-[11px]">{sub.usableRange}</td>
                          <td className="py-3 px-3 text-slate-400">{sub.broadcastAddress}</td>
                          <td className="py-3 px-3 text-indigo-400">{sub.suggestedGateway}</td>
                          <td className="py-3 px-3 text-right text-slate-400">
                            {sub.wastage} hosts <span className="text-amber-500/80 text-[10px]">({sub.wastagePercent}%)</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Step-by-Step Educational Explanation */}
              <div className="glass-panel p-5 rounded-xl border border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800/80 pb-2 flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-cyan-400" />
                  Bitácora de Cálculo y Enrutamiento (Educativo)
                </h3>
                <div className="bg-slate-950 p-4 rounded-lg font-mono text-[11px] text-slate-400 max-h-56 overflow-y-auto space-y-1.5">
                  {result.explanations.map((step, idx) => (
                    <div key={idx} className="flex gap-2">
                      <span className="text-cyan-500/50 shrink-0">[{idx + 1}]</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-xl border border-slate-800 p-12 text-center flex flex-col items-center justify-center h-full min-h-[300px]">
              <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 mb-4 animate-bounce">
                <Calculator className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-200">Esperando Parámetros</h3>
              <p className="text-xs text-slate-500 mt-2 max-w-sm">
                Ingresa una dirección de IP base y los requerimientos de hosts de tus subredes en el panel izquierdo y haz clic en "Calcular Subredes".
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
