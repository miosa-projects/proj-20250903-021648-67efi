const config = {
  development: {
    port: process.env.PORT || 5000,
    db: {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'chat_app',
      port: process.env.DB_PORT || 3306
    },
    jwt: {
      secret: process.env.JWT_SECRET || 'your-secret-key',
      expiresIn: '7d'
    },
    fileUpload: {
      maxFileSize: 10 * 1024 * 1024, // 10MB
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain']
    },
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000'
    }
  },
  production: {
    port: process.env.PORT || 5000,
    db: {
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT || 3306
    },
    jwt: {
      secret: process.env.JWT_SECRET,
      expiresIn: '7d'
    },
    fileUpload: {
      maxFileSize: 10 * 1024 * 1024,
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain']
    },
    cors: {
      origin: process.env.FRONTEND_URL
    }
  }
};

const env = process.env.NODE_ENV || 'development';
module.exports = config[env];