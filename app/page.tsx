"use client";
import { useState, useEffect } from 'react';

// API Konfigürasyonu - Boş bırakılmalıdır, ortam tarafından otomatik doldurulur.
const apiKey = ""; 

/**
 * PROFESYONEL RADAR GRAFİĞİ
 */
const RadarChart = ({ stats }: { stats: { label: string, value: number }[] }) => {
  const size = 300;
  const center = size / 2;
  const radius = size * 0.35;
  const angleStep = (Math.PI * 2) / stats.length;

  const bgPolygons = [1, 0.8, 0.6, 0.4, 0.2].map((factor) => {
    return stats.map((_, i) => {
      const x = center + radius * factor * Math.cos(i * angleStep - Math.PI / 2);
      const y = center + radius * factor * Math.sin(i * angleStep - Math.PI / 2);
      return `${x},${y}`;
    }).join(" ");
  });

  const playerPolygon = stats.map((s, i) => {
    const factor = s.value / 100;
    const x = center + radius * factor * Math.cos(i * angleStep - Math.PI / 2);
    const y = center + radius * factor * Math.sin(i * angleStep - Math.PI / 2);
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="relative flex flex-col items-center justify-center bg-black/30 p-4 rounded-[2rem] border border-white/5 shadow-inner">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {bgPolygons.map((points, i) => (
          <polygon key={i} points={points} fill="none" stroke="white" strokeWidth="0.5" strokeOpacity="0.1" />
        ))}
        {stats.map((_, i) => {
          const x = center + radius * Math.cos(i * angleStep - Math.PI / 2);
          const y = center + radius * Math.sin(i * angleStep - Math.PI / 2);
          return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="white" strokeWidth="0.5" strokeOpacity="0.1" />;
        })}
        <polygon points={playerPolygon} fill="#22c55e" fillOpacity="0.25" stroke="#22c55e" strokeWidth="2.5" />
      </svg>
      {stats.map((s, i) => {
        const x = center + (radius + 40) * Math.cos(i * angleStep - Math.PI / 2);
        const y = center + (radius + 25) * Math.sin(i * angleStep - Math.PI / 2);
        return (
          <div key={i} className="absolute text-[9px] font-black uppercase tracking-tighter text-white/50 text-center w-24" style={{ left: x - 48, top: y - 10 }}>
            {s.label}<br/><span className="text-green-500 font-bold">{s.value}</span>
          </div>
        );
      })}
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<'main' | 'about' | 'privacy'>('main');
  const [searchMode, setSearchMode] = useState<'player' | 'reverse'>('player');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [playerName, setPlayerName] = useState('');
  const [targetClub, setTargetClub] = useState('');
  const [tacticDetails, setTacticDetails] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSearch = async () => {
    if (searchMode === 'player' && !playerName) return;
    if (searchMode === 'reverse' && !targetClub) return;
    
    setLoading(true);
    setData(null);
    setErrorMsg(null);

    // Not: gemini-2.5-flash-preview-09-2025 kullanıyoruz
    const model = "gemini-2.5-flash-preview-09-2025";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const systemPrompt = searchMode === 'player' 
      ? `You are a professional football scout. Analyze the player for 2024-2025 season. 
         Return a valid JSON object only. No markdown formatting.
         JSON Structure: { "profile": { "name", "club", "score", "age", "height", "position", "value", "foot", "reportId" }, "radarStats": [{label, value}], "aiReport": { "summary", "technical": [], "physical": [], "tactical": [], "pros": [], "cons": [], "potential": "High/Med/Low", "verdict": "" }, "quickMetrics": [{label, value}] }. 
         Use Turkish for text fields.`
      : `You are a recruitment specialist. Suggest 3 players. 
         Return JSON: { "isReverse": true, "clubName": "Club", "suggestions": [ { "name", "reason", "stats": [{label, value}], "score": 0-100, "position": "Pos", "age": 0, "marketValue": "" } ] }.
         Use Turkish.`;

    const userQuery = searchMode === 'player'
      ? `${playerName} isimli futbolcu için ${targetClub || "herhangi bir"} takımı perspektifinden kapsamlı scout raporu hazırla.`
      : `${targetClub} takımı için ${tacticDetails || "genel"} ihtiyaca uygun 3 oyuncu öner.`;

    const fetchWithRetry = async (retries = 5, delay = 1000): Promise<any> => {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: userQuery }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
            tools: [{ "google_search": {} }]
          })
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error?.message || `HTTP Error: ${response.status}`);
        }

        const result = await response.json();
        const textResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!textResponse) throw new Error("API boş yanıt döndürdü.");
        
        // JSON temizleme (Markdown blockları varsa temizle)
        const cleanJson = textResponse.replace(/```json|```/g, "").trim();
        return JSON.parse(cleanJson);
      } catch (err: any) {
        if (retries > 0) {
          await new Promise(r => setTimeout(r, delay));
          return fetchWithRetry(retries - 1, delay * 2);
        }
        throw err;
      }
    };

    try {
      const content = await fetchWithRetry();
      setData(content);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Hata: ${err.message}. Lütfen tarayıcı konsolunu kontrol edin veya tekrar deneyin.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080b14] text-white selection:bg-green-500/30 font-sans">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#080b14]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-8 py-5 flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('main')}>
              <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                  <span className="text-black font-black text-xl italic">M</span>
              </div>
              <span className="font-black italic tracking-tighter text-2xl uppercase">MatchScout<span className="text-green-500">.AI</span></span>
          </div>
          <nav className="flex gap-8 text-[10px] font-black uppercase tracking-widest text-white/40">
            <button onClick={() => setView('about')} className="hover:text-white transition-colors">Hakkımızda</button>
            <button onClick={() => setView('privacy')} className="hover:text-white transition-colors">Gizlilik</button>
          </nav>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-8 pt-32 pb-20">
        {view === 'main' ? (
          <div className="flex flex-col gap-8">
            <div className="flex justify-center gap-4">
              <button 
                onClick={() => setSearchMode('player')}
                className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${searchMode === 'player' ? 'bg-green-500 text-black border-green-500' : 'bg-white/5 text-white/40 border-white/10'}`}
              >
                👤 Oyuncu Analizi
              </button>
              <button 
                onClick={() => setSearchMode('reverse')}
                className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border ${searchMode === 'reverse' ? 'bg-green-500 text-black border-green-500' : 'bg-white/5 text-white/40 border-white/10'}`}
              >
                🔍 Tersten Analiz
              </button>
            </div>

            <div className="bg-slate-900/40 border border-white/5 p-8 md:p-12 rounded-[3rem] backdrop-blur-3xl shadow-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {searchMode === 'player' ? (
                  <>
                    <input 
                      value={playerName} 
                      onChange={(e) => setPlayerName(e.target.value)} 
                      className="bg-black/40 border border-white/10 rounded-2xl px-8 py-6 outline-none focus:border-green-500/50 transition-all text-sm font-bold" 
                      placeholder="Oyuncu Adı (Örn: Kerem Aktürkoğlu)" 
                    />
                    <input 
                      value={targetClub} 
                      onChange={(e) => setTargetClub(e.target.value)} 
                      className="bg-black/40 border border-white/10 rounded-2xl px-8 py-6 outline-none focus:border-green-500/50 transition-all text-sm font-bold" 
                      placeholder="Hangi takım için analiz edilsin?" 
                    />
                  </>
                ) : (
                  <>
                    <input 
                      value={targetClub} 
                      onChange={(e) => setTargetClub(e.target.value)} 
                      className="bg-black/40 border border-white/10 rounded-2xl px-8 py-6 outline-none focus:border-green-500/50 transition-all text-sm font-bold" 
                      placeholder="Takım Adı" 
                    />
                    <input 
                      value={tacticDetails} 
                      onChange={(e) => setTacticDetails(e.target.value)} 
                      className="bg-black/40 border border-white/10 rounded-2xl px-8 py-6 outline-none focus:border-green-500/50 transition-all text-sm font-bold" 
                      placeholder="Taktiksel İhtiyaç (Örn: Kanat Forvet)" 
                    />
                  </>
                )}
              </div>
              <button 
                onClick={handleSearch} 
                disabled={loading} 
                className="w-full mt-8 bg-green-500 text-black font-black py-6 rounded-[2rem] hover:opacity-90 disabled:opacity-20 transition-all uppercase text-[12px] tracking-[0.4em]"
              >
                {loading ? 'ANALİZ YAPILIYOR...' : 'RAPORU OLUŞTUR'}
              </button>
              {errorMsg && <p className="mt-4 text-red-500 text-center text-xs font-bold uppercase">{errorMsg}</p>}
            </div>

            {data && !data.isReverse && (
              <div className="bg-white text-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl border-[10px] border-slate-900 animate-in fade-in zoom-in duration-500">
                <div className="bg-slate-900 text-white px-10 py-6 flex justify-between items-center">
                   <div>
                      <h2 className="text-[10px] font-black tracking-[0.3em] text-green-400">OFFICIAL SCOUT REPORT</h2>
                      <p className="text-[8px] opacity-40 font-mono">#{data.profile.reportId}</p>
                   </div>
                   <div className="text-right text-[8px] opacity-40 italic">{new Date().toLocaleDateString()}</div>
                </div>

                <div className="p-10">
                  <div className="flex flex-col lg:flex-row gap-12">
                    <div className="w-full lg:w-1/3">
                      <div className="aspect-[3/4] bg-slate-200 rounded-3xl overflow-hidden border border-slate-200 shadow-inner">
                        <img 
                          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(data.profile.name)}&background=0f172a&color=fff&size=512`} 
                          className="w-full h-full object-cover" 
                          alt="Oyuncu"
                        />
                      </div>
                      <div className="mt-6 space-y-3">
                        <div className="flex justify-between border-b pb-2"><span className="text-[10px] font-black text-slate-400">YAŞ / BOY</span><span className="font-bold text-sm">{data.profile.age} / {data.profile.height}</span></div>
                        <div className="flex justify-between border-b pb-2"><span className="text-[10px] font-black text-slate-400">MEVKİ</span><span className="font-bold text-sm">{data.profile.position}</span></div>
                        <div className="flex justify-between border-b pb-2"><span className="text-[10px] font-black text-slate-400">PİYASA DEĞERİ</span><span className="font-bold text-sm text-green-600">{data.profile.value}</span></div>
                      </div>
                    </div>

                    <div className="flex-1">
                      <h1 className="text-5xl font-black italic tracking-tighter uppercase mb-4">{data.profile.name}</h1>
                      <div className="bg-slate-100 p-6 rounded-2xl mb-8 text-sm leading-relaxed italic text-slate-600 border-l-4 border-slate-900">
                        "{data.aiReport.summary}"
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-green-50 p-6 rounded-3xl border border-green-100">
                           <h4 className="text-[10px] font-black text-green-700 mb-4 tracking-widest">AVANTAJLAR</h4>
                           <ul className="text-xs space-y-2 font-medium">{data.aiReport.pros.map((p:string, i:number)=><li key={i}>+ {p}</li>)}</ul>
                        </div>
                        <div className="bg-red-50 p-6 rounded-3xl border border-red-100">
                           <h4 className="text-[10px] font-black text-red-700 mb-4 tracking-widest">DEZAVANTAJLAR</h4>
                           <ul className="text-xs space-y-2 font-medium">{data.aiReport.cons.map((c:string, i:number)=><li key={i}>- {c}</li>)}</ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-12 flex flex-col lg:flex-row gap-12 items-center border-t pt-12">
                    <div className="lg:w-1/2">
                      <RadarChart stats={data.radarStats} />
                    </div>
                    <div className="flex-1 space-y-6">
                      <div className="bg-slate-900 text-white p-8 rounded-[2rem]">
                        <h4 className="text-[10px] font-black text-green-400 mb-4 tracking-widest">SCOUT KARARI</h4>
                        <p className="text-sm leading-loose">{data.aiReport.verdict}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        {data.quickMetrics.map((m:any, i:number) => (
                          <div key={i} className="bg-slate-100 p-4 rounded-2xl flex flex-col items-center">
                            <span className="text-[8px] font-black text-slate-400 uppercase">{m.label}</span>
                            <span className="text-lg font-black">{m.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-900/40 p-12 rounded-[3rem] border border-white/5">
            <h2 className="text-3xl font-black italic uppercase mb-6">{view === 'about' ? 'Hakkımızda' : 'Gizlilik'}</h2>
            <p className="text-white/60 leading-loose">Bu uygulama, futbol verilerini ve yapay zekayı birleştirerek profesyonel standartlarda scout raporları üretmek için tasarlanmıştır.</p>
            <button onClick={() => setView('main')} className="mt-8 text-green-500 font-bold uppercase text-[10px] tracking-widest">← Geri Dön</button>
          </div>
        )}
      </div>
    </main>
  );
}