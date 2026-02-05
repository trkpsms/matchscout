import React, { useState, useEffect } from 'react';
import { Search, Trophy, Target, Zap, Activity, ChevronRight, AlertCircle, Loader2, Star, TrendingUp, ShieldCheck } from 'lucide-react';

// Tarayıcı ortamında 'process' hatasını önlemek için güvenli anahtar kontrolü
const getApiKey = (keyName: string) => {
  try {
    // @ts-ignore
    return typeof process !== 'undefined' ? process.env[keyName] || "" : "";
  } catch (e) {
    return "";
  }
};

const geminiApiKey = getApiKey("NEXT_PUBLIC_GEMINI_API_KEY");
const rapidApiKey = getApiKey("NEXT_PUBLIC_RAPIDAPI_KEY");

export default function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [playerData, setPlayerData] = useState<any>(null);
  const [analysis, setAnalysis] = useState("");
  const [error, setError] = useState<string | null>(null);

  // RapidAPI - Oyuncu Arama ve İstatistikler
  const fetchFromRapidAPI = async (name: string) => {
    if (!rapidApiKey) {
      console.error("RapidAPI anahtarı eksik.");
      return null;
    }
    try {
      const response = await fetch(`https://api-football-v1.p.rapidapi.com/v3/players?search=${name}`, {
        method: 'GET',
        headers: {
          'x-rapidapi-key': rapidApiKey,
          'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
        }
      });
      const result = await response.json();
      return result.response?.[0] || null;
    } catch (err) {
      console.error("RapidAPI Hatası:", err);
      return null;
    }
  };

  // Gemini - Taktiksel Analiz
  const generateAIAnalysis = async (stats: any) => {
    if (!geminiApiKey) {
      return "Gemini API anahtarı yapılandırılmamış. Lütfen Vercel ayarlarını kontrol edin.";
    }
    try {
      const prompt = `
        Aşağıdaki futbolcu istatistiklerini bir profesyonel scout gibi analiz et ve 3 kısa paragrafta özetle:
        İsim: ${stats.player.name}
        Yaş: ${stats.player.age}
        Takım: ${stats.statistics[0].team.name}
        Lig: ${stats.statistics[0].league.name}
        Pozisyon: ${stats.statistics[0].games.position}
        Rating: ${stats.statistics[0].games.rating}
        Gol/Asist: ${stats.statistics[0].goals.total || 0} / ${stats.statistics[0].goals.assists || 0}
      `;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${geminiApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error.message);
      }

      return data.candidates?.[0]?.content?.parts?.[0]?.text || "Analiz üretilemedi.";
    } catch (err: any) {
      console.error("Gemini Hatası:", err);
      return `AI analizi sırasında bir hata oluştu: ${err.message}`;
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;

    setLoading(true);
    setError(null);
    setAnalysis("");

    // 1. Gerçek veriyi getir
    const rawData = await fetchFromRapidAPI(searchQuery);
    
    if (rawData) {
      setPlayerData(rawData);
      // 2. Yapay zeka yorumunu al
      const aiResponse = await generateAIAnalysis(rawData);
      setAnalysis(aiResponse);
    } else {
      setError("Oyuncu bulunamadı veya API bağlantısı sağlanamadı.");
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0b0f1a] text-slate-200 font-sans selection:bg-green-500/30">
      {/* Navigasyon */}
      <nav className="border-b border-white/5 bg-black/20 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 group cursor-pointer">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center rotate-3 group-hover:rotate-0 transition-transform">
              <Target className="w-5 h-5 text-black" />
            </div>
            <span className="text-xl font-black tracking-tight text-white uppercase">MatchScout<span className="text-green-500">.AI</span></span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium opacity-60">
            <a href="#" className="hover:text-green-500 transition-colors">Dashboard</a>
            <a href="#" className="hover:text-green-500 transition-colors">Scouting Raporu</a>
            <a href="#" className="hover:text-green-500 transition-colors">Piyasa Değeri</a>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Arama Bölümü */}
        <div className="relative mb-16">
          <div className="absolute inset-0 bg-green-500/10 blur-[120px] rounded-full -z-10"></div>
          <div className="text-center mb-10">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">Global Yetenek Keşfi</h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Gerçek zamanlı istatistikleri yapay zeka ile birleştirin. Oyuncu adını yazın ve profesyonel scouting raporunuzu anında alın.
            </p>
          </div>

          <form onSubmit={handleSearch} className="max-w-3xl mx-auto relative group">
            <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
              <Search className="w-6 h-6 text-slate-500 group-focus-within:text-green-500 transition-colors" />
            </div>
            <input 
              type="text" 
              placeholder="Oyuncu ara (örn: Arda Güler, Haaland...)"
              className="w-full bg-white/5 border-2 border-white/10 rounded-2xl py-5 pl-16 pr-32 text-xl focus:outline-none focus:border-green-500/50 focus:bg-white/10 transition-all placeholder:text-slate-600 text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button 
              type="submit"
              disabled={loading}
              className="absolute right-3 top-3 bottom-3 bg-green-500 hover:bg-green-400 text-black px-8 rounded-xl font-bold flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Analiz Et"}
            </button>
          </form>
        </div>

        {/* Sonuç Alanı */}
        {error && (
          <div className="max-w-3xl mx-auto bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5" /> {error}
          </div>
        )}

        {playerData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Oyuncu Profil Kartı */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-sm">
                <div className="aspect-square relative bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-8">
                  {playerData.player.photo ? (
                    <img 
                      src={playerData.player.photo} 
                      alt={playerData.player.name}
                      className="w-full h-full object-cover rounded-2xl shadow-2xl"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-700 rounded-2xl flex items-center justify-center">
                      <Activity className="w-12 h-12 text-slate-500" />
                    </div>
                  )}
                  <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md p-4 rounded-xl border border-white/10">
                    <p className="text-xs uppercase tracking-widest text-green-500 font-bold mb-1">Uyruk</p>
                    <p className="text-lg font-bold text-white">{playerData.player.nationality}</p>
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold text-white mb-2">{playerData.player.name}</h3>
                  <div className="flex flex-wrap gap-2 mb-6">
                    <span className="bg-white/10 px-3 py-1 rounded-lg text-xs font-semibold">{playerData.statistics[0]?.games.position || 'N/A'}</span>
                    <span className="bg-white/10 px-3 py-1 rounded-lg text-xs font-semibold">{playerData.player.age} Yaş</span>
                    <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-lg text-xs font-bold">Rating: {playerData.statistics[0]?.games.rating || 'N/A'}</span>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                      <div className="flex items-center gap-2"><Trophy className="w-4 h-4 text-yellow-500" /> <span className="text-sm">Takım</span></div>
                      <span className="font-bold text-white text-sm">{playerData.statistics[0]?.team.name || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                      <div className="flex items-center gap-2"><Activity className="w-4 h-4 text-blue-500" /> <span className="text-sm">Toplam Gol</span></div>
                      <span className="font-bold text-white text-sm">{playerData.statistics[0]?.goals.total || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Scouting Raporu */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Zap className="w-32 h-32 text-green-500" />
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <Star className="w-6 h-6 text-yellow-500" /> AI Scouting Raporu
                </h3>

                <div className="prose prose-invert max-w-none">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                      <Loader2 className="w-10 h-10 text-green-500 animate-spin" />
                      <p className="text-slate-500 italic">Yapay zeka verileri analiz ediyor...</p>
                    </div>
                  ) : (
                    <div className="space-y-4 text-slate-300 leading-relaxed text-lg">
                      {analysis ? analysis.split('\n').map((para, i) => (
                        <p key={i}>{para}</p>
                      )) : "Oyuncu istatistiklerini analiz etmek için yukarıdaki butona basın."}
                    </div>
                  )}
                </div>

                {!loading && analysis && (
                  <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-green-500/10 border border-green-500/20 p-4 rounded-2xl flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-green-500" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider">Potansiyel Durumu</p>
                        <p className="text-lg font-bold text-white">Yüksek Gelişim</p>
                      </div>
                    </div>
                    <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                        <ShieldCheck className="w-6 h-6 text-blue-500" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider">Taktiksel Uyum</p>
                        <p className="text-lg font-bold text-white">Elit Sistem</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      
      <footer className="border-t border-white/5 py-8 text-center text-slate-600 text-sm mt-20">
        © 2024 MatchScout.AI - Yeni Nesil Futbol Analiz Altyapısı
      </footer>
    </div>
  );
}