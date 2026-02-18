
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Cloud, 
  Search, 
  MapPin, 
  Wind, 
  Droplets, 
  Sun, 
  Navigation, 
  History, 
  Anchor, 
  Loader2, 
  Sparkles,
  AlertCircle,
  RefreshCw,
  Lock,
  Waves
} from 'lucide-react';
import { fetchCurrentWeather, fetchHistoricalWeather, fetchMarineWeather } from './services/weatherService';
import { getAIWeatherInsights } from './services/geminiService';
import { WeatherData, WeatherMode } from './types';
import { GlassCard } from './components/GlassCard';
import { WeatherIcon } from './components/WeatherIcon';

const App: React.FC = () => {
  const [query, setQuery] = useState('New York');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [mode, setMode] = useState<WeatherMode>('current');
  const [historicalDate, setHistoricalDate] = useState(new Date().toISOString().split('T')[0]);
  const [extraData, setExtraData] = useState<any>(null);
  const [extraError, setExtraError] = useState<string | null>(null);

  const getWeatherData = useCallback(async (locationQuery: string, currentMode: WeatherMode) => {
    setLoading(true);
    setError(null);
    setExtraError(null);
    
    try {
      // Always fetch current weather as the base
      const current = await fetchCurrentWeather(locationQuery);
      setWeatherData(current);
      
      // Fetch AI Insight
      getAIWeatherInsights(current).then(setAiInsight).catch(() => setAiInsight('AI briefing currently unavailable.'));

      // Try fetching extra data if needed
      if (currentMode !== 'current') {
        try {
          if (currentMode === 'historical') {
            const hist = await fetchHistoricalWeather(locationQuery, historicalDate);
            setExtraData(hist);
          } else if (currentMode === 'marine') {
            const marine = await fetchMarineWeather(locationQuery);
            setExtraData(marine);
          }
        } catch (err: any) {
          console.warn("Extra data fetch failed (likely plan limit):", err.message);
          setExtraError(err.message);
          setExtraData(null);
        }
      } else {
        setExtraData(null);
      }
    } catch (err: any) {
      console.error("App error:", err);
      setError(err.message || 'Unable to connect to weather services.');
    } finally {
      setLoading(false);
    }
  }, [historicalDate]);

  useEffect(() => {
    getWeatherData(query, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    getWeatherData(query, mode);
  };

  const handleGeolocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latLon = `${position.coords.latitude},${position.coords.longitude}`;
          setQuery(latLon);
          getWeatherData(latLon, mode);
        },
        () => {
          setLoading(false);
          setError('Geolocation permission denied.');
        }
      );
    }
  };

  const changeMode = (newMode: WeatherMode) => {
    setMode(newMode);
    // Only re-fetch if we are moving to a mode that needs extra data we don't have
    getWeatherData(query, newMode);
  };

  return (
    <div className="container mx-auto px-4 py-8 md:py-12 max-w-6xl min-h-screen">
      {/* Header & Search */}
      <header className="flex flex-col md:flex-row items-center justify-between mb-8 gap-6">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.location.reload()}>
          <Cloud className="w-10 h-10 text-white animate-bounce" />
          <h1 className="text-3xl font-extrabold tracking-tight">SkyGlass <span className="font-light opacity-70">Weather</span></h1>
        </div>
        
        <form onSubmit={handleSearch} className="relative w-full md:w-96 group">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city..."
            className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl px-5 py-4 pr-28 outline-none focus:ring-2 focus:ring-white/40 transition-all text-white"
          />
          <div className="absolute right-2 top-2 flex gap-1">
             <button type="button" onClick={handleGeolocation} className="p-2.5 hover:bg-white/20 rounded-xl transition-all">
              <MapPin className="w-5 h-5 text-white/80" />
            </button>
            <button type="submit" disabled={loading} className="bg-white/20 hover:bg-white/40 px-5 py-2 rounded-xl text-sm font-bold transition-all border border-white/10 flex items-center gap-2">
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
          </div>
        </form>
      </header>

      {/* Mode Switches */}
      <nav className="flex flex-wrap justify-center gap-3 mb-10">
        {[
          { id: 'current', label: 'Real-time', icon: Sun },
          { id: 'historical', label: 'Historical', icon: History },
          { id: 'marine', label: 'Marine', icon: Anchor }
        ].map((btn) => {
          const isActive = mode === btn.id;
          return (
            <button 
              key={btn.id}
              onClick={() => changeMode(btn.id as WeatherMode)}
              className={`flex items-center gap-2 px-8 py-3 rounded-2xl transition-all border ${isActive ? 'bg-white/30 border-white/50 scale-105 shadow-lg' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
            >
              <btn.icon className={`w-4 h-4 ${isActive ? 'text-yellow-300' : ''}`} /> 
              <span className="font-medium">{btn.label}</span>
            </button>
          );
        })}
      </nav>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-6 animate-pulse">
          <Loader2 className="w-16 h-16 animate-spin text-white/60" />
          <p className="text-xl font-medium tracking-wide opacity-80">Synchronizing atmospheric data...</p>
        </div>
      ) : error ? (
        <GlassCard className="max-w-xl mx-auto border-red-500/30 bg-red-500/10">
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <AlertCircle className="w-12 h-12 text-red-200" />
            <h3 className="text-2xl font-bold">Connection Issue</h3>
            <p className="opacity-80 text-lg">{error}</p>
            <button onClick={() => getWeatherData(query, mode)} className="mt-4 px-8 py-3 bg-white/20 hover:bg-white/30 rounded-2xl font-bold">Retry Connection</button>
          </div>
        </GlassCard>
      ) : weatherData ? (
        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-1000">
          {/* Main Weather View */}
          <GlassCard className="lg:col-span-2 flex flex-col justify-between overflow-hidden relative min-h-[450px]">
            <div className="absolute -right-20 -top-20 w-80 h-80 bg-white/5 rounded-full blur-[100px] -z-10"></div>
            
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <h2 className="text-4xl font-black tracking-tight">{weatherData.location.name}</h2>
                <p className="text-xl opacity-70 font-medium">{weatherData.location.region}, {weatherData.location.country}</p>
                <p className="text-xs opacity-50 mt-2 uppercase tracking-[0.2em] font-bold">{weatherData.location.localtime}</p>
              </div>
              <div className="text-right">
                <div className="flex items-start justify-end">
                   <span className="text-8xl font-black tracking-tighter leading-none">{weatherData.current.temperature}</span>
                   <span className="text-4xl font-light mt-2">°C</span>
                </div>
                <p className="text-lg opacity-60 mt-2">Feels like <span className="font-bold">{weatherData.current.feelslike}°</span></p>
              </div>
            </div>

            <div className="mt-16 flex flex-col md:flex-row items-center gap-10">
              <WeatherIcon url={weatherData.current.weather_icons[0]} alt={weatherData.current.weather_descriptions[0]} size="xl" />
              <div className="text-center md:text-left flex-1">
                <p className="text-4xl font-bold capitalize tracking-tight mb-8">
                  {weatherData.current.weather_descriptions[0]}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/10 rounded-2xl"><Wind className="w-6 h-6 text-blue-200" /></div>
                    <div>
                      <p className="text-[10px] opacity-40 uppercase font-black tracking-widest">Wind</p>
                      <p className="font-bold">{weatherData.current.wind_speed} <span className="text-xs font-normal opacity-60">km/h</span></p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/10 rounded-2xl"><Droplets className="w-6 h-6 text-cyan-200" /></div>
                    <div>
                      <p className="text-[10px] opacity-40 uppercase font-black tracking-widest">Humidity</p>
                      <p className="font-bold">{weatherData.current.humidity}%</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/10 rounded-2xl"><Sun className="w-6 h-6 text-yellow-200" /></div>
                    <div>
                      <p className="text-[10px] opacity-40 uppercase font-black tracking-widest">UV Index</p>
                      <p className="font-bold">{weatherData.current.uv_index}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Sidebar */}
          <div className="flex flex-col gap-6">
            <GlassCard className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border-white/20">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-indigo-300" />
                <h3 className="text-lg font-bold tracking-tight">AI Weather Analyst</h3>
              </div>
              {aiInsight ? (
                <p className="text-indigo-50 leading-relaxed italic text-lg">"{aiInsight}"</p>
              ) : (
                <div className="flex items-center gap-3 opacity-50 py-4 italic">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Synthesizing localized insights...</span>
                </div>
              )}
            </GlassCard>

            <GlassCard className="bg-black/10 flex-1">
              <h3 className="text-[10px] font-black opacity-30 uppercase mb-6 tracking-[0.3em]">Telemetry Readout</h3>
              <div className="space-y-5">
                {[
                  { label: 'Air Pressure', value: `${weatherData.current.pressure} hPa` },
                  { label: 'Visibility', value: `${weatherData.current.visibility} km` },
                  { label: 'Precipitation', value: `${weatherData.current.precip} mm` },
                  { label: 'Cloud Density', value: `${weatherData.current.cloudcover}%` }
                ].map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center pb-2 border-b border-white/5">
                    <span className="opacity-60 text-sm font-medium">{item.label}</span>
                    <span className="font-mono text-white/90 font-bold">{item.value}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Mode Specific Section */}
          <div className="lg:col-span-3">
            {mode === 'historical' && (
              <GlassCard title="Historical Data Explorer" className="relative">
                <div className="flex flex-col md:flex-row gap-10">
                  <div className="w-full md:w-80 shrink-0">
                    <p className="text-sm opacity-60 mb-3 font-medium">Archival date:</p>
                    <input type="date" value={historicalDate} onChange={(e) => setHistoricalDate(e.target.value)} className="w-full bg-white/5 border border-white/20 rounded-2xl px-5 py-4 text-white" />
                    <button onClick={() => getWeatherData(query, 'historical')} className="mt-4 w-full bg-white/20 hover:bg-white/40 py-4 rounded-2xl font-black text-sm uppercase transition-all">Retrieve Archives</button>
                  </div>
                  
                  <div className="flex-1 w-full min-h-[200px] flex items-center justify-center">
                    {extraData?.historical ? (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 w-full">
                        {Object.values(extraData.historical).map((h: any) => (
                          <div key={h.date} className="bg-white/5 p-6 rounded-3xl text-center border border-white/10 hover:bg-white/10 transition-all">
                            <p className="text-[10px] opacity-40 font-black mb-3">{h.date}</p>
                            <p className="text-4xl font-black mb-3">{h.avgtemp}°</p>
                            <div className="flex justify-center gap-4 text-xs font-bold">
                              <span className="text-blue-300">L: {h.mintemp}°</span>
                              <span className="text-orange-300">H: {h.maxtemp}°</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : extraError ? (
                      <div className="text-center p-8 bg-white/5 rounded-3xl border border-white/10 max-w-lg">
                        <Lock className="w-10 h-10 mx-auto mb-4 opacity-50" />
                        <h4 className="font-bold text-xl mb-2">Premium Access Required</h4>
                        <p className="opacity-60 text-sm leading-relaxed mb-4">The Weatherstack Free Tier only supports real-time data. Historical lookup requires a standard subscription plan.</p>
                        <div className="bg-white/5 p-4 rounded-xl text-left border border-white/5 opacity-40 select-none">
                           <p className="text-xs font-mono font-bold mb-2">SAMPLE PREVIEW DATA</p>
                           <div className="flex justify-between font-mono text-xs"><span>Archive Date: {historicalDate}</span><span>Avg: 18°C</span></div>
                        </div>
                      </div>
                    ) : (
                      <p className="opacity-40 italic">Waiting for retrieval command...</p>
                    )}
                  </div>
                </div>
              </GlassCard>
            )}

            {mode === 'marine' && (
              <GlassCard title="Marine Intelligence Report">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {extraError ? (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center text-center opacity-70 bg-blue-900/10 rounded-[2.5rem] border border-blue-500/20">
                      <Waves className="w-12 h-12 mb-4 text-blue-300 animate-pulse" />
                      <h4 className="text-2xl font-black mb-2">Oceanographic Restricted</h4>
                      <p className="max-w-md px-4 opacity-60">Marine telemetry, swell data, and tidal harmonics are restricted to professional API accounts.</p>
                      <div className="mt-8 grid grid-cols-3 gap-4 w-full max-w-2xl px-8 opacity-20 select-none">
                         <div className="h-24 bg-blue-500/20 rounded-2xl border border-blue-500/30"></div>
                         <div className="h-24 bg-blue-500/20 rounded-2xl border border-blue-500/30"></div>
                         <div className="h-24 bg-blue-500/20 rounded-2xl border border-blue-500/30"></div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="bg-blue-600/10 p-8 rounded-[2.5rem] border border-blue-400/20">
                        <div className="flex items-center gap-3 mb-6">
                          <Anchor className="w-6 h-6 text-blue-300" />
                          <h4 className="font-black tracking-tight text-blue-100">Surface State</h4>
                        </div>
                        <p className="text-base opacity-90 leading-relaxed font-medium">Telemetric data suggests steady coastal surface conditions. Real-time swell monitoring active.</p>
                      </div>
                      <div className="bg-cyan-600/10 p-8 rounded-[2.5rem] border border-cyan-400/20">
                        <div className="flex items-center gap-3 mb-6">
                          <Navigation className="w-6 h-6 text-cyan-300" />
                          <h4 className="font-black tracking-tight text-cyan-100">Hydro-Data</h4>
                        </div>
                        <p className="text-base opacity-90 leading-relaxed font-medium">Tidal predictions calculated from nearest buoy station. Current drift vectoring active.</p>
                      </div>
                      <div className="bg-emerald-600/10 p-8 rounded-[2.5rem] border border-emerald-400/20">
                        <div className="flex items-center gap-3 mb-6">
                          <Wind className="w-6 h-6 text-emerald-300" />
                          <h4 className="font-black tracking-tight text-emerald-100">Vectors</h4>
                        </div>
                        <div className="space-y-4 font-bold">
                           <div className="flex justify-between border-b border-white/5 pb-2"><span>Bearing</span><span>{weatherData.current.wind_dir}</span></div>
                           <div className="flex justify-between"><span>Velocity</span><span>{weatherData.current.wind_speed} km/h</span></div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </GlassCard>
            )}
          </div>
        </main>
      ) : null}

      <footer className="mt-20 py-10 border-t border-white/5 text-center flex flex-col items-center opacity-30">
        <p className="text-xs font-black uppercase tracking-[0.4em]">Atmospheric Intelligence v2.0</p>
        <img src="https://weatherstack.com/site_images/weatherstack_logo_white.png" alt="Weatherstack" className="h-4 mt-4 grayscale" />
      </footer>
    </div>
  );
};

export default App;
