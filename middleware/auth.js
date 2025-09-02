const jwt = require('jsonwebtoken');
const db = require('../utils/database');

const authenticate = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [decoded.userId]);
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const authenticateSocket = async (socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication error'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [users] = await db.query('SELECT id, username FROM users WHERE id = ?', [decoded.userId]);
    
    if (users.length === 0) {
      return next(new Error('Authentication error'));
    }

    socket.userId = decoded.userId;
    socket.username = users[0].username;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
};

module.exports = { authenticate, authenticateSocket };