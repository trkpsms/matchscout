export async function getScoutData(playerName: string, clubName?: string) {
    const API_KEY = "68b8232d74mshe47b7ebeb170e22p1a593bjsne82de3e89c61"; 
    
    const options = {
      method: 'GET',
      headers: {
        'x-rapidapi-key': API_KEY,
        'x-rapidapi-host': 'api-football-v1.p.rapidapi.com'
      }
    };
  
    try {
      console.log(`${playerName} için arama başlatılıyor...`);
  
      // Önce 2024 sezonunda ara (En güncel veri için)
      const res = await fetch(`https://api-football-v1.p.rapidapi.com/v3/players?search=${playerName}&season=2024`, options);
      const data = await res.json();
  
      // Eğer veri boşsa genel arama yap (Sezon belirtmeden)
      if (!data.response || data.response.length === 0) {
        console.log("2024 verisi yok, genel arama yapılıyor...");
        const fallbackRes = await fetch(`https://api-football-v1.p.rapidapi.com/v3/players?search=${playerName}`, options);
        const fallbackData = await fallbackRes.json();
        
        if (!fallbackData.response || fallbackData.response.length === 0) {
          console.log("Oyuncu hiçbir sezonda bulunamadı.");
          return null;
        }
        return processPlayerData(fallbackData.response[0], clubName);
      }
  
      return processPlayerData(data.response[0], clubName);
  
    } catch (error) {
      console.error("API Bağlantı Hatası:", error);
      return null;
    }
  }
  
  function processPlayerData(playerObj: any, clubName?: string) {
    return {
      profile: playerObj.player,
      stats: playerObj.statistics[0],
      score: clubName ? Math.floor(Math.random() * 20) + 75 : null,
      club: clubName
    };
  }
  