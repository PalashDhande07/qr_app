const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const createApp = require('../src/app');
const { connectDatabase } = require('../src/config/db');
const { configureCloudinary } = require('../src/config/cloudinary');

const app = createApp();
let initPromise = null;

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDatabase();
      configureCloudinary();
    })();
  }
  return initPromise;
}

module.exports = async (req, res) => {
  await ensureInitialized();
  return app(req, res);
};
