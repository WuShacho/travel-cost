import { Router } from 'express';
import { getExchangeRate, getCurrencyList } from '../utils/exchangeRate';

const router = Router();

// GET /api/rates/currencies - 获取支持的货币列表
router.get('/currencies', (req, res) => {
  try {
    const currencies = getCurrencyList();
    return res.json({ success: true, currencies });
  } catch (error) {
    return res.status(500).json({ error: '获取货币列表失败' });
  }
});

// GET /api/rates?from=USD&to=CNY - 获取汇率
router.get('/', async (req, res) => {
  try {
    const from = (req.query.from as string || 'USD').toUpperCase();
    const to = (req.query.to as string || 'CNY').toUpperCase();

    const rate = await getExchangeRate(from, to);
    return res.json({
      success: true,
      from,
      to,
      rate,
    });
  } catch (error) {
    console.error('获取汇率失败:', error);
    const message = error instanceof Error ? error.message : '获取汇率失败';
    return res.status(500).json({ error: message });
  }
});

export default router;
