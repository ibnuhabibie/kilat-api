# Kilat API

A headless CMS and web builder API built with Fastify, Better Auth, and Drizzle ORM.

## Features

- 🚀 **Fast API** - Built with Fastify for high performance
- 🔐 **Authentication** - Better Auth with email/password and OAuth support
- 📊 **Database** - PostgreSQL with Drizzle ORM
- 🏢 **Multi-tenancy** - Workspace-based organization
- 📝 **Headless CMS** - Flexible content types and entries
- 🎨 **Web Builder** - Page and component management
- 📁 **Media Management** - S3 integration for file storage

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Fastify
- **Authentication**: Better Auth
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Storage**: S3-compatible object storage

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- S3-compatible storage (optional, for media uploads)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and configure:
- `DATABASE_URL` - PostgreSQL connection string
- `BETTER_AUTH_SECRET` - Random secret key for auth
- `BETTER_AUTH_URL` - Your API URL
- S3 credentials (if using media uploads)

3. Generate and run database migrations:
```bash
npm run db:generate
npm run db:push
```

4. Start the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## Database Schema

### Core Tables

- **users** - User accounts
- **sessions** - Authentication sessions
- **accounts** - OAuth provider accounts
- **workspaces** - Multi-tenant workspaces
- **workspace_members** - Workspace membership and roles

### CMS Tables

- **content_types** - Define content structures
- **content_entries** - Actual content data
- **media_assets** - File uploads and S3 references

### Web Builder Tables

- **pages** - Website pages with builder content
- **components** - Reusable UI components

## API Endpoints

### Authentication
- `POST /api/auth/sign-up` - Create new account
- `POST /api/auth/sign-in` - Sign in
- `POST /api/auth/sign-out` - Sign out
- `GET /api/auth/session` - Get current session

### Workspaces
- `GET /api/workspaces` - List workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/workspaces/:id` - Get workspace
- `PATCH /api/workspaces/:id` - Update workspace
- `DELETE /api/workspaces/:id` - Delete workspace

### Content (CMS)
- `GET /api/content/types` - List content types
- `POST /api/content/types` - Create content type
- `GET /api/content/entries` - List entries
- `POST /api/content/entries` - Create entry
- `GET /api/content/entries/:id` - Get entry
- `PATCH /api/content/entries/:id` - Update entry
- `DELETE /api/content/entries/:id` - Delete entry

### Media
- `GET /api/media` - List media assets
- `POST /api/media/upload` - Upload file
- `DELETE /api/media/:id` - Delete asset

### Pages (Web Builder)
- `GET /api/pages` - List pages
- `POST /api/pages` - Create page
- `GET /api/pages/:id` - Get page
- `PATCH /api/pages/:id` - Update page
- `DELETE /api/pages/:id` - Delete page

### Components
- `GET /api/components` - List components
- `POST /api/components` - Create component
- `GET /api/components/:id` - Get component
- `PATCH /api/components/:id` - Update component
- `DELETE /api/components/:id` - Delete component

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Run production server
- `npm run db:generate` - Generate database migrations
- `npm run db:push` - Push schema changes to database
- `npm run db:studio` - Open Drizzle Studio (database GUI)

## Project Structure

```
kilat-api/
├── src/
│   ├── auth/          # Better Auth configuration
│   ├── db/            # Database schema and connection
│   │   ├── schema.ts  # Drizzle schema definitions
│   │   └── index.ts   # Database client
│   └── index.ts       # Main server file
├── drizzle/           # Generated migrations
├── .env.example       # Environment variables template
├── drizzle.config.ts  # Drizzle Kit configuration
├── tsconfig.json      # TypeScript configuration
└── package.json       # Dependencies and scripts
```

## Development

The API is set up with:
- TypeScript for type safety
- ESM modules
- Hot reload with tsx
- Structured logging with Fastify
- Database migrations with Drizzle Kit

## Next Steps

1. Implement route handlers for workspaces, content, media, pages, and components
2. Add middleware for authentication and authorization
3. Set up S3 integration for media uploads
4. Add input validation with Zod
5. Implement rate limiting
6. Add API documentation with Swagger/OpenAPI
7. Set up testing with Vitest

## License

ISC
