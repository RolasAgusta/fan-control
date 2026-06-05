import React from 'react';
import { Bell, LogIn, LogOut, Fan } from 'lucide-react';

const Header = ({ pageTitle, isLoggedIn, setIsLoggedIn, isSidebarOpen, setIsSidebarOpen }) => {
  
  const renderBreadcrumb = () => {
    if (pageTitle === 'pid') return 'PID';
    return pageTitle.charAt(0).toUpperCase() + pageTitle.slice(1);
  };

  const renderTitle = () => {
    if (pageTitle === 'pid') return 'PID Tuning';
    return pageTitle.charAt(0).toUpperCase() + pageTitle.slice(1);
  };

  return (
    <header className="fixed top-0 left-0 w-full h-[5rem] bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 px-4 md:px-8 flex items-center justify-between shadow-lg z-50 rounded-b-[1.5rem] border-b border-orange-600/20">
      <div className="flex items-center gap-3 md:gap-6">
        
        {/* Tombol Burger Animasi Pemicu State */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="flex flex-col justify-center items-center w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 md:hidden z-50 transition-all"
        >
          <div className="relative w-5 h-4 flex flex-col justify-between">
            <span className={`w-full h-[2px] bg-white rounded-lg transform transition-all duration-300 origin-left ${isSidebarOpen ? 'rotate-45 translate-x-[2px] -translate-y-[1px]' : ''}`} />
            <span className={`w-full h-[2px] bg-white rounded-lg transition-all duration-300 ${isSidebarOpen ? 'opacity-0 scale-0' : ''}`} />
            <span className={`w-full h-[2px] bg-white rounded-lg transform transition-all duration-300 origin-left ${isSidebarOpen ? '-rotate-45 translate-x-[2px] translate-y-[1px]' : ''}`} />
          </div>
        </button>

        {/* Logo Brand (Desktop Only) */}
        <div className="hidden md:flex items-center gap-3 border-r border-white/20 pr-6">
          <div className="p-2 bg-white rounded-xl text-orange-600 shadow-sm animate-spin [animation-duration:4s]">
            <Fan size={20} />
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-wider uppercase text-white">
              Integrated Control Fan
            </h1>
            <p className="text-[9px] text-orange-100 font-bold font-mono tracking-tight">ESP32 • PID SYSTEM</p>
          </div>
        </div>

        {/* Breadcrumb Info */}
        <div className="flex flex-col justify-center pl-1 md:pl-0">
          <div className="flex items-center gap-1.5 text-[10px] text-orange-100 font-medium">
            <span>Pages</span>
            <span>/</span>
            <span className="text-white font-semibold">{renderBreadcrumb()}</span>
          </div>
          <h2 className="text-sm md:text-base font-bold text-white leading-tight mt-0.5">
            {renderTitle()}
          </h2>
        </div>
      </div>

      {/* Sisi Kanan: Notifikasi & Profil */}
      <div className="flex items-center gap-2 md:gap-4">
        <button className="relative p-2 text-orange-100 hover:text-white hover:bg-white/10 rounded-xl transition-all">
          <Bell size={18} />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-white rounded-full ring-2 ring-orange-500"></span>
        </button>

        <div className="h-5 w-[1px] bg-white/20 mx-0.5 md:mx-1"></div>

        {isLoggedIn ? (
          <div className="flex items-center gap-2 md:gap-3">
            <div className="text-right hidden sm:block">
              <h4 className="text-xs font-bold text-white tracking-wide">Admin</h4>
              <p className="text-[9px] text-orange-100 font-mono">ID: EL-23113</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-orange-600 font-bold text-xs shadow-sm">
              EL
            </div>
            <button onClick={() => setIsLoggedIn(false)} className="p-1.5 text-orange-100 hover:text-white rounded-lg">
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button onClick={() => setIsLoggedIn(true)} className="flex items-center gap-1.5 px-3 md:px-4 py-2 bg-white text-orange-600 text-[10px] font-bold uppercase tracking-wider rounded-xl shadow-md">
            <LogIn size={12} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;