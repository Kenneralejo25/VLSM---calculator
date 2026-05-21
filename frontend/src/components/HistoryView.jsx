import React from 'react';
import { History, Calendar, Trash2, CheckCircle2, ChevronRight } from 'lucide-react';

export default function HistoryView({ history, clearHistory, setActiveTab, setCalculatorData }) {
  const handleLoad = (record) => {
    setCalculatorData({
      baseIp: record.request.baseIp,
      baseCidr: record.request.baseCidr,
      subnets: record.request.subnets
    });
    setActiveTab('vlsm');
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex justify-between items-center bg-slate-900/50 border border-slate-800 p-4 rounded-xl glass-panel">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <History className="w-5 h-5 text-cyan-400" />
            Historial de Cálculos VLSM
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Listado histórico de direccionamientos de red calculados localmente.</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={clearHistory}
            className="bg-red-950/20 hover:bg-red-900/30 border border-red-800/80 hover:border-red-650/80 text-[11px] text-red-400 font-bold px-3 py-1.5 rounded transition-all flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Borrar Historial
          </button>
        )}
      </div>

      <div className="space-y-4">
        {history.map((record) => {
          const date = new Date(record.timestamp);
          return (
            <div 
              key={record.id}
              className="glass-panel border border-slate-800/80 rounded-xl overflow-hidden hover:border-slate-700/80 transition-all"
            >
              {/* Header block */}
              <div className="bg-slate-950/40 border-b border-slate-800/80 px-5 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                  <span className="text-sm font-bold text-slate-200 font-mono">{record.result.baseNetwork}</span>
                  <span className="text-[10px] text-slate-500">•</span>
                  <span className="text-[10px] bg-cyan-950/80 border border-cyan-800/30 text-cyan-400 font-bold px-2 py-0.5 rounded">
                    {record.result.subnets.length} subredes
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{date.toLocaleDateString()} {date.toLocaleTimeString()}</span>
                </div>
              </div>

              {/* Summary block */}
              <div className="p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Direcciones Totales</span>
                    <span className="text-sm font-bold text-slate-200 font-mono mt-0.5 block">
                      {record.result.totalBaseIps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">IPs Asignadas</span>
                    <span className="text-sm font-bold text-slate-200 font-mono mt-0.5 block">
                      {record.result.totalUsedIps.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Porcentaje Desperdicio</span>
                    <span className="text-sm font-bold text-amber-500 font-mono mt-0.5 block">
                      {record.result.overallWastagePercent}%
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Subred Mayor</span>
                    <span className="text-sm font-bold text-cyan-400 truncate w-32 block mt-0.5">
                      {record.result.subnets[0]?.name || 'N/A'} ({record.result.subnets[0]?.hostsRequested} hosts)
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleLoad(record)}
                  className="bg-cyan-600 hover:bg-cyan-500 text-slate-100 font-bold px-4 py-2 rounded text-xs transition-all flex items-center gap-1 shrink-0 self-stretch sm:self-auto justify-center"
                >
                  Cargar Cálculo <ChevronRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          );
        })}

        {history.length === 0 && (
          <div className="glass-panel border border-slate-800 rounded-xl p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mb-4">
              <History className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-300">Historial Vacío</h3>
            <p className="text-xs text-slate-500 mt-2 max-w-sm">
              No se han encontrado registros de cálculos de red. Comienza ingresando parámetros en la pestaña Calculadora.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
