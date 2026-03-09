import { useState, useEffect } from "react";

const WEATHER_API = "https://api.open-meteo.com/v1/forecast";
const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const NEWS_API_PROXY = "https://api.anthropic.com/v1/messages";

const weatherCodes = {
  0: { label: "Clear Sky", icon: "☀️" },
  1: { label: "Mainly Clear", icon: "🌤️" },
  2: { label: "Partly Cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁️" },
  45: { label: "Foggy", icon: "🌫️" },
  48: { label: "Icy Fog", icon: "🌫️" },
  51: { label: "Light Drizzle", icon: "🌦️" },
  61: { label: "Light Rain", icon: "🌧️" },
  63: { label: "Moderate Rain", icon: "🌧️" },
  65: { label: "Heavy Rain", icon: "🌧️" },
  71: { label: "Light Snow", icon: "🌨️" },
  80: { label: "Rain Showers", icon: "🌦️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
};

export default function WeatherNewsAgent() {
  const [city, setCity] = useState("");
  const [inputCity, setInputCity] = useState("Patna");
  const [newsKey, setNewsKey] = useState("");
  const [weather, setWeather] = useState(null);
  const [news, setNews] = useState([]);
  const [aiSummary, setAiSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [newsLoading, setNewsLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("weather");
  const [newsQuery, setNewsQuery] = useState("India latest news");
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const fetchWeather = async () => {
    if (!inputCity.trim()) return;
    setLoading(true);
    setError("");
    setWeather(null);
    try {
      const geoRes = await fetch(`${GEO_API}?name=${encodeURIComponent(inputCity)}&count=1&language=en&format=json`);
      const geoData = await geoRes.json();
      if (!geoData.results?.length) throw new Error("Sheher nahi mila. Doosra naam try karo.");
      const { latitude, longitude, name, country } = geoData.results[0];
      setCity(`${name}, ${country}`);

      const wRes = await fetch(
        `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weathercode,apparent_temperature&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto&forecast_days=5`
      );
      const wData = await wRes.json();
      setWeather({ ...wData.current, daily: wData.daily, lat: latitude, lon: longitude });
    } catch (e) {
      setError(e.message || "Weather fetch failed");
    }
    setLoading(false);
  };

  const fetchNews = async () => {
    if (!newsKey.trim()) {
      setError("NewsAPI key daalo pehle!");
      return;
    }
    setNewsLoading(true);
    setError("");
    setNews([]);
    setAiSummary("");
    try {
      const res = await fetch(
        `https://newsapi.org/v2/everything?q=${encodeURIComponent(newsQuery)}&pageSize=5&sortBy=publishedAt&apiKey=${newsKey}`
      );
      const data = await res.json();
      if (data.status !== "ok") throw new Error(data.message || "News fetch failed");
      setNews(data.articles || []);

      // AI Summary via Anthropic API
      const headlines = data.articles.map((a, i) => `${i + 1}. ${a.title}`).join("\n");
      const aiRes = await fetch(NEWS_API_PROXY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: `Yeh news headlines hain. Inhe Hindi mein ek short, interesting summary do (3-4 sentences, conversational tone):\n\n${headlines}`,
            },
          ],
        }),
      });
      const aiData = await aiRes.json();
      const summaryText = aiData.content?.map((c) => c.text || "").join("") || "";
      setAiSummary(summaryText);
    } catch (e) {
      setError(e.message || "News fetch failed");
    }
    setNewsLoading(false);
  };

  const wc = weather ? weatherCodes[weather.weathercode] || { label: "Unknown", icon: "🌡️" } : null;

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return (
    <div style={{ fontFamily: "'Georgia', serif", minHeight: "100vh", background: "#0a0a0f", color: "#e8e0d0", overflow: "hidden", position: "relative" }}>
      {/* Animated background */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: "-20%", left: "-10%", width: "60vw", height: "60vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(30,60,120,0.18) 0%, transparent 70%)", animation: "pulse 8s ease-in-out infinite" }} />
        <div style={{ position: "absolute", bottom: "-20%", right: "-10%", width: "50vw", height: "50vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(80,30,80,0.15) 0%, transparent 70%)", animation: "pulse 10s ease-in-out infinite reverse" }} />
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{transform:scale(1);opacity:0.7} 50%{transform:scale(1.1);opacity:1} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        .card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; backdrop-filter: blur(12px); }
        .tab-btn { background: transparent; border: none; cursor: pointer; padding: 10px 24px; font-family: inherit; font-size: 14px; letter-spacing: 2px; text-transform: uppercase; transition: all 0.3s; }
        .tab-active { background: rgba(255,255,255,0.1); border-radius: 8px; color: #f0e6c8; }
        .tab-inactive { color: #666; }
        .input-field { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 12px 16px; color: #e8e0d0; font-family: inherit; font-size: 14px; outline: none; width: 100%; box-sizing: border-box; transition: border 0.3s; }
        .input-field:focus { border-color: rgba(255,255,255,0.3); }
        .btn { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15); border-radius: 10px; padding: 12px 24px; color: #f0e6c8; font-family: inherit; font-size: 13px; letter-spacing: 1px; cursor: pointer; transition: all 0.2s; text-transform: uppercase; }
        .btn:hover { background: rgba(255,255,255,0.18); transform: translateY(-1px); }
        .news-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 16px; margin-bottom: 12px; transition: all 0.2s; }
        .news-card:hover { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.15); }
        .forecast-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 14px 10px; text-align: center; flex: 1; }
        .shimmer { background: linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>

      <div style={{ position: "relative", zIndex: 1, maxWidth: 700, margin: "0 auto", padding: "32px 20px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40, animation: "fadeUp 0.8s ease" }}>
          <div style={{ fontSize: 12, letterSpacing: 5, color: "#888", textTransform: "uppercase", marginBottom: 8 }}>
            {days[time.getDay()]} · {time.getDate()} {months[time.getMonth()]} · {time.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </div>
          <h1 style={{ fontSize: "clamp(28px,6vw,48px)", fontWeight: 400, letterSpacing: 3, margin: 0, color: "#f0e6c8" }}>
            MAUSAM & KHABAR
          </h1>
          <div style={{ fontSize: 12, color: "#555", letterSpacing: 4, marginTop: 6 }}>WEATHER · NEWS · AI AGENT</div>
        </div>

        {/* Tabs */}
        <div className="card" style={{ display: "flex", padding: 6, marginBottom: 28, gap: 4 }}>
          <button className={`tab-btn ${activeTab === "weather" ? "tab-active" : "tab-inactive"}`} onClick={() => setActiveTab("weather")} style={{ flex: 1 }}>
            🌦 Mausam
          </button>
          <button className={`tab-btn ${activeTab === "news" ? "tab-active" : "tab-inactive"}`} onClick={() => setActiveTab("news")} style={{ flex: 1 }}>
            📰 Khabar
          </button>
          <button className={`tab-btn ${activeTab === "setup" ? "tab-active" : "tab-inactive"}`} onClick={() => setActiveTab("setup")} style={{ flex: 1 }}>
            ⚙ Setup
          </button>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: "rgba(200,50,50,0.15)", border: "1px solid rgba(200,50,50,0.3)", borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: "#f08080" }}>
            ⚠️ {error}
          </div>
        )}

        {/* WEATHER TAB */}
        {activeTab === "weather" && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
              <input
                className="input-field"
                placeholder="Sheher ka naam likhो... (e.g. Mumbai)"
                value={inputCity}
                onChange={(e) => setInputCity(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchWeather()}
              />
              <button className="btn" onClick={fetchWeather} style={{ whiteSpace: "nowrap" }}>
                {loading ? "..." : "Dhundo"}
              </button>
            </div>

            {loading && (
              <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
                <div style={{ fontSize: 40, animation: "spin 2s linear infinite", display: "inline-block" }}>🌀</div>
                <p style={{ marginTop: 12, letterSpacing: 2, fontSize: 12 }}>WEATHER FETCH HO RAHA HAI...</p>
              </div>
            )}

            {weather && !loading && (
              <>
                <div className="card" style={{ padding: 28, marginBottom: 20, animation: "fadeUp 0.5s ease" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 13, color: "#888", letterSpacing: 2, marginBottom: 6 }}>{city}</div>
                      <div style={{ fontSize: "clamp(56px,12vw,80px)", fontWeight: 300, lineHeight: 1, color: "#f0e6c8" }}>
                        {Math.round(weather.temperature_2m)}°
                      </div>
                      <div style={{ fontSize: 14, color: "#aaa", marginTop: 8 }}>
                        Feels like {Math.round(weather.apparent_temperature)}° · {wc?.label}
                      </div>
                    </div>
                    <div style={{ fontSize: "clamp(48px,12vw,72px)", textAlign: "right" }}>{wc?.icon}</div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 24 }}>
                    {[
                      { label: "Humidity", val: `${weather.relative_humidity_2m}%`, icon: "💧" },
                      { label: "Wind Speed", val: `${weather.wind_speed_10m} km/h`, icon: "💨" },
                    ].map((s) => (
                      <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 22 }}>{s.icon}</span>
                        <div>
                          <div style={{ fontSize: 11, color: "#666", letterSpacing: 1 }}>{s.label.toUpperCase()}</div>
                          <div style={{ fontSize: 18, color: "#e8e0d0" }}>{s.val}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5-day forecast */}
                <div style={{ marginBottom: 8, fontSize: 11, color: "#555", letterSpacing: 3 }}>5-DIN KA FORECAST</div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {weather.daily.time.slice(0, 5).map((d, i) => {
                    const code = weather.daily.weathercode[i];
                    const icon = weatherCodes[code]?.icon || "🌡️";
                    const date = new Date(d);
                    return (
                      <div key={d} className="forecast-card">
                        <div style={{ fontSize: 11, color: "#666", marginBottom: 6 }}>{days[date.getDay()]}</div>
                        <div style={{ fontSize: 24, marginBottom: 6 }}>{icon}</div>
                        <div style={{ fontSize: 14, color: "#f0e6c8" }}>{Math.round(weather.daily.temperature_2m_max[i])}°</div>
                        <div style={{ fontSize: 11, color: "#555" }}>{Math.round(weather.daily.temperature_2m_min[i])}°</div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {!weather && !loading && (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#444" }}>
                <div style={{ fontSize: 56 }}>🌍</div>
                <p style={{ marginTop: 16, letterSpacing: 2, fontSize: 12 }}>SHEHER LIKHKAR DHUNDHО</p>
              </div>
            )}
          </div>
        )}

        {/* NEWS TAB */}
        {activeTab === "news" && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            {!newsKey && (
              <div style={{ background: "rgba(200,160,50,0.1)", border: "1px solid rgba(200,160,50,0.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 20, fontSize: 13, color: "#d4b96a" }}>
                ⚠️ NewsAPI key Setup tab mein daalo pehle!
              </div>
            )}

            <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
              <input
                className="input-field"
                placeholder="News topic... (e.g. cricket, politics, tech)"
                value={newsQuery}
                onChange={(e) => setNewsQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchNews()}
              />
              <button className="btn" onClick={fetchNews} style={{ whiteSpace: "nowrap" }}>
                {newsLoading ? "..." : "Khojo"}
              </button>
            </div>

            {newsLoading && (
              <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
                <div style={{ fontSize: 40, animation: "spin 2s linear infinite", display: "inline-block" }}>📡</div>
                <p style={{ marginTop: 12, letterSpacing: 2, fontSize: 12 }}>AI KHABAR PADH RAHA HAI...</p>
              </div>
            )}

            {aiSummary && (
              <div style={{ background: "linear-gradient(135deg, rgba(40,80,120,0.2), rgba(80,40,100,0.2))", border: "1px solid rgba(100,120,200,0.2)", borderRadius: 14, padding: 20, marginBottom: 24 }}>
                <div style={{ fontSize: 11, color: "#888", letterSpacing: 3, marginBottom: 10 }}>🤖 AI SUMMARY</div>
                <p style={{ margin: 0, lineHeight: 1.8, color: "#c8d0e8", fontSize: 14 }}>{aiSummary}</p>
              </div>
            )}

            {news.map((article, i) => (
              <div key={i} className="news-card" style={{ animation: `fadeUp ${0.3 + i * 0.1}s ease` }}>
                <div style={{ fontSize: 11, color: "#555", letterSpacing: 1, marginBottom: 6 }}>
                  {article.source?.name} · {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString("en-IN") : ""}
                </div>
                <a href={article.url} target="_blank" rel="noopener noreferrer" style={{ color: "#d4c9a8", textDecoration: "none", fontSize: 15, lineHeight: 1.5, fontWeight: 500 }}>
                  {article.title}
                </a>
                {article.description && (
                  <p style={{ margin: "8px 0 0", fontSize: 12, color: "#666", lineHeight: 1.6 }}>{article.description?.slice(0, 120)}...</p>
                )}
              </div>
            ))}

            {!news.length && !newsLoading && (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#444" }}>
                <div style={{ fontSize: 56 }}>📰</div>
                <p style={{ marginTop: 16, letterSpacing: 2, fontSize: 12 }}>TOPIC LIKHKAR KHABAR DHUNDHО</p>
              </div>
            )}
          </div>
        )}

        {/* SETUP TAB */}
        {activeTab === "setup" && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            <div className="card" style={{ padding: 24, marginBottom: 20 }}>
              <div style={{ fontSize: 11, color: "#888", letterSpacing: 3, marginBottom: 16 }}>🔑 NEWSAPI KEY</div>
              <input
                className="input-field"
                type="password"
                placeholder="Apni NewsAPI key yahan paste karo..."
                value={newsKey}
                onChange={(e) => setNewsKey(e.target.value)}
                style={{ marginBottom: 12 }}
              />
              <div style={{ fontSize: 12, color: "#555", lineHeight: 1.8 }}>
                Free key ke liye:{" "}
                <a href="https://newsapi.org/register" target="_blank" rel="noopener noreferrer" style={{ color: "#8899cc" }}>
                  newsapi.org/register
                </a>
                <br />📌 100 requests/day free · Email se register karo
              </div>
              {newsKey && (
                <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(50,150,80,0.15)", border: "1px solid rgba(50,150,80,0.3)", borderRadius: 8, fontSize: 12, color: "#80c890" }}>
                  ✅ Key saved! Khabar tab mein jao.
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 24 }}>
              <div style={{ fontSize: 11, color: "#888", letterSpacing: 3, marginBottom: 16 }}>ℹ️ IS APP KE BAARE MEIN</div>
              <div style={{ fontSize: 13, color: "#666", lineHeight: 2 }}>
                🌦 <strong style={{ color: "#aaa" }}>Weather</strong> — Open-Meteo API (Free, no key needed)<br />
                📰 <strong style={{ color: "#aaa" }}>News</strong> — NewsAPI (Free plan: 100 req/day)<br />
                🤖 <strong style={{ color: "#aaa" }}>AI Summary</strong> — Claude AI se powered<br />
                🔒 <strong style={{ color: "#aaa" }}>Privacy</strong> — Key sirf browser mein rehti hai
              </div>
            </div>
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 40, fontSize: 11, color: "#333", letterSpacing: 2 }}>
          MAUSAM & KHABAR · POWERED BY CLAUDE AI
        </div>
      </div>
    </div>
  );
}

