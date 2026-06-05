import React, { useState, useEffect } from 'react';
import { Thermometer, Gauge, Activity } from 'lucide-react';
import { db } from '../firebase'; // Memanggil koneksi database dari file firebase.js
import { ref, onValue } from 'firebase/database';

const Dashboard = () => {
  // State untuk menyimpan data real-time saat ini (Current Cards)
  const [currentData, setCurrentData] = useState({
    temperature: 0,
    rpm: 0,
    pwmPercent: 0
  });

  // State Riwayat Grafik: Diisi langsung dengan 10 data awal (waktu sekarang) agar sumbu-X langsung terisi rapi
  const [historyData, setHistoryData] = useState(
    Array.from({ length: 10 }, (_, i) => ({
      temperature: 30,
      rpm: 0,
      pwmPercent: 0,
      deviceTime: Date.now() - (10 - i) * 2000 // Jeda mundur 2 detik antar titik
    }))
  );

  // State untuk melacak waktu server terakhir data telemetri diterima
  const [lastSeen, setLastSeen] = useState(Date.now());

  // State internal web untuk memicu re-render deteksi online/offline setiap detik
  const [now, setNow] = useState(Date.now());

  // State untuk melacak indeks titik mana yang sedang di-hover oleh kursor operator
  const [hoveredTempIndex, setHoveredTempIndex] = useState(null);
  const [hoveredRpmIndex, setHoveredRpmIndex] = useState(null);

  useEffect(() => {
    // Timer interval untuk memperbarui waktu lokal sekarang setiap 1 detik
    const clockInterval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    // 1. Mendengarkan data terbaru di path "/SmartCoolingPID/current"
    const currentRef = ref(db, 'SmartCoolingPID/current');
    const unsubscribeCurrent = onValue(currentRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const temp = data.temperature !== undefined ? Number(data.temperature) : 0;
        const speed = data.rpm !== undefined ? Number(data.rpm) : 0;
        const pwm = data.pwmPercent !== undefined ? Number(data.pwmPercent) : 0;

        setCurrentData({
          temperature: temp,
          rpm: speed,
          pwmPercent: pwm
        });

        setLastSeen(Date.now());

        // Masukkan data baru ke dalam antrean grafik (Maksimal 10 data terupdate)
        setHistoryData((prevHistory) => {
          const newDataPoint = {
            temperature: temp,
            rpm: speed,
            pwmPercent: pwm,
            deviceTime: Date.now() // Jam lokal device murni
          };

          const updatedHistory = [...prevHistory, newDataPoint];
          return updatedHistory.slice(-10); // Ambil 10 data paling baru
        });
      }
    });

    return () => {
      clearInterval(clockInterval);
      unsubscribeCurrent();
    };
  }, []);

  // Logika penentu status koneksi node (Toleransi batas: 10 detik)
  const isOnline = Math.floor((now - lastSeen) / 1000) < 10;

  // Cek apakah layar saat ini berukuran mobile (di bawah breakpoint lg: 1024px)
  const isMobile = typeof window !== 'undefined' ? window.innerWidth < 1024 : true;

  // LOGIKA BARU: Potong data menjadi 5 entri terakhir hanya jika diakses dari Mobile
  const activeChartData = isMobile ? historyData.slice(-5) : historyData;

  // SYSTEM SAFETY GUARD: Fungsi pemformat waktu yang 100% mustahil memunculkan NaN
  const formatTimeLabel = (timestamp) => {
    let date = new Date(); // Default jika terjadi error, pakai waktu detik ini juga
    
    if (timestamp) {
      const parsedTime = Number(timestamp);
      // Jika hasil parsing angka valid dan bukan nol, gunakan waktu tersebut
      if (!isNaN(parsedTime) && parsedTime > 0) {
        date = new Date(parsedTime);
      }
    }

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  // Fungsi pembantu untuk mengonversi nilai array data menjadi koordinat titik SVG (X, Y)
  const generatePathData = (key, maxVal) => {
    if (!activeChartData || activeChartData.length === 0) return "M 0 150 L 300 150";
    
    const totalPoints = activeChartData.length;
    const stepX = totalPoints > 1 ? 300 / (totalPoints - 1) : 300;

    return activeChartData.map((item, index) => {
      const x = index * stepX;
      const y = 150 - (((item[key] || 0) / maxVal) * 150);
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  // Fungsi pembantu untuk membuat path area background gradasi di bawah garis grafik
  const generateAreaPathData = (key, maxVal) => {
    const linePath = generatePathData(key, maxVal);
    if (!activeChartData || activeChartData.length === 0) return "M 0 150 L 300 150 Z";
    
    const totalPoints = activeChartData.length;
    const stepX = totalPoints > 1 ? 300 / (totalPoints - 1) : 300;
    const lastX = (totalPoints - 1) * stepX;
    return `${linePath} L ${lastX} 150 L 0 150 Z`;
  };

  return (
    <div className="max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 custom-scrollbar min-w-0 pb-12">
      
      {/* Header Internal */}
      <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-3">
        <Activity className={`transition-colors duration-500 ${isOnline ? 'text-emerald-500 animate-pulse' : 'text-orange-400'}`} size={20} />
        <div>
          <h3 className="text-base font-bold text-slate-800">Telemetry Control System Fan</h3>
          <p className="text-[11px] text-slate-400 font-medium">Real-time Data ESP32 & Transmission</p>
        </div>
      </div>

      {/* STRUKTUR GRID PARENT UTAMA */}
      <div 
        className="grid grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))] gap-4 lg:gap-6 min-w-0"
        style={isMobile ? {
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gridTemplateRows: '120px auto auto',
          gridColumnGap: '0px',
          gridRowGap: '20px'
        } : {}}
      >
        
        {/* ================= CARD TEMPERATURE ================= */}
        <div 
          className={`rounded-2xl p-4 lg:p-5 text-white shadow-md flex flex-col justify-between min-w-0 overflow-hidden transition-all duration-500
            lg:col-span-1 lg:order-2
            ${isOnline 
              ? 'bg-gradient-to-br from-orange-500 to-amber-500' 
              : 'bg-gradient-to-br from-slate-500 to-slate-600 grayscale-[30%]'
            }`}
          style={isMobile ? { gridArea: '1 / 1 / 2 / 3' } : {}}
        >
          <div className="flex justify-between items-center">
            <span className="text-[9px] lg:text-[10px] uppercase font-bold tracking-widest text-orange-100">Temp Sensor</span>
            <div className="p-1.5 bg-white/20 rounded-lg text-white">
              <Thermometer size={14} />
            </div>
          </div>
          <div className="my-auto py-0.5">
            <h1 className="text-xl lg:text-4xl font-black font-mono tracking-tight flex items-start">
              {currentData.temperature.toFixed(1)}<span className="text-[10px] lg:text-lg font-bold mt-0.5">°C</span>
            </h1>
            <p className="text-[8px] lg:text-[10px] text-orange-100 font-medium opacity-90">
              {!isOnline ? 'Offline' : (currentData.temperature > 40 ? 'Hot (PID)' : 'Normal')}
            </p>
          </div>
          <div className="pt-1 border-t border-white/20 text-[8px] lg:text-[9px] font-mono text-orange-50/80">
            Setpoint: 30.0°C
          </div>
        </div>

        {/* ================= CARD RPM KIPAS ================= */}
        <div 
          className="bg-white border border-slate-200 rounded-2xl p-4 lg:p-5 text-slate-800 shadow-sm flex flex-col justify-between min-w-0 overflow-hidden
            lg:col-span-1 lg:order-4"
          style={isMobile ? { gridArea: '1 / 3 / 2 / 5' } : {}}
        >
          <div className="flex justify-between items-center">
            <span className="text-[9px] lg:text-[10px] uppercase font-bold tracking-widest text-slate-400">Hall Sensor</span>
            <div className={`p-1.5 border rounded-lg transition-colors duration-500 
              ${isOnline 
                ? 'bg-amber-50 border-amber-100 text-amber-500' 
                : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <Gauge size={14} />
            </div>
          </div>
          <div className="my-auto py-0.5">
            <h1 className="text-xl lg:text-4xl font-black font-mono tracking-tight text-slate-800 flex items-baseline">
              {isOnline ? currentData.rpm : 0}<span className="text-[8px] lg:text-xs font-bold text-slate-400 ml-0.5">RPM</span>
            </h1>
            <p className={`text-[8px] lg:text-[10px] font-bold transition-colors duration-500
              ${isOnline ? 'text-emerald-600' : 'text-slate-400'}`}
            >
              {isOnline ? `Output PWM: ${currentData.pwmPercent}%` : 'Offline'}
            </p>
          </div>
          <div className="pt-1 border-t border-slate-100 text-[8px] lg:text-[9px] font-mono text-slate-400">
            Max: 15k RPM
          </div>
        </div>

        {/* ================= GRAFIK TEMPERATURE VS TIME ================= */}
        <div 
          className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4 shadow-sm flex flex-col justify-between min-w-0 relative
            lg:col-span-3 lg:order-1 lg:p-5 lg:min-h-[22rem]"
          style={isMobile ? { gridArea: '2 / 1 / 3 / 5' } : {}}
        >
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-[10px] lg:text-xs font-bold uppercase tracking-wider text-slate-500">Temp vs Time</h4>
            <span className={`text-[9px] lg:text-[10px] font-bold px-2 py-0.5 rounded-full font-mono transition-all duration-500 tracking-wide
              ${isOnline ? 'bg-emerald-100 text-emerald-600 font-semibold' : 'bg-orange-100/60 text-orange-400 font-medium'}`}
            >
              Live Node
            </span>
          </div>
          
          <div className="flex-1 flex items-stretch h-52 lg:h-56 w-full min-w-0 relative pb-8">
            <div className="w-10 lg:w-16 flex flex-col justify-between text-[8px] lg:text-[9px] text-slate-400 font-mono text-right pr-1.5 select-none py-0.5 whitespace-nowrap">
              <div>100°C</div><div>75°C</div><div>50°C</div><div>25°C</div><div>0°C</div>
            </div>

            <div className="flex-1 h-full border-b border-l border-slate-300/70 relative min-w-0">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-40">
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div></div>
              </div>

              {/* HOVER TOOLTIP */}
              {hoveredTempIndex !== null && activeChartData[hoveredTempIndex] && (
                <div 
                  className="absolute bg-slate-800 text-white text-[9px] font-mono p-1.5 rounded shadow-md z-30 pointer-events-none border border-slate-700"
                  style={{
                    left: `${(hoveredTempIndex * (300 / (activeChartData.length - 1 || 1))) / 300 * 100}%`,
                    top: `${(150 - ((activeChartData[hoveredTempIndex].temperature || 0) / 100) * 150) / 150 * 100 - 18}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  {activeChartData[hoveredTempIndex].temperature.toFixed(1)}°C
                </div>
              )}

              <svg className="w-full h-full text-orange-500 z-10 block relative" viewBox="0 0 300 150" preserveAspectRatio="none" width="100%" height="100%">
                <defs>
                  <clipPath id="clip-suhu" clipPathUnits="objectBoundingBox">
                    <rect x="0" y="0" width="1" height="1" />
                  </clipPath>
                  <linearGradient id="orange-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="currentColor" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <g clipPath="url(#clip-suhu)">
                  <path
                    d={generatePathData('temperature', 100)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={generateAreaPathData('temperature', 100)}
                    fill="url(#orange-gradient)"
                    opacity="0.15"
                  />
                </g>

                {/* SINKRONISASI TITIK BULATAN KOORDINAT */}
                {activeChartData.map((item, index) => {
                  const stepX = 300 / (activeChartData.length - 1 || 1);
                  const cx = index * stepX;
                  const cy = 150 - (((item.temperature || 0) / 100) * 150);
                  return (
                    <circle
                      key={index}
                      cx={cx}
                      cy={cy}
                      r={hoveredTempIndex === index ? "5" : "3"}
                      className="fill-orange-500 stroke-white cursor-pointer transition-all duration-150"
                      strokeWidth={hoveredTempIndex === index ? "2" : "1"}
                      onMouseEnter={() => setHoveredTempIndex(index)}
                      onMouseLeave={() => setHoveredTempIndex(null)}
                    />
                  );
                })}
              </svg>
              
              {/* SUMBU X SINKRON */}
              <div className="absolute -bottom-5 left-0 right-0 h-4 pointer-events-none select-none">
                {activeChartData.map((item, index) => {
                  const percentLeft = (index * (300 / (activeChartData.length - 1 || 1))) / 300 * 100;
                  return (
                    <span 
                      key={index}
                      className="absolute text-[6.5px] lg:text-[8px] text-slate-400 font-mono font-medium whitespace-nowrap transition-all duration-300"
                      style={{ 
                        left: `${percentLeft}%`, 
                        transform: 'translateX(-50%)' 
                      }}
                    >
                      {formatTimeLabel(item.deviceTime)}
                    </span>
                  );
                })}
              </div>

            </div>
          </div>
        </div>

        {/* ================= GRAFIK RPM VS TIME ================= */}
        <div 
          className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4 shadow-sm flex flex-col justify-between min-w-0 relative
            lg:col-span-3 lg:order-3 lg:p-5 lg:min-h-[22rem]"
          style={isMobile ? { gridArea: '3 / 1 / 4 / 5' } : {}}
        >
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-[10px] lg:text-xs font-bold uppercase tracking-wider text-slate-500">RPM vs Time</h4>
            <span className={`text-[9px] lg:text-[10px] font-bold px-2 py-0.5 rounded-full font-mono transition-all duration-500 tracking-wide
              ${isOnline ? 'bg-emerald-100 text-emerald-600 font-semibold' : 'bg-orange-100/60 text-orange-400 font-medium'}`}
            >
              Live Node
            </span>
          </div>
          
          <div className="flex-1 flex items-stretch h-52 lg:h-56 w-full min-w-0 relative pb-6">
            <div className="w-10 lg:w-16 flex flex-col justify-between text-[8px] lg:text-[9px] text-slate-400 font-mono text-right pr-1.5 select-none py-0.5 whitespace-nowrap">
              <div>15k RPM</div><div>11.2k RPM</div><div>7.5k RPM</div><div>3.7k RPM</div><div>0 RPM</div>
            </div>

            <div className="flex-1 h-full border-b border-l border-slate-300/70 relative min-w-0">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-40">
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div className="w-full border-t border-dashed border-slate-200"></div>
                <div></div>
              </div>

              {/* HOVER TOOLTIP */}
              {hoveredRpmIndex !== null && activeChartData[hoveredRpmIndex] && (
                <div 
                  className="absolute bg-slate-800 text-white text-[9px] font-mono p-1.5 rounded shadow-md z-30 pointer-events-none border border-slate-700"
                  style={{
                    left: `${(hoveredRpmIndex * (300 / (activeChartData.length - 1 || 1))) / 300 * 100}%`,
                    top: `${(150 - ((activeChartData[hoveredRpmIndex].rpm || 0) / 15000) * 150) / 150 * 100 - 18}%`,
                    transform: 'translateX(-50%)',
                  }}
                >
                  {activeChartData[hoveredRpmIndex].rpm} RPM
                </div>
              )}

              <svg className="w-full h-full text-amber-500 z-10 block relative" viewBox="0 0 300 150" preserveAspectRatio="none" width="100%" height="100%">
                <defs>
                  <clipPath id="clip-rpm" clipPathUnits="objectBoundingBox">
                    <rect x="0" y="0" width="1" height="1" />
                  </clipPath>
                  <linearGradient id="amber-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <g clipPath="url(#clip-rpm)">
                  <path
                    d={generatePathData('rpm', 15000)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={generateAreaPathData('rpm', 15000)}
                    fill="url(#amber-gradient)"
                  />
                </g>

                {/* SINKRONISASI TITIK BULATAN KOORDINAT */}
                {activeChartData.map((item, index) => {
                  const stepX = 300 / (activeChartData.length - 1 || 1);
                  const cx = index * stepX;
                  const cy = 150 - (((item.rpm || 0) / 15000) * 150);
                  return (
                    <circle
                      key={index}
                      cx={cx}
                      cy={cy}
                      r={hoveredRpmIndex === index ? "5" : "3"}
                      className="fill-amber-500 stroke-white cursor-pointer transition-all duration-150"
                      strokeWidth={hoveredRpmIndex === index ? "2" : "1"}
                      onMouseEnter={() => setHoveredRpmIndex(index)}
                      onMouseLeave={() => setHoveredRpmIndex(null)}
                    />
                  );
                })}
              </svg>

              {/* SUMBU X SINKRON */}
              <div className="absolute -bottom-5 left-0 right-0 h-4 pointer-events-none select-none">
                {activeChartData.map((item, index) => {
                  const percentLeft = (index * (300 / (activeChartData.length - 1 || 1))) / 300 * 100;
                  return (
                    <span 
                      key={index}
                      className="absolute text-[6.5px] lg:text-[8px] text-slate-400 font-mono font-medium whitespace-nowrap transition-all duration-300"
                      style={{ 
                        left: `${percentLeft}%`, 
                        transform: 'translateX(-50%)' 
                      }}
                    >
                      {formatTimeLabel(item.deviceTime)}
                    </span>
                  );
                })}
              </div>

            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Dashboard;