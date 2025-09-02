const request = require('supertest');
const { app } = require('../app');
const db = require('../utils/database');

describe('Chat Endpoints', () => {
  let authToken;
  let conversationId;

  beforeAll(async () => {
    await db.connectDB();
    
    // Register and login user
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'chattestuser',
        email: 'chat@test.com',
        password: 'password123'
      });
    
    authToken = res.body.token;
  });

  describe('POST /api/chat/conversations', () => {
    it('should create a new conversation', async () => {
      const res = await request(app)
        .post('/api/chat/conversations')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Group',
          participantIds: []
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('conversationId');
      conversationId = res.body.conversationId;
    });
  });

  describe('GET /api/chat/conversations', () => {
    it('should get user conversations', async () => {
      const res = await request(app)
        .get('/api/chat/conversations')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('conversations');
      expect(Array.isArray(res.body.conversations)).toBe(true);
    });
  });

  describe('POST /api/chat/conversations/:id/messages', () => {
    it('should send a message', async () => {
      const res = await request(app)
        .post(`/api/chat/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          content: 'Hello World!',
          messageType: 'text'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('messageId');
    });
  });
});