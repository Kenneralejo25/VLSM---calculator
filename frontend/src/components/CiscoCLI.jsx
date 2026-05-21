import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Shield } from 'lucide-react';

export default function CiscoCLI({ calculatorData }) {
  const [history, setHistory] = useState([
    'Cisco IOS Software, Catalyst L3 Switch Software, Version 15.2(E1)',
    'Copyright (c) 1986-2026 by Cisco Systems, Inc.',
    'System configured on AWS Linux EC2 Cloud Node.',
    'Type "help" or "?" to view list of available networking commands.',
    ''
  ]);
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const consoleEndRef = useRef(null);

  useEffect(() => {
    // Auto scroll console
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history]);

  const executeCommand = (cmdStr) => {
    const rawCmd = cmdStr.trim();
    if (!rawCmd) return;

    // Save history
    setCmdHistory(prev => [...prev, rawCmd]);
    setHistoryIndex(-1);

    const parts = rawCmd.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    let output = [];
    output.push(`cisco-router# ${rawCmd}`);

    switch (command) {
      case 'help':
      case '?':
        output.push(
          'Comandos Disponibles:',
          '  help / ?             Muestra este panel de ayuda.',
          '  clear                Limpia la pantalla de la terminal.',
          '  cisco-motd           Imprime el banner oficial de bienvenida de Cisco.',
          '  show ip route        Muestra la tabla de enrutamiento basada en el cálculo VLSM actual.',
          '  show interfaces      Muestra el estado e IP de las interfaces del router.',
          '  ping [ip]            Simula el envío de paquetes ICMP a una dirección IP.',
          '  subnet [ip]/[cidr] [hosts]   Realiza un subnetting rápido. Ejemplo: "subnet 192.168.1.0/24 50,20,5"'
        );
        break;
      case 'clear':
        setHistory([]);
        setCmdInput('');
        return;
      case 'cisco-motd':
        output.push(
          '**************************************************************************',
          '*                       CISCO SYSTEMS CORE ROUTER                         *',
          '*     AUTORIZADO ÚNICAMENTE PARA PERSONAL DE ADMINISTRACIÓN DE REDES      *',
          '*             DISPOSITIVO EN AWS EC2 FREE TIER CLOUD SERVER               *',
          '**************************************************************************'
        );
        break;
      case 'show ip route':
        if (!calculatorData || !calculatorData.subnets || calculatorData.subnets.length === 0) {
          output.push(
            'Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP',
            'Gateway of last resort is not set',
            '',
            '% No hay rutas activas. Realiza un cálculo VLSM primero para poblar la tabla.'
          );
        } else {
          output.push(
            'Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP',
            'Gateway of last resort is not set',
            ''
          );
          calculatorData.subnets.forEach((sub, idx) => {
            output.push(
              `C    ${sub.networkAddress}/${sub.cidr} is directly connected, GigabitEthernet0/${idx}`,
              `L    ${sub.suggestedGateway}/32 is directly connected, GigabitEthernet0/${idx}`
            );
          });
        }
        break;
      case 'show interfaces':
        if (!calculatorData || !calculatorData.subnets || calculatorData.subnets.length === 0) {
          output.push(
            'GigabitEthernet0/0 is administratively down, line protocol is down',
            '  Hardware is Built-in Gigabit Ethernet, address is 000c.294f.1e00 (bia 000c.294f.1e00)',
            '  No Internet address configured'
          );
        } else {
          calculatorData.subnets.forEach((sub, idx) => {
            output.push(
              `GigabitEthernet0/${idx} is up, line protocol is up`,
              `  Hardware is Gigabit Ethernet, address is 000c.294f.1e${idx.toString(16)}0`,
              `  Internet address is ${sub.suggestedGateway}/${sub.cidr}`,
              `  MTU 1500 bytes, BW 1000000 Kbit/sec, DLY 10 usec`,
              ''
            );
          });
        }
        break;
      case 'ping':
        if (args.length === 0) {
          output.push('% Comando incompleto: ping [dirección IP]');
        } else {
          const targetIp = args[0];
          output.push(
            `Type escape sequence to abort.`,
            `Sending 5, 100-byte ICMP Echos to ${targetIp}, timeout is 2 seconds:`
          );
          
          // Verify if Target IP falls within computed subnets
          let found = false;
          if (calculatorData && calculatorData.subnets) {
            const ipToLong = (ip) => ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0) >>> 0;
            try {
              const targetLong = ipToLong(targetIp);
              for (let sub of calculatorData.subnets) {
                const startLong = ipToLong(sub.usableStart);
                const endLong = ipToLong(sub.usableEnd);
                const gwLong = ipToLong(sub.suggestedGateway);
                if ((targetLong >= startLong && targetLong <= endLong) || targetLong === gwLong) {
                  found = true;
                  break;
                }
              }
            } catch (e) {}
          }

          if (found || targetIp === '127.0.0.1') {
            output.push('!!!!!', 'Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms');
          } else {
            output.push('.....', 'Success rate is 0 percent (0/5)');
          }
        }
        break;
      case 'subnet':
        if (args.length < 2) {
          output.push('% Uso: subnet [IP_base]/[CIDR] [hosts1,hosts2,...]', 'Ejemplo: subnet 192.168.1.0/24 50,20,2');
        } else {
          const [baseNet, baseMaskStr] = args[0].split('/');
          const hostSizes = args[1].split(',').map(Number);
          
          if (!baseNet || !baseMaskStr || hostSizes.some(isNaN)) {
            output.push('% Parámetros de subred inválidos.');
          } else {
            output.push(`Ejecutando VLSM exprés para ${baseNet}/${baseMaskStr}...`);
            // Run quick inline subnetting
            const ipToLongVal = (ip) => ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
            const longToIpVal = (long) => [
              (long >>> 24) & 255,
              (long >>> 16) & 255,
              (long >>> 8) & 255,
              long & 255
            ].join('.');

            try {
              const cidrVal = parseInt(baseMaskStr, 10);
              let currentIp = ipToLongVal(baseNet);
              const maxAllowedIp = currentIp + Math.pow(2, 32 - cidrVal) - 1;

              const sortedHosts = [...hostSizes].sort((a,b)=>b-a);
              
              sortedHosts.forEach((hosts, i) => {
                const totalNeeded = hosts + 2;
                let power = 2;
                let bits = 1;
                while (power < totalNeeded) { power *= 2; bits++; }
                const cidr = 32 - bits;
                
                const remainder = currentIp % power;
                if (remainder !== 0) currentIp += (power - remainder);
                
                const netAddr = currentIp;
                const broadcast = netAddr + power - 1;
                
                if (broadcast <= maxAllowedIp) {
                  output.push(`  Subred ${i+1} (${hosts} hosts): ${longToIpVal(netAddr)}/${cidr} (Gwy: ${longToIpVal(netAddr+1)}, Bcast: ${longToIpVal(broadcast)})`);
                } else {
                  output.push(`  Subred ${i+1} (${hosts} hosts): % ERROR - Desbordamiento de IP.`);
                }
                currentIp += power;
              });
            } catch (err) {
              output.push(`% Error de cálculo: ${err.message}`);
            }
          }
        }
        break;
      default:
        output.push(`% Comando inválido o no reconocido: "${command}". Escribe "help" para ayuda.`);
    }

    setHistory(prev => [...prev, ...output, '']);
    setCmdInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      executeCommand(cmdInput);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length > 0) {
        const nextIdx = historyIndex === -1 ? cmdHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(nextIdx);
        setCmdInput(cmdHistory[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const nextIdx = historyIndex + 1;
        if (nextIdx >= cmdHistory.length) {
          setHistoryIndex(-1);
          setCmdInput('');
        } else {
          setHistoryIndex(nextIdx);
          setCmdInput(cmdHistory[nextIdx]);
        }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-900/50 border border-slate-800 p-4 rounded-xl glass-panel">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            Consola de Comandos Cisco IOS
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Consola interactiva para inspección de interfaces de enrutadores y pruebas de diagnóstico.</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-amber-500 font-mono mt-2 sm:mt-0 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-lg">
          <Shield className="w-4 h-4" /> SECURE SHELL (SSH) ACTIVE
        </div>
      </div>

      {/* Fullscreen Terminal */}
      <div className="bg-[#020617] border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col h-[480px]">
        {/* Terminal Header Bar */}
        <div className="bg-slate-950 px-4 py-2 border-b border-slate-800 flex justify-between items-center text-xs text-slate-500 font-mono">
          <span>cisco-core-switch-L3.net.local</span>
          <span>SSH v2.0 • 9600 Baud</span>
        </div>

        {/* Scrollable output */}
        <div className="flex-1 p-5 font-mono text-xs text-slate-300 overflow-y-auto space-y-1.5 select-text">
          {history.map((line, idx) => (
            <div key={idx} className="whitespace-pre-wrap leading-relaxed min-h-[1em]">
              {line.startsWith('cisco-router#') ? (
                <span>
                  <span className="text-emerald-400 font-bold">cisco-router#</span> {line.replace('cisco-router#', '')}
                </span>
              ) : (
                line
              )}
            </div>
          ))}
          <div ref={consoleEndRef} />
        </div>

        {/* Console Input Row */}
        <div className="p-3 bg-slate-950 border-t border-slate-900 flex items-center gap-2 font-mono text-xs">
          <span className="text-emerald-400 font-bold shrink-0">cisco-router#</span>
          <input
            type="text"
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-slate-200 outline-none border-none caret-cyan-400"
            placeholder="Escribe un comando (ayuda con 'help')..."
            autoFocus
          />
        </div>
      </div>
    </div>
  );
}
