import React from 'react';
import { BookOpen, Table, HelpCircle, GraduationCap } from 'lucide-react';

export default function Education() {
  const maskReference = [
    { cidr: 24, mask: '255.255.255.0', wildcard: '0.0.0.255', totalIps: 256, usableHosts: 254 },
    { cidr: 25, mask: '255.255.255.128', wildcard: '0.0.0.127', totalIps: 128, usableHosts: 126 },
    { cidr: 26, mask: '255.255.255.192', wildcard: '0.0.0.63', totalIps: 64, usableHosts: 62 },
    { cidr: 27, mask: '255.255.255.224', wildcard: '0.0.0.31', totalIps: 32, usableHosts: 30 },
    { cidr: 28, mask: '255.255.255.240', wildcard: '0.0.0.15', totalIps: 16, usableHosts: 14 },
    { cidr: 29, mask: '255.255.255.248', wildcard: '0.0.0.7', totalIps: 8, usableHosts: 6 },
    { cidr: 30, mask: '255.255.255.252', wildcard: '0.0.0.3', totalIps: 4, usableHosts: 2 },
  ];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex justify-between items-center bg-slate-900/50 border border-slate-800 p-4 rounded-xl glass-panel">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-cyan-400" />
            Academia de Networking Cisco
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Fundamentos de VLSM, direccionamiento de redes y tablas rápidas de referencia.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Concepts Column (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cyan-400" />
              ¿Qué es VLSM (Variable Length Subnet Masking)?
            </h3>
            
            <p className="text-slate-400 text-sm leading-relaxed">
              **VLSM (Máscara de Subred de Longitud Variable)** es una técnica de diseño de red que permite dividir un espacio de direcciones 
              IP en subredes de diferentes tamaños. A diferencia del subnetting tradicional de clase fija (donde todas las subredes 
              tienen exactamente el mismo tamaño de máscara y hosts), VLSM optimiza el direccionamiento al adaptar cada máscara al número 
              de hosts requeridos por cada departamento o enlace.
            </p>

            <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-4 space-y-3 text-xs leading-relaxed text-slate-400">
              <span className="font-bold text-slate-300 block text-xs">Algoritmo paso a paso de VLSM:</span>
              <ol className="list-decimal pl-4 space-y-2">
                <li>
                  <strong className="text-slate-300">Ordenar por requerimientos:</strong> Se listan las subredes deseadas y se ordenan de **mayor a menor** según la cantidad de hosts solicitados. Esto evita el solapamiento o superposición de rangos IP.
                </li>
                <li>
                  <strong className="text-slate-300">Determinar tamaño de bloque:</strong> Para cada subred, se suma <code className="text-cyan-400">N + 2</code> direcciones (1 dirección de red, 1 dirección de broadcast y N hosts de cómputo).
                </li>
                <li>
                  <strong className="text-slate-300">Buscar potencia de 2:</strong> Se busca la menor potencia de 2 que sea mayor o igual al total calculado. Por ejemplo, si se necesitan 25 hosts: <code className="text-cyan-400">25 + 2 = 27</code>. La potencia de 2 más cercana es <code className="text-cyan-400">32</code> ($2^5$).
                </li>
                <li>
                  <strong className="text-slate-300">Asignar máscara:</strong> La nueva máscara CIDR se calcula restando el exponente a 32: <code className="text-cyan-400">32 - 5 = /27</code>.
                </li>
                <li>
                  <strong className="text-slate-300">Alinear dirección IP:</strong> La dirección de red asignada debe ser un múltiplo entero del tamaño del bloque. Si el puntero actual no está alineado, se salta a la siguiente IP compatible.
                </li>
                <li>
                  <strong className="text-slate-300">Avanzar el puntero:</strong> Se establece la IP de red, la IP usable inicial (+1), el gateway, la IP usable final (-2), la dirección de broadcast (-1), y se mueve el puntero de IP para la siguiente subred.
                </li>
              </ol>
            </div>
          </div>

          {/* Quick Glosary */}
          <div className="glass-panel p-6 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-cyan-400" />
              Glosario de Términos Clave
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-bold text-slate-300 block">Dirección de Red</span>
                <p className="text-slate-400 leading-normal">
                  Identificador numérico oficial de la subred entera. Ningún equipo (host) puede tener asignada esta dirección IP.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-300 block">Dirección de Broadcast</span>
                <p className="text-slate-400 leading-normal">
                  Dirección especial utilizada para transmitir datos a todos los equipos dentro de la misma subred de forma simultánea.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-300 block">Wildcard Mask</span>
                <p className="text-slate-400 leading-normal">
                  Máscara inversa utilizada en routers Cisco para definir qué bits de una dirección IP deben coincidir en reglas ACL.
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-300 block">Puerta de Enlace (Gateway)</span>
                <p className="text-slate-400 leading-normal">
                  Punto de salida (típicamente la interfaz de un router L3) que los hosts usan para comunicarse con otras subredes externas.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* CIDR Cheat sheet column (1/3 width) */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-5 rounded-xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Table className="w-4.5 h-4.5 text-cyan-400" />
              Tabla de Referencia CIDR (/24 a /30)
            </h3>
            <p className="text-slate-400 text-xs leading-normal">
              Esta tabla muestra las equivalencias de máscaras estándar usadas en redes de distribución local y enlaces seriales WAN.
            </p>

            <div className="space-y-3 font-mono text-[10px]">
              {maskReference.map((ref) => (
                <div key={ref.cidr} className="bg-slate-950/60 border border-slate-800 p-3 rounded-lg space-y-1 hover:border-slate-700/80 transition-all">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-cyan-400">/{ref.cidr}</span>
                    <span className="text-slate-300">{ref.mask}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500 pt-1 border-t border-slate-900/60 mt-1">
                    <span>Hosts Usables: <strong className="text-slate-400">{ref.usableHosts}</strong></span>
                    <span>Total IPs: {ref.totalIps}</span>
                  </div>
                  <div className="text-slate-600 text-[9px] mt-0.5">
                    Wildcard: {ref.wildcard}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
