const request = require('supertest');
const { app } = require('../app');
const db = require('../utils/database');

describe('Auth Endpoints', () => {
  beforeAll(async () => {
    await db.connectDB();
  });

  afterAll(async () => {
    await db.query('DELETE FROM users WHERE username LIKE "testuser%"');
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser123',
          email: 'test@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('username', 'testuser123');
    });

    it('should not register user with existing username', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser123',
          email: 'test2@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testuser123',
          password: 'password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    it('should not login with invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testuser123',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(401);
    });
  });
});