// API Service Module - apiService.js
class ApiService {
  static async geocodeCity(cityName) {
    if (!cityName.match(/^[a-zA-Z\s-]+$/)) {
    throw new Error('Invalid city name');
  }
    try {
      const response = await fetch(`/api/geocode?city=${encodeURIComponent(cityName)}`);
     const locationData = await response.json(); 
      console.log("Geocoding Result:", locationData); // ← Add this line
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to geocode city');
      }

      // const locationData = await response.json();
      
      if (!locationData.lat || !locationData.lon) {
        throw new Error('Invalid location data received');
      }

      return {
        name: locationData.name,
        lat: locationData.lat,
        lon: locationData.lon,
        country: locationData.country
      };
    } catch (error) {
      console.error('Geocoding error:', error);
      throw new Error(`Could not find location: ${error.message}`);
    }
  }

  static async fetchWeatherData(lat, lon) {
     // Antarctica should be around -90° latitude
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new Error(`Invalid coordinates: ${lat},${lon}`);
  }
    try {
      const response = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Weather data fetch failed');
      }

      const weatherData = await response.json();
      
      // Validate essential fields
      if (!weatherData.main || !weatherData.weather) {
        throw new Error('Invalid weather data structure');
      }

      return weatherData;
    } catch (error) {
      console.error('Weather fetch error:', error);
      throw new Error(`Failed to get weather: ${error.message}`);
    }
  }

  static async fetchPollutionData(lat, lon) {
    try {
      const response = await fetch(`/api/pollution?lat=${lat}&lon=${lon}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Pollution data fetch failed');
      }

      const pollutionData = await response.json();
      
      // Validate essential fields
      if (!pollutionData.list || !pollutionData.list[0].main) {
        throw new Error('Invalid pollution data structure');
      }

      return pollutionData;
    } catch (error) {
      console.error('Pollution fetch error:', error);
      throw new Error(`Failed to get pollution data: ${error.message}`);
    }
  }

  static async getCityWeatherData(cityName) {
    try {
      // Step 1: Geocode city name to coordinates
      const location = await this.geocodeCity(cityName);
      
      // Step 2: Fetch both weather and pollution data in parallel
      const [weatherData, pollutionData] = await Promise.all([
        this.fetchWeatherData(location.lat, location.lon),
        this.fetchPollutionData(location.lat, location.lon)
      ]);

      return {
        location,
        weather: weatherData,
        pollution: pollutionData
      };
    } catch (error) {
      console.error('API service error:', error);
      throw error;
    }
  }
}
// Usage Example in your main application
document.addEventListener('DOMContentLoaded', () => {
  const themeToggle = document.getElementById('theme-toggle');
  function applySavedTheme(){
  const saved = localStorage.getItem('theme') || 'light';
  document.body.classList.toggle('theme-dark', saved === 'dark');
  if(themeToggle) themeToggle.textContent = saved === 'dark' ? '☀️' : '🌙';
}
applySavedTheme();

if(themeToggle){
  themeToggle.addEventListener('click', () => {
    const nowDark = !document.body.classList.contains('theme-dark');
    document.body.classList.toggle('theme-dark', nowDark);
    localStorage.setItem('theme', nowDark ? 'dark' : 'light');
    themeToggle.textContent = nowDark ? '☀️' : '🌙';
  });
}
  const searchBtn = document.getElementById('search-btn');
  const locationInput = document.getElementById('location-input');
  const weatherInfo = document.getElementById('weather-info');
  const pollutionInfo = document.getElementById('pollution-info');
  const loadingIndicator = document.getElementById('loading-indicator');
   // ✅ Add here so it’s defined before use
  function updateBackground(condition) {
    document.body.classList.remove(
      "weather-sunny",
      "weather-cloudy",
      "weather-rainy",
      "weather-snowy",
      "weather-polluted"
    );

    condition = condition.toLowerCase();

    if (condition.includes("clear")) {
      document.body.classList.add("weather-sunny");
    } else if (condition.includes("cloud")) {
      document.body.classList.add("weather-cloudy");
    } else if (condition.includes("rain") || condition.includes("drizzle")) {
      document.body.classList.add("weather-rainy");
    } else if (condition.includes("snow")) {
      document.body.classList.add("weather-snowy");
    } else if (condition.includes("smoke") || condition.includes("haze") || condition.includes("dust")) {
      document.body.classList.add("weather-polluted");
    } else {
      document.body.classList.add("weather-cloudy");
    }
  }
  function weatherSkeleton(){
  return `
    <div class="card-skeleton">
      <div class="skeleton skel-title" style="width: 180px;"></div>
      <div class="skeleton skel-line w-80"></div>
      <div class="skeleton skel-line w-60"></div>
      <div class="skeleton skel-line w-40"></div>
      <div class="skeleton skel-line w-80"></div>
      <div class="skeleton skel-line w-60"></div>
    </div>
  `;
}
function pollutionSkeleton(){
  return `
    <div class="card-skeleton">
      <div class="skeleton skel-title" style="width: 220px;"></div>
      <div class="skeleton skel-chip" style="margin: 6px 0 14px;"></div>
      <div class="skeleton skel-line w-80"></div>
      <div class="skeleton skel-line w-60"></div>
      <div class="skeleton skel-line w-80"></div>
      <div class="skeleton skel-line w-40"></div>
    </div>
  `;
}
function renderSkeletons(){
  // Hide the old spinner if you still have it
  if(loadingIndicator) loadingIndicator.style.display = 'none';

  // Replace content with skeletons
  weatherInfo.innerHTML = weatherSkeleton();
  pollutionInfo.innerHTML = pollutionSkeleton();
}

  const dataContainer = document.querySelector('.data-container');
  searchBtn.addEventListener('click', async () => {
    const cityName = locationInput.value.trim();
    if (!cityName) {
      alert('Please enter a city name');
      return;
    }

    try {
      // start smooth transition + skeletons (next section)
    dataContainer?.classList.add('loading');
    renderSkeletons(); // defined below  
      loadingIndicator.style.display = 'block';
      weatherInfo.innerHTML = '';
      pollutionInfo.innerHTML = '';

      const { location, weather, pollution } = await ApiService.getCityWeatherData(cityName);
      // Update UI
      displayWeatherData(location, weather);
      displayPollutionData(pollution);
      
    } catch (error) {
      weatherInfo.innerHTML = `<div class="error">${error.message}</div>`;
      pollutionInfo.innerHTML = '';
    } finally {
        dataContainer?.classList.remove('loading');
      loadingIndicator.style.display = 'none';
    }
  });
function getWeatherIcon(condition) {
  condition = condition.toLowerCase();

  if (condition.includes("clear")) return '<i class="wi wi-day-sunny"></i>';
  if (condition.includes("cloud")) return '<i class="wi wi-cloudy"></i>';
  if (condition.includes("rain")) return '<i class="wi wi-rain"></i>';
  if (condition.includes("drizzle")) return '<i class="wi wi-sprinkle"></i>';
  if (condition.includes("snow")) return '<i class="wi wi-snow"></i>';
  if (condition.includes("thunderstorm")) return '<i class="wi wi-thunderstorm"></i>';
  if (condition.includes("mist") || condition.includes("fog") || condition.includes("haze")) return '<i class="wi wi-fog"></i>';
  
  return '<i class="wi wi-na"></i>'; // default if no match
}

  // Helper functions to display data
  function displayWeatherData(location, data) {
    // Change background based on current weather
      const weatherIcons = {
    'Clear': 'fa-sun',
    'Clouds': 'fa-cloud',
    'Rain': 'fa-cloud-rain',
    'Thunderstorm': 'fa-bolt',
    // Add more mappings
  };
    const iconClass = weatherIcons[data.weather[0].main] || 'fa-cloud-sun';
    updateBackground(data.weather[0].main);
      const weatherIcon = getWeatherIcon(data.weather[0].main);
    weatherInfo.innerHTML = `
    <div class="weather-header">
      <i class="fas ${iconClass} fa-3x"></i>
      <h2>${location.name}, ${location.country}</h2>
    </div>
    <div class="weather-grid">
      <div><i class="fas fa-temperature-high"></i> ${data.main.temp}°C</div>
      <div><i class="fas fa-compass"></i> ${data.wind.deg}°</div>
      <!-- other data with icons -->
    </div>
    <div class="data-item"><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${location.name}, ${location.country}</div>
    <div class="data-item"><i class="fas fa-globe"></i> <strong>Coordinates:</strong> ${location.lat.toFixed(4)}, ${location.lon.toFixed(4)}</div>
    <div class="data-item"><i class="fas fa-temperature-high"></i> <strong>Temperature:</strong> ${data.main.temp}°C</div>
    <div class="data-item"><i class="fas fa-thermometer-half"></i> <strong>Feels like:</strong> ${data.main.feels_like}°C</div>
    <div class="data-item">${weatherIcon} <strong>Conditions:</strong> ${data.weather[0].main} (${data.weather[0].description})</div>
    <div class="data-item"><i class="fas fa-tint"></i> <strong>Humidity:</strong> ${data.main.humidity}%</div>
    <div class="data-item"><i class="fas fa-wind"></i> <strong>Wind:</strong> ${data.wind.speed} m/s, ${data.wind.deg}°</div>
   `;
    }
function getAQIIcon(aqi) {
  switch (aqi) {
    case 1: return '<i class="fas fa-face-smile" style="color:#4CAF50;"></i>'; // Good - Green
    case 2: return '<i class="fas fa-face-smile" style="color:#8BC34A;"></i>'; // Fair - Light Green
    case 3: return '<i class="fas fa-face-meh" style="color:#FFC107;"></i>'; // Moderate - Yellow
    case 4: return '<i class="fas fa-face-frown" style="color:#FF9800;"></i>'; // Poor - Orange
    case 5: return '<i class="fas fa-face-dizzy" style="color:#F44336;"></i>'; // Very Poor - Red
    default: return '<i class="fas fa-face-meh"></i>'; // Unknown
  }
}

  function displayPollutionData(data) {
    const aqiLevels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
    const aqi = data.list[0].main.aqi;
    const components = data.list[0].components;
     const aqiIcon = getAQIIcon(aqi);
    
    pollutionInfo.innerHTML = `
     <div class="aqi-display">
      <span class="aqi-indicator aqi-${aqi}">AQI: ${aqi}</span>
      ${getAqiDescription(aqi)}
    </div>
    <!-- rest of your pollution data -->
        <div class="data-item">${aqiIcon} <strong>Air Quality:</strong> ${aqi} (${aqiLevels[aqi - 1] || 'Unknown'})</div>
    <div class="data-item"><i class="fas fa-circle"></i> <strong>PM2.5:</strong> ${components.pm2_5} µg/m³</div>
    <div class="data-item"><i class="fas fa-circle"></i> <strong>PM10:</strong> ${components.pm10} µg/m³</div>
    <div class="data-item"><i class="fas fa-cloud"></i> <strong>CO:</strong> ${components.co} µg/m³</div>
    <div class="data-item"><i class="fas fa-industry"></i> <strong>NO₂:</strong> ${components.no2} µg/m³</div>
    <div class="data-item"><i class="fas fa-sun"></i> <strong>O₃:</strong> ${components.o3} µg/m³</div>
  `;
  }
  function getAqiDescription(aqi) {
  const descriptions = [
    "Good - Air quality is satisfactory",
    "Fair - Acceptable quality",
    "Moderate - Sensitive groups affected",
    "Poor - Health effects possible",
    "Very Poor - Health alert"
  ];
  return `<div class="aqi-description">${descriptions[aqi-1]}</div>`;
}
});

