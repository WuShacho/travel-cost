import { Router } from 'express';
import multer from 'multer';
import { recognizeImage } from '../utils/ocr';

const router = Router();

// 配置multer：内存存储，限制5MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('只支持图片文件'));
    }
  },
});

// POST /api/ocr - 上传图片进行OCR识别
router.post('/', upload.array('images', 10), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: '请上传至少一张图片' });
    }

    const allResults = [];

    for (const file of files) {
      const result = await recognizeImage(file.buffer);
      allResults.push({
        fileName: file.originalname,
        items: result.items,
        rawText: result.rawText,
      });
    }

    return res.json({
      success: true,
      results: allResults,
    });
  } catch (error) {
    console.error('OCR识别失败:', error);
    const message = error instanceof Error ? error.message : 'OCR识别失败';
    return res.status(500).json({ error: message });
  }
});

export default router;
