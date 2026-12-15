const express = require('express');
const crypto = require('crypto');
const { getDB } = require('../config/db');

const router = express.Router();
const ITERACIONES_HASH = 210000;

function derivarVerificador(contrasena, saltHex) {
  return new Promise((resolve, reject) => {
    const saltBuffer = Buffer.from(saltHex, 'hex');
    crypto.pbkdf2(contrasena, saltBuffer, ITERACIONES_HASH, 32, 'sha256', (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}


router.post('/registro', async (req, res) => {
  try {
    const usuario = String(req.body.usuario || '').trim().toLowerCase();
    const contrasena = String(req.body.contrasena || '');

    if (!usuario || !contrasena) {
      return res.status(400).json({ error: 'Completa el usuario y la contraseña.' });
    }

    const db = getDB();
    const existente = await db.collection('usuarios').findOne({ usuario });
    if (existente) {
      return res.status(409).json({ error: 'Ese usuario ya existe.' });
    }

    const salt = crypto.randomBytes(32).toString('hex');
    const verificador = await derivarVerificador(contrasena, salt);

    await db.collection('usuarios').insertOne({
      usuario,
      salt,
      verificador,
      fechaCreacion: Date.now()
    });

    res.status(201).json({ mensaje: 'Cuenta creada correctamente.', usuario });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'No se pudo crear la cuenta en el servidor.' });
  }
});


router.post('/login', async (req, res) => {
  try {
    const usuario = String(req.body.usuario || '').trim().toLowerCase();
    const contrasena = String(req.body.contrasena || '');

    if (!usuario || !contrasena) {
      return res.status(400).json({ error: 'Usuario o contraseña incorrecto' });
    }

    const db = getDB();
    const cuenta = await db.collection('usuarios').findOne({ usuario });
    if (!cuenta) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrecto' });
    }

    const verificadorCalculado = await derivarVerificador(contrasena, cuenta.salt);
    const esValida = crypto.timingSafeEqual(
      Buffer.from(verificadorCalculado, 'hex'),
      Buffer.from(cuenta.verificador, 'hex')
    );

    if (!esValida) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrecto' });
    }

    res.json({ mensaje: 'Inicio de sesión correcto.', usuario: cuenta.usuario });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'No se pudo iniciar sesión en el servidor.' });
  }
});

module.exports = router;