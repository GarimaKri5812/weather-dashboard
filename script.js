const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const weatherCard = document.getElementById("weatherCard");
const cityNameEl = document.getElementById("cityName");
const statusTextEl = document.getElementById("statusText");
const tempValueEl = document.getElementById("tempValue");
const windValueEl = document.getElementById("windValue");
const humidityValueEl = document.getElementById("humidityValue");
const messageEl = document.getElementById("message");
const recentCitiesEl = document.getElementById("recentCities");

const STORAGE_KEY = "weather-dashboard-recent-v1";
let recentCities = loadRecentCities();

renderRecentCities();

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  setMessage("Loading weather...");
  await fetchAndRenderWeather(city);
});

async function fetchAndRenderWeather(city) {
  try {
    const locationRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!locationRes.ok) {
      throw new Error("Failed to search city.");
    }

    const locationData = await locationRes.json();
    if (!locationData.results || locationData.results.length === 0) {
      throw new Error("City not found. Try another name.");
    }

    const place = locationData.results[0];
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`
    );

    if (!weatherRes.ok) {
      throw new Error("Weather service unavailable.");
    }

    const weatherData = await weatherRes.json();
    const current = weatherData.current;

    cityNameEl.textContent = `${place.name}, ${place.country}`;
    statusTextEl.textContent = weatherCodeToText(current.weather_code);
    tempValueEl.textContent = `${current.temperature_2m} C`;
    windValueEl.textContent = `${current.wind_speed_10m} km/h`;
    humidityValueEl.textContent = `${current.relative_humidity_2m}%`;

    weatherCard.classList.remove("hidden");
    setMessage("");
    saveRecentCity(place.name);
  } catch (error) {
    weatherCard.classList.add("hidden");
    setMessage(error.message || "Something went wrong.");
  }
}

function weatherCodeToText(code) {
  const map = {
    0: "Clear Sky",
    1: "Mostly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime Fog",
    51: "Light Drizzle",
    61: "Light Rain",
    63: "Rain",
    65: "Heavy Rain",
    71: "Light Snow",
    73: "Snow",
    80: "Rain Showers",
    95: "Thunderstorm"
  };

  return map[code] || `Weather Code ${code}`;
}

function setMessage(text) {
  messageEl.textContent = text;
}

function loadRecentCities() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentCity(city) {
  const cleaned = city.trim();
  recentCities = [cleaned, ...recentCities.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 6);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recentCities));
  renderRecentCities();
}

function renderRecentCities() {
  recentCitiesEl.innerHTML = "";
  if (recentCities.length === 0) {
    recentCitiesEl.innerHTML = "<p>No recent searches yet.</p>";
    return;
  }

  recentCities.forEach((city) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = city;
    btn.addEventListener("click", () => {
      cityInput.value = city;
      fetchAndRenderWeather(city);
    });
    recentCitiesEl.appendChild(btn);
  });
}
