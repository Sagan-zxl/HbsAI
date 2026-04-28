// server/src/routes/knowledge.js
// 知识库路由：文档管理（上传/列表/删除）+ RAG 问答（流式）
// Phase 2: 文档元数据持久化到 Supabase
import express from 'express'
import multer from 'multer'
import path from 'path'
import { ingestDocument, deleteDocument } from '../services/rag/ingest.js'
import { ragQueryStream } from '../services/rag/query.js'
import {
  listDocuments,
  deleteDocumentRecord,
  listCategories,
  saveDocument,
} from '../services/rag/db.js'
import { rateLimiter } from '../middleware/index.js'
import { authMiddleware } from '../middleware/auth.js'
import { sendSseError } from '../utils/errors.js'
import { logger } from '../utils/logger.js'

export const knowledgeRouter = express.Router()

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, './uploads/'),
    filename:    (req, file, cb) => {
      const ext  = path.extname(file.originalname)
      const name = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`
      cb(null, name)
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.txt', '.md', '.pdf']
    const ext = path.extname(file.originalname).toLowerCase()
    if (allowed.includes(ext)) {
      cb(null, true)
    } else {
      cb(new Error(`不支持的文件格式 ${ext}，只支持 ${allowed.join(', ')}`))
    }
  },
})

// ── POST /api/knowledge/documents ─────────────────────────────
knowledgeRouter.post('/documents', authMiddleware, rateLimiter, async (req, res) => {
  upload.single('file')(req, res, async (uploadErr) => {
    try {
      let docMeta
      const userId = req.user.userId

      if (req.file) {
        docMeta = await ingestDocument({
          filePath: req.file.path,
          fileName: req.file.originalname,
          title:    req.body.title || req.file.originalname.replace(/\.[^.]+$/, ''),
          category: req.body.category || '通用',
          mimeType: req.file.mimetype,
        })
        // 持久化文档元数据到数据库
        await saveDocument(userId, {
          ...docMeta,
          fileSize: req.file.size,
          fileType: req.file.mimetype,
        })
      } else if (req.body.content) {
        const fs = await import('fs/promises')
        const tmpPath = `./uploads/tmp_${Date.now()}.txt`
        await fs.writeFile(tmpPath, req.body.content, 'utf-8')

        try {
          docMeta = await ingestDocument({
            filePath: tmpPath,
            fileName: (req.body.title || '文本内容') + '.txt',
            title:    req.body.title || '未命名文档',
            category: req.body.category || '通用',
            mimeType: 'text/plain',
          })
          await saveDocument(userId, docMeta)
        } finally {
          await fs.unlink(tmpPath).catch(() => {})
        }
      } else {
        return res.status(400).json({ error: { message: '请上传文件或提供文本内容' } })
      }

      res.json({ success: true, document: docMeta })
    } catch (err) {
      logger.error('knowledge: ingest error', { error: err.message })
      res.status(500).json({ error: { message: err.message || '文档处理失败' } })
    }
  })
})

// ── GET /api/knowledge/documents ──────────────────────────────
knowledgeRouter.get('/documents', authMiddleware, async (req, res) => {
  const userId = req.user.userId
  const { category } = req.query
  try {
    const documents = await listDocuments(userId, { category })
    res.json({ documents })
  } catch (err) {
    logger.error('knowledge: list documents error', { error: err.message })
    res.json({ documents: [] })
  }
})

// ── DELETE /api/knowledge/documents/:docId ─────────────────────
knowledgeRouter.delete('/documents/:docId', authMiddleware, async (req, res) => {
  try {
    // 1. 从 Chroma 删除向量
    await deleteDocument(req.params.docId)
    // 2. 从数据库删除记录
    await deleteDocumentRecord(req.params.docId)
    res.json({ success: true })
  } catch (err) {
    logger.error('knowledge: delete document error', { error: err.message })
    res.status(404).json({ error: { message: err.message } })
  }
})

// ── POST /api/knowledge/query/stream ──────────────────────────
knowledgeRouter.post('/query/stream', authMiddleware, rateLimiter, async (req, res) => {
  const { question, category } = req.body

  if (!question?.trim()) {
    return res.status(400).json({ error: { message: '问题不能为空' } })
  }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')

  const send = (event, data) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    }
  }

  try {
    send('status', { message: '正在检索相关文档...' })

    const { sources, streamAnswer } = await ragQueryStream(question, { category })

    send('sources', { sources })

    if (!sources.length) {
      send('token', { token: '知识库中未找到相关内容，请尝试上传相关文档后再提问。' })
      send('done', {})
      return res.end()
    }

    send('status', { message: '正在生成回答...' })

    for await (const token of streamAnswer()) {
      send('token', { token })
    }

    send('done', {})
    logger.info('knowledge: query done', {
      question: question.slice(0, 40),
      sources:  sources.length,
    })
  } catch (err) {
    logger.error('knowledge: query error', { error: err.message })
    sendSseError(res, err)
  } finally {
    if (!res.writableEnded) res.end()
  }
})

// ── GET /api/knowledge/categories ─────────────────────────────
knowledgeRouter.get('/categories', authMiddleware, async (req, res) => {
  const userId = req.user.userId
  try {
    const categories = await listCategories(userId)
    res.json({ categories })
  } catch (err) {
    logger.error('knowledge: list categories error', { error: err.message })
    res.json({ categories: [{ value: '', label: '全部文档' }] })
  }
})
