// server/src/services/rag/ingest.js
// 文档入库：上传 → 读取文本 → 分片 → 向量化 → 存入 Chroma
// Phase 2 注意：文档元数据已迁移到 Supabase documents 表（由路由层处理）
import fs from 'fs/promises'
import path from 'path'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { Chroma } from '@langchain/community/vectorstores/chroma'
import { embeddings } from '../model.js'
import { config } from '../../config/index.js'
import { logger } from '../../utils/logger.js'

const COLLECTION = 'workmind-knowledge'

// ── 向量库单例 ─────────────────────────────────────────────────
let vectorStore = null

export async function getVectorStore() {
  if (vectorStore) return vectorStore

  if (!embeddings) {
    throw new Error('未配置 OPENAI_API_KEY，无法使用 RAG 功能')
  }

  try {
    vectorStore = await Chroma.fromExistingCollection(embeddings, {
      collectionName: COLLECTION,
      url: config.chroma.url,
    })
    logger.info('rag: connected to existing collection')
  } catch {
    vectorStore = new Chroma(embeddings, {
      collectionName: COLLECTION,
      url: config.chroma.url,
    })
    logger.info('rag: created new collection')
  }

  return vectorStore
}

// ── 文本提取：根据文件类型读取内容 ───────────────────────────
async function extractText(filePath, mimeType) {
  const ext = path.extname(filePath).toLowerCase()

  if (ext === '.txt' || ext === '.md') {
    return fs.readFile(filePath, 'utf-8')
  }

  if (ext === '.pdf') {
    try {
      const pdfParse = (await import('pdf-parse')).default
      const buffer = await fs.readFile(filePath)
      const data = await pdfParse(buffer)
      return data.text
    } catch (e) {
      logger.warn('pdf-parse not installed, reading as text', { error: e.message })
      return fs.readFile(filePath, 'utf-8')
    }
  }

  return fs.readFile(filePath, 'utf-8')
}

// ── 核心：文档入库 ─────────────────────────────────────────────
// 注意：此函数仅处理 Chroma 向量存储，文档元数据由路由层写入 Supabase
/**
 * @param {object} params
 * @param {string} params.filePath
 * @param {string} params.fileName
 * @param {string} params.title
 * @param {string} params.category
 * @param {string} params.mimeType
 * @returns {Promise<{docId, chunks, chars, preview, uploadedAt}>}
 */
export async function ingestDocument({ filePath, fileName, title, category = '通用', mimeType }) {
  const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

  logger.info('rag: ingesting document', { docId, title, category })

  const rawText = await extractText(filePath, mimeType)
  if (!rawText.trim()) {
    throw new Error('文档内容为空，无法处理')
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize:    500,
    chunkOverlap: 50,
    separators: ['\n\n', '\n', '。', '；', '，', ' ', ''],
  })

  const chunks = await splitter.createDocuments(
    [rawText],
    [{
      docId,
      title:      title || fileName,
      category,
      fileName,
      uploadedAt: new Date().toISOString(),
    }]
  )

  logger.info('rag: document split', { docId, chunks: chunks.length })

  const vs = await getVectorStore()
  await vs.addDocuments(chunks)

  // 清理临时文件
  await fs.unlink(filePath).catch(() => {})

  logger.info('rag: ingest complete', { docId, chunks: chunks.length })
  return {
    docId,
    title:      title || fileName,
    fileName,
    category,
    chunks:     chunks.length,
    chars:      rawText.length,
    uploadedAt: new Date().toISOString(),
    preview:    rawText.slice(0, 120).replace(/\n/g, ' ') + '...',
  }
}

// ── 删除文档（仅从 Chroma 删除，向量库不保留元数据）────────────
export async function deleteDocument(docId) {
  const vs = await getVectorStore()
  await vs.delete({ filter: { docId } })
  logger.info('rag: document deleted from chroma', { docId })
}
