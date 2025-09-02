const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const db = require('../utils/database');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user's conversations
router.get('/conversations', auth, async (req, res) => {
  try {
    const [conversations] = await db.query(`
      SELECT 
        c.id,
        c.name,
        c.is_group,
        c.created_at,
        (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) as message_count,
        (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
        (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at
      FROM conversations c
      JOIN conversation_participants cp ON c.id = cp.conversation_id
      WHERE cp.user_id = ? AND cp.left_at IS NULL
      ORDER BY last_message_at DESC
    `, [req.userId]);

    res.json({ conversations });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create conversation
router.post('/conversations', auth, [
  body('name').optional().isLength({ min: 1, max: 255 }),
  body('participantIds').isArray({ min: 1 }).withMessage('At least one participant required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, participantIds } = req.body;
  const isGroup = participantIds.length > 1;

  try {
    const conversationId = uuidv4();
    
    // Create conversation
    await db.query(
      'INSERT INTO conversations (id, name, is_group, created_by) VALUES (?, ?, ?, ?)',
      [conversationId, isGroup ? name : null, isGroup, req.userId]
    );

    // Add participants
    const participants = [req.userId, ...participantIds];
    for (const userId of participants) {
      await db.query(
        'INSERT INTO conversation_participants (id, conversation_id, user_id, is_admin) VALUES (?, ?, ?, ?)',
        [uuidv4(), conversationId, userId, userId === req.userId]
      );
    }

    res.status(201).json({ conversationId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get messages
router.get('/conversations/:id/messages', auth, async (req, res) => {
  const { id: conversationId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  try {
    // Check if user is participant
    const [participants] = await db.query(
      'SELECT * FROM conversation_participants WHERE conversation_id = ? AND user_id = ? AND left_at IS NULL',
      [conversationId, req.userId]
    );

    if (participants.length === 0) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const [messages] = await db.query(`
      SELECT 
        m.id,
        m.content,
        m.message_type,
        m.file_url,
        m.file_name,
        m.file_size,
        m.created_at,
        u.id as sender_id,
        u.username as sender_username,
        u.avatar_url as sender_avatar,
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'emoji', r.emoji,
            'userId', r.user_id,
            'username', ru.username
          )
        ) as reactions
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      LEFT JOIN message_reactions r ON m.id = r.message_id
      LEFT JOIN users ru ON r.user_id = ru.id
      WHERE m.conversation_id = ?
      GROUP BY m.id
      ORDER BY m.created_at DESC
      LIMIT ? OFFSET ?
    `, [conversationId, parseInt(limit), parseInt(offset)]);

    res.json({ messages: messages.reverse() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Send message
router.post('/conversations/:id/messages', auth, [
  body('content').optional().isLength({ min: 1, max: 2000 }),
  body('messageType').isIn(['text', 'image', 'file']).withMessage('Invalid message type')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id: conversationId } = req.params;
  const { content, messageType, fileUrl, fileName, fileSize, replyToId } = req.body;

  try {
    // Check if user is participant
    const [participants] = await db.query(
      'SELECT * FROM conversation_participants WHERE conversation_id = ? AND user_id = ? AND left_at IS NULL',
      [conversationId, req.userId]
    );

    if (participants.length === 0) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const messageId = uuidv4();
    await db.query(
      `INSERT INTO messages (id, conversation_id, sender_id, content, message_type, file_url, file_name, file_size, reply_to_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [messageId, conversationId, req.userId, content, messageType, fileUrl, fileName, fileSize, replyToId]
    );

    res.status(201).json({ messageId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add reaction
router.post('/messages/:id/reactions', auth, [
  body('emoji').isLength({ min: 1, max: 10 }).withMessage('Invalid emoji')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id: messageId } = req.params;
  const { emoji } = req.body;

  try {
    const reactionId = uuidv4();
    await db.query(
      'INSERT INTO message_reactions (id, message_id, user_id, emoji) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE emoji = ?',
      [reactionId, messageId, req.userId, emoji, emoji]
    );

    res.status(201).json({ reactionId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(200).json({ message: 'Reaction updated' });
    }
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove reaction
router.delete('/messages/:id/reactions/:emoji', auth, async (req, res) => {
  const { id: messageId, emoji } = req.params;

  try {
    await db.query(
      'DELETE FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?',
      [messageId, req.userId, decodeURIComponent(emoji)]
    );

    res.json({ message: 'Reaction removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;