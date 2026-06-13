const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const statusEl = document.getElementById('status');
const card = document.getElementById('weatherCard');
const emptyState = document.getElementById('emptyState');
const weatherContent = document.getElementById('weatherContent');
const historyContainer = document.getElementById('historyContainer');
const historyList = document.getElementById('historyList');
const unitToggle = document.getElementById('unitToggle');
const themeToggle = document.getElementById('themeToggle');
const suggestionsEl = document.getElementById('suggestions');

// ---------- State ----------
let unit = localStorage.getItem('weatherUnit') || 'C';
let lastWeatherData = null;
let lastLocation = null;

// ---------- Weather code → text/icon/background category ----------
const WEATHER_CODES = {
  0:  { text: "Clear Sky",        icon: "☀",  bg: "clear-day" },
  1:  { text: "Mainly Clear",     icon: "🌤", bg: "clear-day" },
  2:  { text: "Partly Cloudy",    icon: "⛅", bg: "cloudy" },
  3:  { text: "Overcast",         icon: "☁",  bg: "cloudy" },
  45: { text: "Fog",              icon: "🌫", bg: "fog" },
  48: { text: "Fog",              icon: "🌫", bg: "fog" },
  51: { text: "Light Drizzle",    icon: "🌦", bg: "rain" },
  53: { text: "Drizzle",          icon: "🌦", bg: "rain" },
  55: { text: "Dense Drizzle",    icon: "🌦", bg: "rain" },
  61: { text: "Light Rain",       icon: "🌧", bg: "rain" },
  63: { text: "Rain",             icon: "🌧", bg: "rain" },
  65: { text: "Heavy Rain",       icon: "🌧", bg: "rain" },
  71: { text: "Light Snow",       icon: "🌨", bg: "snow" },
  73: { text: "Snow",             icon: "🌨", bg: "snow" },
  75: { text: "Heavy Snow",       icon: "🌨", bg: "snow" },
  80: { text: "Rain Showers",     icon: "🌦", bg: "rain" },
  81: { text: "Rain Showers",     icon: "🌦", bg: "rain" },
  82: { text: "Violent Showers",  icon: "🌦", bg: "rain" },
  95: { text: "Thunderstorm",     icon: "⛈", bg: "storm" },
  96: { text: "Thunderstorm",     icon: "⛈", bg: "storm" },
  99: { text: "Thunderstorm",     icon: "⛈", bg: "storm" },
};

function mapWeatherCode(code) {
  return WEATHER_CODES[code] || { text: "Unknown", icon: "❓", bg: "default" };
}

// ---------- Status / loading ----------
function setStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = "status" + (type ? " " + type : "");
}

function showLoading(isLoading, label) {
  if (isLoading) {
    statusEl.innerHTML = `<span class="spinner"></span>${label || "Loading weather..."}`;
    statusEl.className = "status loading";
  }
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'light' ? '🌙' : '☀';
  localStorage.setItem('weatherTheme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  applyTheme(current === 'light' ? 'dark' : 'light');
}

// ---------- Units ----------
function applyUnitLabel() {
  unitToggle.textContent = unit === 'C' ? '°C' : '°F';
}

function celsiusToFahrenheit(c) {
  return (c * 9 / 5) + 32;
}

function formatTemp(celsiusValue) {
  const value = unit === 'C' ? celsiusValue : celsiusToFahrenheit(celsiusValue);
  return `${Math.round(value)}°`;
}

function toggleUnit() {
  unit = unit === 'C' ? 'F' : 'C';
  localStorage.setItem('weatherUnit', unit);
  applyUnitLabel();
  // Re-render with cached data, no new fetch needed
  if (lastWeatherData && lastLocation) {
    renderWeather(lastWeatherData, lastLocation);
  }
}

// ---------- Search History (localStorage) ----------
function getHistory() {
  try {
    return JSON.parse(localStorage.getItem('weatherHistory')) || [];
  } catch {
    return [];
  }
}

function saveToHistory(cityLabel) {
  let history = getHistory();
  history = history.filter(c => c.toLowerCase() !== cityLabel.toLowerCase());
  history.unshift(cityLabel);
  history = history.slice(0, 5);
  localStorage.setItem('weatherHistory', JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  if (history.length === 0) {
    historyContainer.style.display = "none";
    return;
  }
  historyContainer.style.display = "block";
  historyList.innerHTML = "";
  history.forEach(city => {
    const btn = document.createElement('button');
    btn.textContent = city;
    btn.addEventListener('click', () => {
      cityInput.value = city.split(',')[0];
      getWeatherByCity(cityInput.value);
    });
    historyList.appendChild(btn);
  });
}

// ---------- Background ----------
function isNightTime(weatherData) {
  const current = weatherData.current_weather;
  const daily = weatherData.daily;
  if (!current.is_day === undefined) return false;
  return current.is_day === 0;
}

function applyBackground(weatherData) {
  const current = weatherData.current_weather;
  const info = mapWeatherCode(current.weathercode);
  let category = info.bg;

  // Use night variant for clear/cloudy skies after dark
  if (current.is_day === 0 && category === "clear-day") {
    category = "clear-night";
  }

  document.body.setAttribute('data-weather', category);
}

// ---------- Rendering ----------
function renderWeather(weatherData, location) {
  lastWeatherData = weatherData;
  lastLocation = location;

  const current = weatherData.current_weather;
  const hourly = weatherData.hourly;
  const daily = weatherData.daily;

  const nowIndex = hourly.time.indexOf(current.time.slice(0, 14) + "0:00") !== -1
    ? hourly.time.indexOf(current.time.slice(0, 14) + "0:00")
    : 0;

  const humidityNow = hourly.relative_humidity_2m[nowIndex];
  const feelsLikeNow = hourly.apparent_temperature[nowIndex];
  const todayMax = daily.temperature_2m_max[0];
  const todayMin = daily.temperature_2m_min[0];
  const conditionInfo = mapWeatherCode(current.weathercode);

  document.getElementById('cityName').textContent =
    location.country ? `${location.name}, ${location.country}` : location.name;

  const now = new Date();
  document.getElementById('updated').textContent =
    "Updated: " + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  document.getElementById('weatherIcon').textContent = conditionInfo.icon;
  document.getElementById('temp').textContent = formatTemp(current.temperature);
  document.getElementById('condition').textContent = conditionInfo.text;

  document.getElementById('humidity').textContent = `${humidityNow}%`;
  document.getElementById('wind').textContent = `${current.windspeed} km/h`;
  document.getElementById('feelsLike').textContent = formatTemp(feelsLikeNow);
  document.getElementById('range').textContent =
    `${formatTemp(todayMax)} / ${formatTemp(todayMin)}`;

  // Sunrise / Sunset
  if (daily.sunrise && daily.sunset) {
    const sunrise = new Date(daily.sunrise[0]);
    const sunset = new Date(daily.sunset[0]);
    document.getElementById('sunrise').textContent =
      sunrise.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.getElementById('sunset').textContent =
      sunset.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // 5-day forecast
  const forecastEl = document.getElementById('forecast');
  forecastEl.innerHTML = "";
  const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  for (let i = 0; i < Math.min(5, daily.time.length); i++) {
    const date = new Date(daily.time[i]);
    const info = mapWeatherCode(daily.weathercode[i]);
    const dayEl = document.createElement('div');
    dayEl.className = 'forecast-day';
    dayEl.innerHTML = `
      <span>${i === 0 ? 'Today' : dayNames[date.getDay()]}</span>
      <span class="icon">${info.icon}</span>
      <span class="temps">${formatTemp(daily.temperature_2m_max[i])} / ${formatTemp(daily.temperature_2m_min[i])}</span>
    `;
    forecastEl.appendChild(dayEl);
  }

  applyBackground(weatherData);

  emptyState.style.display = "none";
  weatherContent.style.display = "block";
  card.classList.remove('show');
  // Trigger reflow for animation restart
  void card.offsetWidth;
  card.classList.add('show');
  setStatus("", "");
}

function handleError(err) {
  let message;

  if (!navigator.onLine) {
    message = "❌ Network Error: Please check your internet connection";
  } else if (err.message === "CITY_NOT_FOUND") {
    message = "❌ City not found. Try another name.";
  } else if (err instanceof TypeError) {
    message = "❌ Network Error: Could not reach weather service";
  } else if (err.message === "EMPTY_INPUT") {
    message = "❌ Please enter a city name";
  } else if (err.message === "GEO_DENIED") {
    message = "❌ Location access denied";
  } else {
    message = "❌ Unable to fetch weather data";
  }

  setStatus(message, "error");

  // Show empty state if nothing has loaded yet
  if (!lastWeatherData) {
    emptyState.style.display = "block";
    weatherContent.style.display = "none";
    card.classList.add('show');
  }
}

// ---------- Core fetch logic ----------
async function fetchWeatherByCoords(lat, lon) {
  const weatherRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current_weather=true` +
    `&hourly=relative_humidity_2m,apparent_temperature` +
    `&daily=temperature_2m_max,temperature_2m_min,weathercode,sunrise,sunset` +
    `&timezone=auto`
  );

  if (!weatherRes.ok) throw new Error("WEATHER_FETCH_FAILED");
  return await weatherRes.json();
}

async function getWeatherByCoords(lat, lon, location) {
  showLoading(true, "Fetching latest weather...");
  try {
    const weatherData = await fetchWeatherByCoords(lat, lon);
    renderWeather(weatherData, location);
  } catch (err) {
    handleError(err);
  }
}

async function getWeatherByCity(city) {
  if (!city || !city.trim()) {
    handleError(new Error("EMPTY_INPUT"));
    return;
  }

  showLoading(true, `Searching for "${city}"...`);

  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1`
    );
    if (!geoRes.ok) throw new Error("GEOCODE_FETCH_FAILED");

    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("CITY_NOT_FOUND");
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    showLoading(true, "Fetching latest weather...");
    const weatherData = await fetchWeatherByCoords(latitude, longitude);

    renderWeather(weatherData, { name, country });
    saveToHistory(country ? `${name}, ${country}` : name);

  } catch (err) {
    handleError(err);
  }
}

async function getWeatherByLocation() {
  if (!navigator.geolocation) {
    handleError(new Error("GEO_UNSUPPORTED"));
    return;
  }

  showLoading(true, "Getting your location...");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        showLoading(true, "Fetching latest weather...");
        const weatherData = await fetchWeatherByCoords(latitude, longitude);
        renderWeather(weatherData, { name: "Your Location", country: "" });
        saveToHistory("Your Location");
      } catch (err) {
        handleError(err);
      }
    },
    () => handleError(new Error("GEO_DENIED"))
  );
}

// ---------- Autocomplete (debounced suggestions) ----------
let debounceTimer = null;
let activeSuggestionIndex = -1;
let currentSuggestions = [];

function hideSuggestions() {
  suggestionsEl.classList.remove('show');
  suggestionsEl.innerHTML = "";
  activeSuggestionIndex = -1;
  currentSuggestions = [];
}

function renderSuggestions(results) {
  currentSuggestions = results;
  activeSuggestionIndex = -1;

  if (!results || results.length === 0) {
    hideSuggestions();
    return;
  }

  suggestionsEl.innerHTML = "";
  results.forEach((place, idx) => {
    const item = document.createElement('div');
    item.className = 'suggestion-item';

    const region = [place.admin1, place.country].filter(Boolean).join(', ');
    item.innerHTML = `<span>${place.name}</span>${region ? `<span class="sub">${region}</span>` : ""}`;

    item.addEventListener('click', () => selectSuggestion(place));
    suggestionsEl.appendChild(item);
  });

  suggestionsEl.classList.add('show');
}

function selectSuggestion(place) {
  hideSuggestions();
  cityInput.value = place.name;
  getWeatherByCoords(place.latitude, place.longitude, { name: place.name, country: place.country });
  saveToHistory(place.country ? `${place.name}, ${place.country}` : place.name);
}

async function fetchSuggestions(query) {
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5`
    );
    if (!res.ok) return;
    const data = await res.json();
    renderSuggestions(data.results || []);
  } catch {
    hideSuggestions();
  }
}

cityInput.addEventListener('input', () => {
  const query = cityInput.value.trim();
  clearTimeout(debounceTimer);

  if (query.length < 2) {
    hideSuggestions();
    return;
  }

  debounceTimer = setTimeout(() => fetchSuggestions(query), 400);
});

cityInput.addEventListener('keydown', (e) => {
  if (!suggestionsEl.classList.contains('show')) return;

  const items = suggestionsEl.querySelectorAll('.suggestion-item');

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeSuggestionIndex = Math.min(activeSuggestionIndex + 1, items.length - 1);
    updateActiveSuggestion(items);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeSuggestionIndex = Math.max(activeSuggestionIndex - 1, -1);
    updateActiveSuggestion(items);
  } else if (e.key === 'Escape') {
    hideSuggestions();
  } else if (e.key === 'Enter' && activeSuggestionIndex >= 0) {
    e.preventDefault();
    selectSuggestion(currentSuggestions[activeSuggestionIndex]);
  }
});

function updateActiveSuggestion(items) {
  items.forEach((item, idx) => {
    item.classList.toggle('active', idx === activeSuggestionIndex);
  });
  if (activeSuggestionIndex >= 0) {
    items[activeSuggestionIndex].scrollIntoView({ block: 'nearest' });
  }
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-input-wrap')) {
    hideSuggestions();
  }
});


searchBtn.addEventListener('click', () => {
  hideSuggestions();
  getWeatherByCity(cityInput.value);
});

cityInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && activeSuggestionIndex < 0) {
    hideSuggestions();
    getWeatherByCity(cityInput.value);
  }
});

locationBtn.addEventListener('click', getWeatherByLocation);
unitToggle.addEventListener('click', toggleUnit);
themeToggle.addEventListener('click', toggleTheme);

// ---------- Init ----------
applyTheme(localStorage.getItem('weatherTheme') || 'dark');
applyUnitLabel();
renderHistory();
getWeatherByCity("Vijayawada");
