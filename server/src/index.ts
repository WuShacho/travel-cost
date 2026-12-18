import express from 'express';
import cors from 'cors';
import ocrRoutes from './routes/ocr';
import ratesRoutes from './routes/rates';
import notesRoutes from './routes/notes';

const app = express();
const PORT = 3001;

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 路由
app.use('/api/ocr', ocrRoutes);
app.use('/api/rates', ratesRoutes);
app.use('/api/notes', notesRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`服务器已启动: http://localhost:${PORT}`);
});
