import { Router } from 'express';
import { createNote, listNoteFolders, type NoteData } from '../utils/appleScript';
import { listAllNotes, readNoteBody, parseNoteHtml } from '../utils/notesReader';

const router = Router();

// GET /api/notes - 列出所有备忘录
router.get('/', async (req, res) => {
  try {
    const notes = await listAllNotes();
    return res.json({ success: true, notes });
  } catch (error) {
    console.error('列出备忘录失败:', error);
    const message = error instanceof Error ? error.message : '列出备忘录失败';
    return res.status(500).json({ success: false, error: message });
  }
});

// GET /api/notes/folders - 列出备忘录文件夹
router.get('/folders', async (req, res) => {
  try {
    const result = await listNoteFolders();
    return res.json(result);
  } catch (error) {
    console.error('列出备忘录文件夹失败:', error);
    const message = error instanceof Error ? error.message : '列出备忘录文件夹失败';
    return res.status(500).json({ success: false, error: message, folders: [] });
  }
});

// GET /api/notes/:id - 读取指定备忘录并解析花费数据
router.get('/:id', async (req, res) => {
  try {
    const noteId = req.params.id;
    const html = await readNoteBody(noteId);
    const parsed = parseNoteHtml(html);
    return res.json({
      success: true,
      expenses: parsed.expenses,
      people: parsed.people,
      personCount: parsed.personCount,
    });
  } catch (error) {
    console.error('读取备忘录内容失败:', error);
    const message = error instanceof Error ? error.message : '读取备忘录内容失败';
    return res.status(500).json({ success: false, error: message });
  }
});

// POST /api/notes - 同步花费数据到Mac备忘录
router.post('/', async (req, res) => {
  try {
    const data = req.body as NoteData;
    const folderName = (req.body as { folderName?: string }).folderName;

    // 基本验证
    if (!data.title || !data.expenses || !Array.isArray(data.expenses)) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    if (data.expenses.length === 0) {
      return res.status(400).json({ error: '没有花费数据可同步' });
    }

    const result = await createNote(data, folderName);

    if (result.success) {
      return res.json({ success: true, message: result.message });
    } else {
      return res.status(500).json({ success: false, error: result.message });
    }
  } catch (error) {
    console.error('同步备忘录失败:', error);
    const message = error instanceof Error ? error.message : '同步备忘录失败';
    return res.status(500).json({ error: message });
  }
});

export default router;
