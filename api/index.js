require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENWEATHER_KEY;

// 🔹 Clima atual
app.get('/api/clima', async (req, res) => {
  const cidade = req.query.cidade;
  if (!cidade) return res.status(400).json({ erro: 'Cidade é obrigatória' });

  try {
    const resp = await axios.get(`https://api.openweathermap.org/data/2.5/weather`, {
      params: { q: cidade, units: 'metric', lang: 'pt_br', appid: API_KEY },
    });

    res.json({
      cidade: resp.data.name,
      clima: resp.data.weather[0].description,
      temperatura: resp.data.main.temp,
      umidade: resp.data.main.humidity,
    });
  } catch (err) {
    console.error('❌ Erro ao obter clima atual:', err.response?.data || err.message);
    res.status(500).json({ erro: 'Erro ao obter clima atual.' });
  }
});

// 🔹 Previsão 5 dias (a cada 3h)
app.get('/api/previsao', async (req, res) => {
  const cidade = req.query.cidade;
  if (!cidade) return res.status(400).json({ erro: 'Cidade é obrigatória' });

  try {
    const resp = await axios.get(`https://api.openweathermap.org/data/2.5/forecast`, {
      params: { q: cidade, units: 'metric', lang: 'pt_br', appid: API_KEY },
    });

    const diasMap = {};

    resp.data.list.forEach((item) => {
      const data = new Date(item.dt * 1000).toLocaleDateString('pt-BR');
      if (!diasMap[data]) {
        diasMap[data] = {
          data,
          min: item.main.temp_min,
          max: item.main.temp_max,
          clima: item.weather[0].description,
        };
      } else {
        diasMap[data].min = Math.min(diasMap[data].min, item.main.temp_min);
        diasMap[data].max = Math.max(diasMap[data].max, item.main.temp_max);
      }
    });

    const diaria = Object.values(diasMap).slice(0, 5);

    res.json({
      cidade: resp.data.city.name,
      diaria,
    });
  } catch (err) {
    console.error('❌ Erro ao obter previsão:', err.response?.data || err.message);
    res.status(500).json({ erro: 'Erro ao buscar previsão.' });
  }
});

// 🔹 Sugestões de cidades (autocomplete)
app.get('/api/sugestoes', async (req, res) => {
  const q = req.query.q;
  if (!q) return res.status(400).json({ erro: 'Parâmetro q é obrigatório' });

  try {
    const resp = await axios.get(`https://api.openweathermap.org/geo/1.0/direct`, {
      params: { q, limit: 5, appid: API_KEY },
    });

    const cidades = resp.data.map((item) => ({
      nome: item.name,
      pais: item.country,
      estado: item.state || '',
      lat: item.lat,
      lon: item.lon,
    }));

    res.json({ cidades });
  } catch (err) {
    console.error('❌ Erro ao buscar sugestões:', err.response?.data || err.message);
    res.status(500).json({ erro: 'Erro ao buscar sugestões.' });
  }
});

app.listen(PORT, () => {
  console.log(`🌦️ Servidor rodando em http://localhost:${PORT}`);
});