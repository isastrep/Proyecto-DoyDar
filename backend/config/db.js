
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const { MongoClient } = require('mongodb');

let db = null;

async function connectDB() {
  if (db) return db;

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  db = client.db(); 
  console.log('✅ Conectado a MongoDB Atlas (base de datos:', db.databaseName + ')');
  return db;
}

function getDB() {
  if (!db) {
    throw new Error('La base de datos aún no está inicializada. Llama primero a connectDB().');
  }
  return db;
}

module.exports = { connectDB, getDB };