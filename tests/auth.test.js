/**
 * Authentication Routes Tests
 */

const request = require('supertest');
const app = require('../src/index');
const { User } = require('../src/models');

describe('Auth Routes', () => {
  const testUser = {
    email: 'test@example.com',
    password: 'TestPassword123',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+1234567890'
  };

  beforeEach(async () => {
    // Clean up before each test
    await User.destroy({ where: {} });
  });

  describe('POST /api/auth/sign-up', () => {
    it('should create a new user', async () => {
      const response = await request(app)
        .post('/api/auth/sign-up')
        .send(testUser)
        .expect(201);

      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should reject duplicate email', async () => {
      await request(app).post('/api/auth/sign-up').send(testUser);
      
      const response = await request(app)
        .post('/api/auth/sign-up')
        .send(testUser)
        .expect(409);

      expect(response.body.message).toContain('Email already registered');
    });

    it('should reject invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/sign-up')
        .send({ ...testUser, email: 'invalid-email' })
        .expect(400);

      expect(response.body.errors).toBeDefined();
    });

    it('should reject short password', async () => {
      const response = await request(app)
        .post('/api/auth/sign-up')
        .send({ ...testUser, password: 'short' })
        .expect(400);

      expect(response.body.errors).toBeDefined();
    });
  });

  describe('POST /api/auth/sign-in', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/sign-up').send(testUser);
    });

    it('should authenticate user with correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/sign-in')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(testUser.email);
    });

    it('should reject wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/sign-in')
        .send({
          email: testUser.email,
          password: 'WrongPassword123'
        })
        .expect(401);

      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should reject non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/sign-in')
        .send({
          email: 'nonexistent@example.com',
          password: testUser.password
        })
        .expect(401);

      expect(response.body.message).toContain('Invalid email or password');
    });
  });

  describe('GET /api/auth/me', () => {
    let token;

    beforeEach(async () => {
      const response = await request(app)
        .post('/api/auth/sign-up')
        .send(testUser);
      token = response.body.token;
    });

    it('should return current user', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.user.email).toBe(testUser.email);
    });

    it('should reject request without token', async () => {
      await request(app)
        .get('/api/auth/me')
        .expect(401);
    });

    it('should reject invalid token', async () => {
      await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});
