import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MobileMenu from './components/MobileMenu';
import Dashboard from './pages/Dashboard'; // IMPORT FILE BARU KAMU DI SINI

// Halaman sisa lainnya (Bisa kamu pisah ke folder pages juga nanti jika sudah ada isinya)
const PidTuningPage = () => <div className="text-slate-700"><h3 className="text-lg font-bold mb-2">Parameter PID</h3><p className="text-sm font-medium text-slate-500">Konfigurasi nilai Kp, Ki, dan Kd...</p></div>;
const ReportPage = () => <div className="text-slate-700"><h3 className="text-lg font-bold mb-2">Laporan Telemetri</h3><p className="text-sm font-medium text-slate-500">Riwayat log data sistem...</p></div>;
const SettingPage = () => <div className="text-slate-700"><h3 className="text-lg font-bold mb-2">Pengaturan Hardware</h3><p className="text-sm font-medium text-slate-500">Konfigurasi ESP32...</p></div>;

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': 
        return <Dashboard />; // Menggunakan komponen bersih dari file eksternal
      case 'pid': 
        return <PidTuningPage />;
      case 'report': 
        return <ReportPage />;
      case 'setting': 
        return <SettingPage />;
      default: 
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans antialiased overflow-x-hidden">
      <Header 
        pageTitle={activePage} 
        isLoggedIn={isLoggedIn} 
        setIsLoggedIn={setIsLoggedIn} 
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <MobileMenu 
        activePage={activePage}
        setActivePage={setActivePage}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      <div className="flex flex-1 w-full relative">
        <Sidebar activePage={activePage} setActivePage={setActivePage} />

        {/* KONTEN UTAMA: Ditambahkan min-w-0 dan overflow-hidden sebagai benteng luar */}
        <main className="flex-1 w-full md:ml-64 p-4 md:p-6 pt-24 md:pt-28 min-h-[calc(100vh-5rem)] min-w-0 overflow-hidden transition-all duration-300">
          <div className="bg-white border border-slate-200/60 rounded-[1.5rem] md:rounded-[2rem] p-5 md:p-8 min-h-full shadow-md min-w-0 overflow-hidden">
            {renderPage()}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;