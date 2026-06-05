import React from 'react';
import { PieChart, LineChart, ShieldAlert, Wrench, Fan } from 'lucide-react';

const MobileMenu = ({ activePage, setActivePage, isSidebarOpen, setIsSidebarOpen }) => {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: PieChart },
    { id: 'pid', name: 'PID Tuning', icon: LineChart },
    { id: 'report', name: 'Report', icon: ShieldAlert },
    { id: 'setting', name: 'Setting', icon: Wrench },
  ];

  return (
    <div className={`fixed inset-0 z-50 md:hidden flex ${isSidebarOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      
      {/* ANIMASI BACKDROP: Efek hitam transparan memudar (fade) */}
      <div 
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
          isSidebarOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      {/* SLIDE TRANSITION: Boks menu bergeser mulus dari kiri ke kanan */}
      <div 
        className={`relative w-64 bg-white h-screen shadow-2xl flex flex-col justify-between p-6 rounded-r-[2rem] z-50 transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Logo Teratas */}
          <div className="pt-4 pb-4 mb-4 border-b border-slate-100 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl text-white">
              <Fan size={18} className="animate-spin [animation-duration:8s]" />
            </div>
            <div>
              <h1 className="font-extrabold text-xs tracking-wider uppercase bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
                Integrated Fan
              </h1>
              <p className="text-[8px] text-slate-400 font-mono font-bold">ESP32 • PID CONTROL</p>
            </div>
          </div>

          <div className="pt-2 mb-4 px-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Menu Utama</p>
          </div>

          {/* Navigasi Link Menu */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activePage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActivePage(item.id);
                    setIsSidebarOpen(false);
                  }}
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

        {/* Footer Info */}
        <div className="pt-4 border-t border-slate-100 px-2 flex flex-col gap-0.5 mb-2">
          <p className="text-[10px] text-slate-400 font-medium">Instrumentation System - EL1</p>
          <p className="text-[9px] text-slate-400 font-mono">© Group II</p>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;