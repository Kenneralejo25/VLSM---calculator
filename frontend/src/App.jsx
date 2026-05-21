import React, { useState, useEffect } from 'react';
import { Network, LayoutDashboard, Calculator, Network as NetIcon, Terminal, History, GraduationCap, Github, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Dashboard from './components/Dashboard';
import VLSMCalculator from './components/VLSMCalculator';
import NetworkBuilder from './components/NetworkBuilder';
import CiscoCLI from './components/CiscoCLI';
import HistoryView from './components/HistoryView';
import Education from './components/Education';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [history, setHistory] = useState([]);
  const [calculatorData, setCalculatorData] = useState({
    baseIp: '192.168.1.0',
    baseCidr: 24,
    subnets: [
      { id: '1', name: 'LAN Ventas', hosts: 60 },
      { id: '2', name: 'LAN R&D', hosts: 25 },
      { id: '3', name: 'LAN Admin', hosts: 10 },
      { id: '4', name: 'Enlace WAN', hosts: 2 }
    ]
  });

  // Fetch history from backend
  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/history');
      const data = await response.json();
      if (data.success) {
        setHistory(data.history);
      }
    } catch (err) {
      console.warn('Backend history unreachable, using local memory history.', err);
    }
  };

  const clearHistory = async () => {
    try {
      const response = await fetch('/api/history', { method: 'DELETE' });
      const data = await response.json();
      if (data.success) {
        setHistory([]);
      }
    } catch (err) {
      console.warn('Failed to clear history on backend.', err);
      setHistory([]);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const menuItems = [
    { id: 'dashboard', name: 'Panel de Control', icon: LayoutDashboard },
    { id: 'vlsm', name: 'Calculadora VLSM', icon: Calculator },
    { id: 'builder', name: 'Constructor Redes', icon: NetIcon },
    { id: 'cli', name: 'Consola Cisco CLI', icon: Terminal },
    { id: 'history', name: 'Historial', icon: History, badge: history.length > 0 ? history.length : null },
    { id: 'education', name: 'Academia Redes', icon: GraduationCap },
  ];

  return (
    <div className="flex h-screen bg-[#030712] overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className={`bg-[#090d16] border-r border-slate-800/80 transition-all duration-300 flex flex-col z-30 shrink-0 ${
        sidebarOpen ? 'w-64' : 'w-20'
      }`}>
        {/* Sidebar Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-lg bg-cyan-950 flex items-center justify-center text-cyan-400 border border-cyan-800/40 shrink-0">
              <Network className="w-5 h-5 animate-pulse" />
            </div>
            {sidebarOpen && (
              <div className="leading-none">
                <span className="font-bold text-slate-100 text-sm tracking-wide block">NetSim VLSM</span>
                <span className="text-[10px] font-bold text-cyan-500 tracking-widest uppercase">Cisco Suite</span>
              </div>
            )}
          </div>
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-500 hover:text-slate-300 p-1.5 hover:bg-slate-900 rounded-lg transition-all"
          >
            {sidebarOpen ? <PanelLeftClose className="w-4.5 h-4.5" /> : <PanelLeftOpen className="w-4.5 h-4.5" />}
          </button>
        </div>

        {/* Sidebar Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all group ${
                  isActive 
                    ? 'bg-cyan-950/80 border border-cyan-900/50 text-cyan-400' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-300'}`} />
                  {sidebarOpen && <span>{item.name}</span>}
                </div>
                {sidebarOpen && item.badge && (
                  <span className="bg-cyan-900/60 text-cyan-400 border border-cyan-800/50 rounded-full px-2 py-0.5 text-[9px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Details */}
        <div className="p-4 border-t border-slate-800/80 text-[10px] text-slate-500 font-mono text-center flex flex-col gap-1">
          {sidebarOpen ? (
            <>
              <p>v1.2.0 • Linux Cloud Deployable</p>
              <a href="https://github.com" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 hover:text-slate-300 transition-colors mt-1 font-sans">
                <Github className="w-3.5 h-3.5" /> AWS Setup
              </a>
            </>
          ) : (
            <div className="flex justify-center text-slate-400">
              <Network className="w-4 h-4" />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Workspace Container */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#030712]">
        {/* Top Header Bar */}
        <header className="h-16 bg-[#060a12] border-b border-slate-800/80 flex items-center justify-between px-6 z-20 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-semibold font-mono">WORKSPACE /</span>
            <span className="text-xs text-slate-300 font-bold uppercase tracking-wider">
              {menuItems.find(m => m.id === activeTab)?.name}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-slate-500">EC2 HOST: AWS_FREE_TIER_LINUX</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
        </header>

        {/* Main Scrolling Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto h-full">
            {activeTab === 'dashboard' && (
              <Dashboard 
                setActiveTab={setActiveTab} 
                history={history} 
                setCalculatorData={setCalculatorData} 
              />
            )}
            {activeTab === 'vlsm' && (
              <VLSMCalculator 
                data={calculatorData} 
                setData={setCalculatorData} 
                history={history}
                refreshHistory={fetchHistory} 
              />
            )}
            {activeTab === 'builder' && (
              <NetworkBuilder 
                calculatorData={calculatorData} 
              />
            )}
            {activeTab === 'cli' && (
              <CiscoCLI 
                calculatorData={calculatorData} 
              />
            )}
            {activeTab === 'history' && (
              <HistoryView 
                history={history} 
                clearHistory={clearHistory} 
                setActiveTab={setActiveTab} 
                setCalculatorData={setCalculatorData} 
              />
            )}
            {activeTab === 'education' && (
              <Education />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
