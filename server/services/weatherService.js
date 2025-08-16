const axios = require('axios');

// Get API keys from https://openweathermap.org/
const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const AIR_POLLUTION_API_KEY = process.env.AIR_POLLUTION_API_KEY;

const getWeatherData = async (lat, lon) => {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`;
  const response = await axios.get(url);
  return response.data;
};

const getPollutionData = async (lat, lon) => {
  const url = `http://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${AIR_POLLUTION_API_KEY}`;
  const response = await axios.get(url);
  return response.data;
};

module.exports = {
  getWeatherData,
  getPollutionData
};