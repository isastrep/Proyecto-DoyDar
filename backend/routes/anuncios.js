const express = require('express');
const multer = require('multer');
const { ObjectId } = require('mongodb');
const { getDB } = require('../config/db');
const { subirFotoAzure } = require('../config/azureStorage');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // Máximo 10 MB por foto
});

function normalizarLista(valor) {
  if (Array.isArray(valor)) return valor;
  if (typeof valor === 'string' && valor.trim()) return [valor.trim()];
  return [];
}

function formatearAnuncio(doc) {
  return {
    id: doc._id.toString(),
    titulo: doc.titulo,
    nombre: doc.nombre,
    edad: doc.edad,
    ubicacion: doc.ubicacion,
    descripcion: doc.descripcion || '',
    fotos: doc.fotos || [],
    ofrezco: doc.ofrezco || [],
    busco: doc.busco || [],
    alojamiento: doc.alojamiento,
    fechaCreacion: doc.fechaCreacion
  };
}

router.get('/', async (req, res) => {
  try {
    const db = getDB();
    const docs = await db
      .collection('anuncios')
      .find({})
      .sort({ fechaCreacion: -1 })
      .toArray();

    res.json(docs.map(formatearAnuncio));
  } catch (error) {
    console.error('Error al obtener anuncios:', error);
    res.status(500).json({ error: 'No se pudieron cargar los anuncios desde el servidor.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'No se encontró el anuncio solicitado.' });
    }

    const db = getDB();
    const doc = await db.collection('anuncios').findOne({ _id: new ObjectId(id) });
    if (!doc) {
      return res.status(404).json({ error: 'No se encontró el anuncio solicitado.' });
    }

    res.json(formatearAnuncio(doc));
  } catch (error) {
    console.error('Error al obtener el anuncio:', error);
    res.status(500).json({ error: 'No se pudo cargar este anuncio.' });
  }
});

router.post('/', upload.array('fotos', 10), async (req, res) => {
  try {
    const { titulo, nombre, edad, ubicacion, descripcion, alojamiento } = req.body;
    const ofrezco = normalizarLista(req.body.ofrezco);
    const busco = normalizarLista(req.body.busco);
    const archivos = req.files || [];

    if (!titulo || !nombre || !ubicacion || !alojamiento) {
      return res.status(400).json({ error: 'Faltan campos obligatorios del anuncio.' });
    }
    if (ofrezco.length === 0 || busco.length === 0) {
      return res.status(400).json({ error: 'Selecciona al menos una categoría en Ofrezco y Busco.' });
    }
    if (archivos.length === 0 || archivos.some((f) => !f.mimetype.startsWith('image/'))) {
      return res.status(400).json({ error: 'Debes subir al menos una imagen válida.' });
    }

    const urlsFotos = await Promise.all(archivos.map((archivo) => subirFotoAzure(archivo)));

    const nuevoAnuncio = {
      titulo: titulo.trim(),
      nombre: nombre.trim(),
      edad: Number(edad),
      ubicacion: ubicacion.trim(),
      descripcion: (descripcion || '').trim(),
      fotos: urlsFotos,
      ofrezco,
      busco,
      alojamiento,
      fechaCreacion: Date.now()
    };

    const db = getDB();
    const resultado = await db.collection('anuncios').insertOne(nuevoAnuncio);

    res.status(201).json(formatearAnuncio({ _id: resultado.insertedId, ...nuevoAnuncio }));
  } catch (error) {
    console.error('Error al publicar anuncio:', error);
    res.status(500).json({ error: 'No se pudo publicar el anuncio en el servidor.' });
  }
});

module.exports = router;