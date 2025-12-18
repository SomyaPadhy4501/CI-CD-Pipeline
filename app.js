const express = require('express');

const app = express();

// Root path used by Kubernetes readinessProbe
app.get('/', (req, res) => {
  res.status(200).send('Hello from my-custom-app');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

module.exports = app;
