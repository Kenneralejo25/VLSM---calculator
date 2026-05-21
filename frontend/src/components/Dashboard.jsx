import React, { useState, useEffect } from 'react';
import { Network, Activity, Cpu, Server, Terminal, ShieldAlert, ArrowUpRight } from 'lucide-react';

export default function Dashboard({ setActiveTab, history, setCalculatorData }) {
  const [sysTime, setSysTime] = useState(new Date().toLocaleTimeString());
  const [pingSpeed, setPingSpeed] = useState(14);
  const [trafficRate, setTrafficRate] = useState(42.5);

  useEffect(() => {
    const timer = setInterval(() => {
      setSysTime(new Date().toLocaleTimeString());
    }, 1000);

    const dataTimer = setInterval(() => {
      setPingSpeed(prev => Math.max(10, Math.min(30, Math.round(prev + (Math.random() - 0.5) * 4))));
      setTrafficRate(prev => Math.max(10, Math.min(100, parseFloat((prev + (Math.random() - 0.5) * 10).toFixed(1)))));
    }, 3000);

    return () => {
      clearInterval(timer);
      clearInterval(dataTimer);
    };
  }, []);

  const totalCalculations = history.length;
  const lastCalculation = history[0] || null;

  const quickLoad = (calc) => {
    setCalculatorData({
      baseIp: calc.request.baseIp,
      baseCidr: calc.request.baseCidr,
      subnets: calc.request.subnets
    });
    setActiveTab('vlsm');
  };

  return (
    <div className="space-y-6">
      {/* Header telemetry bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-slate-900/50 border border-slate-800/80 rounded-xl p-4 gap-4 glass-panel">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Panel de Control de Redes</h1>
          <p className="text-slate-400 text-xs mt-1">Cisco NetSim Subnetting Suite & VLSM Telemetry Engine</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse-ring"></span>
            <span className="text-slate-300">ESTADO: OPERATIVO</span>
          </div>
          <div className="bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 text-cyan-400">
            {sysTime}
          </div>
        </div>
      </div>

      {/* Grid of cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-xl border border-slate-800 relative overflow-hidden group hover:border-cyan-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl group-hover:bg-cyan-500/10 transition-all"></div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Cálculos Realizados</span>
            <Network className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-100">{totalCalculations}</span>
            <span className="text-xs text-slate-400">en historial local</span>
          </div>
          <button 
            onClick={() => setActiveTab('vlsm')}
            className="mt-4 text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 group/btn"
          >
            Nueva Subred <ArrowUpRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        <div className="glass-panel p-5 rounded-xl border border-slate-800 relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-all"></div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Latencia de Simulación</span>
            <Activity className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-100">{pingSpeed} <span className="text-lg font-normal text-slate-400">ms</span></span>
            <span className="text-xs text-emerald-400 flex items-center gap-0.5">
              Estable
            </span>
          </div>
          <button 
            onClick={() => setActiveTab('builder')}
            className="mt-4 text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 group/btn"
          >
            Abrir Simulador <ArrowUpRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        <div className="glass-panel p-5 rounded-xl border border-slate-800 relative overflow-hidden group hover:border-purple-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-all"></div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Tráfico de Red</span>
            <Cpu className="w-5 h-5 text-purple-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-100">{trafficRate} <span className="text-lg font-normal text-slate-400">Kbps</span></span>
            <span className="text-xs text-purple-400">simulación de canal</span>
          </div>
          <button 
            onClick={() => setActiveTab('cli')}
            className="mt-4 text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 group/btn"
          >
            Consola Cisco <ArrowUpRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
          </button>
        </div>

        <div className="glass-panel p-5 rounded-xl border border-slate-800 relative overflow-hidden group hover:border-pink-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/5 rounded-full blur-2xl group-hover:bg-pink-500/10 transition-all"></div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Última Red Base</span>
            <Server className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-xl font-mono font-bold text-slate-100 truncate w-full block">
              {lastCalculation ? lastCalculation.result.baseNetwork : 'N/A'}
            </span>
          </div>
          {lastCalculation ? (
            <button 
              onClick={() => quickLoad(lastCalculation)}
              className="mt-5 text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
            >
              Cargar cálculo anterior
            </button>
          ) : (
            <span className="mt-5 block text-xs text-slate-500">Sin datos de cálculo</span>
          )}
        </div>
      </div>

      {/* Main Section layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3 width on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Intro */}
          <div className="glass-panel p-6 rounded-xl border border-slate-800 relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl"></div>
            <h2 className="text-lg font-bold text-slate-100 mb-2">Simulador de Subnetting Avanzado</h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-4">
              Esta herramienta permite realizar cálculos de enrutamiento utilizando **Variable Length Subnet Masking (VLSM)**. 
              A diferencia de las calculadoras básicas de subnetting, NetSim permite simular de forma visual la distribución 
              física y lógica de los bloques de IPs, interactuar con un CLI basado en comandos de enrutadores Cisco y diseñar topologías 
              físicas virtuales para validar la conectividad en tiempo real.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-4 flex gap-3">
                <div className="w-10 h-10 rounded-lg bg-cyan-950 flex items-center justify-center text-cyan-400 border border-cyan-800/30 shrink-0">
                  <Network className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-200">VLSM Inteligente</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Cálculo óptimo de direccionamiento con control de desperdicio de hosts.</p>
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-4 flex gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-950 flex items-center justify-center text-emerald-400 border border-emerald-800/30 shrink-0">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-200">Entorno Educativo Cisco</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Terminal interactiva para ejecutar pings, consultar tablas de enrutamiento y comandos.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick CLI Interface */}
          <div className="glass-panel rounded-xl border border-slate-800 overflow-hidden">
            <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono font-bold text-slate-300">Terminal Rápida (Cisco IOS)</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Consola Interactiva</span>
            </div>
            <div className="bg-[#020617] p-4 h-56 font-mono text-xs text-slate-300 overflow-y-auto space-y-2 select-text">
              <p className="text-slate-500">// Cisco NetSim IOS Shell Emulator v1.2</p>
              <p className="text-slate-500">// Escribe 'help' en la pestaña Terminal para ver comandos disponibles.</p>
              <p className="text-slate-300"><span className="text-emerald-400">cisco-router#</span> show version</p>
              <p className="text-slate-400">Cisco Internetwork Operating System Software</p>
              <p className="text-slate-400">IOS (tm) Catalyst L3 Switch Software, Version 15.2(E1), RELEASE SOFTWARE (fc2)</p>
              <p className="text-slate-400">System image file is "flash:c3560-ipservicesk9-mz.152-1.E1.bin"</p>
              <p className="text-slate-400">System compiled on AWS Cloud Server Environment (2026)</p>
              <p className="text-slate-300"><span className="text-emerald-400">cisco-router#</span> <span className="terminal-input"></span></p>
            </div>
            <div className="p-3 bg-slate-900/60 border-t border-slate-800 flex justify-end">
              <button 
                onClick={() => setActiveTab('cli')}
                className="text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-slate-100 px-4 py-1.5 rounded transition-all"
              >
                Abrir Terminal Completa
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (1/3 width) */}
        <div className="space-y-6">
          {/* Recent Calculations History */}
          <div className="glass-panel p-5 rounded-xl border border-slate-800">
            <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Historial de Cálculos
            </h3>
            <div className="space-y-3">
              {history.slice(0, 3).map((calc, i) => (
                <div 
                  key={calc.id}
                  onClick={() => quickLoad(calc)}
                  className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-slate-700/80 rounded-lg p-3 cursor-pointer transition-all flex justify-between items-center group"
                >
                  <div className="truncate pr-2">
                    <div className="text-xs font-mono font-bold text-slate-300">{calc.result.baseNetwork}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {calc.result.subnets.length} Subredes • {new Date(calc.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                  <span className="text-[10px] text-cyan-400 border border-cyan-800/40 rounded px-1.5 py-0.5 group-hover:bg-cyan-950/50 group-hover:border-cyan-500/50 transition-all shrink-0">
                    Cargar
                  </span>
                </div>
              ))}

              {history.length === 0 && (
                <div className="text-center py-6 text-slate-500 text-xs">
                  Aún no hay cálculos en el historial. ¡Realiza uno en la sección de Calculadora!
                </div>
              )}
            </div>
            {history.length > 3 && (
              <button 
                onClick={() => setActiveTab('history')}
                className="w-full text-center mt-4 text-xs font-semibold text-slate-400 hover:text-slate-200 block border-t border-slate-800/60 pt-3"
              >
                Ver todos ({history.length})
              </button>
            )}
          </div>

          {/* Network Equipment Telemetry */}
          <div className="glass-panel p-5 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              Equipos de Simulación
            </h3>
            
            <div className="space-y-3 font-mono text-[11px]">
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-slate-400">Router Core-1</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> UP
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-slate-400">Switch Distribución</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> UP
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                <span className="text-slate-400">Servidor DNS/Web</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> UP
                </span>
              </div>
              <div className="flex justify-between items-center pb-1">
                <span className="text-slate-400">Seguridad Firewall</span>
                <span className="text-amber-400 flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> BYPASS
                </span>
              </div>
            </div>
            
            <div className="bg-slate-950/80 rounded border border-slate-800 p-2.5 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] text-amber-400 font-bold block">Alerta de Seguridad</span>
                <p className="text-[10px] text-slate-400 leading-normal mt-0.5">
                  El filtrado NAT está deshabilitado para permitir el ruteo directo en el constructor de topologías virtuales.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
