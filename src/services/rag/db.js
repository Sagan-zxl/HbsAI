// server/src/services/rag/db.js
// 文档元数据持久化层：documents 表操作
// Phase 2 替换 ingest.js 中的 docRegistry Map
import { supabaseAdmin } from '../supabase.js'
import { logger } from '../../utils/logger.js'

/**
 * 列出用户的所有文档
 * @param {string} userId
 * @param {{ category?: string }} options
 * @returns {Promise<Array>}
 */
export async function listDocuments(userId, { category } = {}) {
  let query = supabaseAdmin
    .from('documents')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (category) {
    query = query.eq('category', category)
  }

  const { data, error } = await query

  if (error) {
    logger.error('db: listDocuments error', { error: error.message })
    return []
  }

  return data.map(doc => ({
    id:         doc.id,
    userId:     doc.user_id,
    title:      doc.title,
    fileName:   doc.file_name,
    fileSize:   doc.file_size,
    fileType:   doc.file_type,
    category:   doc.category,
    chunkCount: doc.chunk_count,
    status:     doc.status,
    preview:    doc.preview,
    createdAt:  doc.created_at,
    updatedAt:  doc.updated_at,
  }))
}

/**
 * 获取单个文档
 * @param {string} docId
 * @returns {Promise<object|null>}
 */
export async function getDocument(docId) {
  const { data, error } = await supabaseAdmin
    .from('documents')
    .select('*')
    .eq('id', docId)
    .single()

  if (error || !data) return null

  return {
    id:         data.id,
    userId:     data.user_id,
    title:      data.title,
    fileName:   data.file_name,
    fileSize:   data.file_size,
    fileType:   data.file_type,
    category:   data.category,
    chunkCount: data.chunk_count,
    status:     data.status,
    preview:    data.preview,
    createdAt:  data.created_at,
    updatedAt:  data.updated_at,
  }
}

/**
 * 插入文档记录（入库后调用）
 * @param {string} userId
 * @param {object} docMeta
 * @returns {Promise<string>}  document UUID
 */
export async function saveDocument(userId, docMeta) {
  const { data, error } = await supabaseAdmin
    .from('documents')
    .insert({
      id:          docMeta.id,       // 使用 ingest.js 生成的 docId 作为 UUID
      user_id:     userId,
      title:       docMeta.title,
      file_name:   docMeta.fileName,
      file_size:   docMeta.fileSize,
      file_type:   docMeta.fileType,
      category:    docMeta.category,
      chunk_count: docMeta.chunks,
      status:      'ready',
      preview:     docMeta.preview,
    })
    .select('id')
    .single()

  if (error) {
    logger.error('db: saveDocument error', { error: error.message })
    throw error
  }
  return data.id
}

/**
 * 更新文档状态
 * @param {string} docId
 * @param {{ status?: string, chunk_count?: number }} updates
 */
export async function updateDocument(docId, updates = {}) {
  const { error } = await supabaseAdmin
    .from('documents')
    .update(updates)
    .eq('id', docId)

  if (error) {
    logger.error('db: updateDocument error', { error: error.message })
  }
}

/**
 * 删除文档
 * @param {string} docId
 */
export async function deleteDocumentRecord(docId) {
  const { error } = await supabaseAdmin
    .from('documents')
    .delete()
    .eq('id', docId)

  if (error) {
    logger.error('db: deleteDocumentRecord error', { error: error.message })
    throw error
  }
}

/**
 * 获取所有分类
 * @param {string} userId
 * @returns {Promise<Array<{value: string, label: string}>>}
 */
export async function listCategories(userId) {
  const { data, error } = await supabaseAdmin
    .from('documents')
    .select('category')
    .eq('user_id', userId)

  if (error) return []

  const cats = [...new Set((data || []).map(r => r.category))]
  return [
    { value: '', label: '全部文档' },
    ...cats.map(c => ({ value: c, label: c })),
  ]
}
