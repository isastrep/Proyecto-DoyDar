const { BlobServiceClient } = require('@azure/storage-blob');
const path = require('path');

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
const containerName = process.env.AZURE_BLOB_CONTAINER || 'imagenes';

if (!connectionString) {
  throw new Error('Falta AZURE_STORAGE_CONNECTION_STRING en el archivo .env');
}

const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
const containerClient = blobServiceClient.getContainerClient(containerName);

async function initAzureContainer() {
  await containerClient.createIfNotExists({ access: 'blob' });
  console.log(`✅ Contenedor de Azure Blob listo: "${containerName}"`);
}

async function subirFotoAzure(file) {
  const extension = path.extname(file.originalname) || '.jpg';
  const nombreUnico = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${extension}`;
  const blockBlobClient = containerClient.getBlockBlobClient(nombreUnico);

  await blockBlobClient.uploadData(file.buffer, {
    blobHTTPHeaders: { blobContentType: file.mimetype }
  });

  return blockBlobClient.url;
}

module.exports = { initAzureContainer, subirFotoAzure };