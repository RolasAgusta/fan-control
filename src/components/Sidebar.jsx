import React from 'react';
import { PieChart, LineChart, ShieldAlert, Wrench } from 'lucide-react';

const Sidebar = ({ activePage, setActivePage }) => {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: PieChart },
    { id: 'pid', name: 'PID Tuning', icon: LineChart },
    { id: 'report', name: 'Report', icon: ShieldAlert },
    { id: 'setting', name: 'Setting', icon: Wrench },
  ];

  return (
    <div className="fixed top-[4rem] left-0 h-[calc(100vh-4rem)] w-64 bg-white text-slate-800 rounded-br-[2rem] p-6 shadow-xl border-r border-b border-slate-200/60 hidden md:flex flex-col justify-between z-40">
      <div>
        <div className="pt-8 mb-6 px-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Menu Utama</p>
        </div>

        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activePage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold shadow-md'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <IconComponent size={18} className={isActive ? 'text-white' : 'text-slate-400'} />
                {item.name}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-100 px-2 flex flex-col gap-0.5 mb-2">
        <p className="text-[10px] text-slate-400 font-medium">Instrumentation System - EL1</p>
        <p className="text-[9px] text-slate-400 font-mono">© Group II</p>
      </div>
    </div>
  );
};

export default Sidebar;