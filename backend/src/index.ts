import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { importCSVHandler } from './controllers/importController';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Multer setup for memory storage file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB file limit
  }
});

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the GrowEasy CSV Importer API Server!',
    documentation: 'https://github.com/Shambhavijha19/sde-assignment-csv-importer',
    health: '/api/health'
  });
});

app.post('/api/import', upload.single('file'), importCSVHandler);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    mockMode: process.env.MOCK_MODE === 'true' || (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY)
  });
});

// Start Server
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(` GrowEasy CSV Importer Backend running on port ${PORT} `);
    console.log(` Health check: http://localhost:${PORT}/api/health `);
    console.log(`===============================================`);
  });
}

export default app;
