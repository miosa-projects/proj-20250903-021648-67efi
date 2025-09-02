const db = require('./database');

const connectedUsers = new Map();

const handleSocketConnection = (socket) => {
  console.log(`User ${socket.username} connected`);

  // Update user online status
  db.query('UPDATE users SET is_online = TRUE WHERE id = ?', [socket.userId]);
  
  // Add to connected users
  connectedUsers.set(socket.userId, socket.id);

  // Join user to their conversations
  db.query(`
    SELECT conversation_id 
    FROM conversation_participants 
    WHERE user_id = ? AND left_at IS NULL
  `, [socket.userId]).then(([conversations]) => {
    conversations.forEach(conv => {
      socket.join(conv.conversation_id);
    });
  });

  // Handle typing indicator
  socket.on('typing', ({ conversationId, isTyping }) => {
    socket.to(conversationId).emit('userTyping', {
      userId: socket.userId,
      username: socket.username,
      isTyping
    });
  });

  // Handle message read
  socket.on('messageRead', ({ messageId, conversationId }) => {
    socket.to(conversationId).emit('messageRead', {
      messageId,
      userId: socket.userId
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User ${socket.username} disconnected`);
    connectedUsers.delete(socket.userId);
    
    db.query('UPDATE users SET is_online = FALSE, last_seen = CURRENT_TIMESTAMP WHERE id = ?', [socket.userId]);
    
    // Notify others about offline status
    socket.broadcast.emit('userOffline', {
      userId: socket.userId,
      lastSeen: new Date()
    });
  });

  // Handle online status
  socket.emit('onlineUsers', Array.from(connectedUsers.keys()));
  socket.broadcast.emit('userOnline', { userId: socket.userId });
};

module.exports = { handleSocketConnection, connectedUsers };