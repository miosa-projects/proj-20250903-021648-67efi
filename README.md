# Real-time Chat Application

A full-featured real-time chat application built with Node.js, Express, Socket.IO, and MySQL.

## Features

- **Real-time messaging** with WebSocket support
- **User authentication** with JWT tokens
- **Message history** with pagination
- **Typing indicators** to show when users are typing
- **Online presence** to see who's online
- **File sharing** for images and documents
- **Emoji reactions** on messages
- **Group conversations** support
- **Message replies** and threading
- **Responsive design** for mobile and desktop

## Tech Stack

- **Backend**: Node.js, Express, Socket.IO
- **Database**: MySQL
- **Authentication**: JWT tokens
- **File Storage**: Local filesystem (configurable for S3)
- **Testing**: Jest, Supertest
- **Deployment**: Docker, Docker Compose

## Prerequisites

- Node.js 16+
- MySQL 8.0+
- Docker (optional)

## Installation

### Local Development

1. Clone the repository:
```bash
git clone <repository-url>
cd realtime-chat
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Set up the database:
```bash
# Create MySQL database
mysql -u root -p < schema.sql

# Or use Docker Compose
docker-compose up db
```

5. Run migrations:
```bash
npm run migrate
```

6. Start the development server:
```bash
npm run dev
```

### Docker Setup

1. Build and run with Docker Compose:
```bash
docker-compose up --build
```

2. The application will be available at:
- API: http://localhost:5000
- MySQL: localhost:3306
- Redis: localhost:6379

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Chat
- `GET /api/chat/conversations` - Get user conversations
- `POST /api/chat/conversations` - Create new conversation
- `GET /api/chat/conversations/:id/messages` - Get messages