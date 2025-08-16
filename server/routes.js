const express = require('express');
const router = express.Router();
const axios = require('axios');
const { getWeatherData, getPollutionData } = require('./services/weatherService');

// Geocoding endpoint - Convert city name to coordinates
router.get('/geocode', async (req, res) => {
  try {
    const { city } = req.query;
    
    if (!city || typeof city !== 'string') {
      return res.status(400).json({ error: 'Valid city name is required' });
    }

    const response = await axios.get(
      `https://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${process.env.WEATHER_API_KEY}`
    );

    if (!response.data || response.data.length === 0) {
      return res.status(404).json({ error: 'City not found' });
    }

    const location = {
      name: response.data[0].name,
      lat: response.data[0].lat,
      lon: response.data[0].lon,
      country: response.data[0].country
    };

    res.json(location);
  } catch (error) {
    console.error('Geocoding error:', error.message);
    res.status(500).json({ 
      error: 'Failed to geocode city',
      details: error.message
    });
  }
});

// Weather data endpoint
router.get('/weather', async (req, res) => {
  try {
    const { lat, lon } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const weather = await getWeatherData(lat, lon);
    res.json(weather);
  } catch (error) {
    console.error('Weather data error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch weather data',
      details: error.message
    });
  }
});

// Pollution data endpoint
router.get('/pollution', async (req, res) => {
  try {
    const { lat, lon } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const pollution = await getPollutionData(lat, lon);
    res.json(pollution);
  } catch (error) {
    console.error('Pollution data error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch pollution data',
      details: error.message
    });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

module.exports = router;