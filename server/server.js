require('dotenv').config();
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`BugTrace API running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start BugTrace server:', err.message);
    process.exit(1);
  }
}

startServer();
