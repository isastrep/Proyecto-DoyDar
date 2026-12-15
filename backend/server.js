require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { connectDB } = require('./config/db');
const { initAzureContainer } = require('./config/azureStorage');
const anunciosRoutes = require('./routes/anuncios');
const usuariosRoutes = require('./routes/usuarios');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(helmet({ contentSecurityPolicy: false }));

app.use(express.static(path.join(__dirname, '../Frontend')));

// Rutas de la API
app.use('/api/anuncios', anunciosRoutes);
app.use('/api/usuarios', usuariosRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../Frontend', 'index.html'));
});

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {
  try {
    await connectDB();
    await initAzureContainer();

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
}

iniciarServidor();