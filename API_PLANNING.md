# Kilat API - Technical Planning Document

## Overview

This document outlines the API design for the Kilat headless CMS and web builder platform.

## Architecture

### Technology Stack
- **Server**: Fastify (high-performance Node.js framework)
- **Authentication**: Better Auth (modern auth library)
- **Database**: PostgreSQL with Drizzle ORM
- **Storage**: S3-compatible object storage
- **Language**: TypeScript

### Design Principles
1. **Multi-tenancy**: Workspace-based isolation
2. **RESTful API**: Standard HTTP methods and status codes
3. **Type Safety**: Full TypeScript coverage
4. **Security**: JWT-based authentication, role-based access control
5. **Performance**: Optimized queries, caching strategies

## Data Models

### Authentication & Users

#### User
```typescript
{
  id: UUID
  email: string (unique)
  name: string?
  emailVerified: boolean
  image: string?
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Session
```typescript
{
  id: UUID
  userId: UUID (FK)
  expiresAt: timestamp
  token: string (unique)
  createdAt: timestamp
}
```

#### Account (OAuth)
```typescript
{
  id: UUID
  userId: UUID (FK)
  provider: string
  providerAccountId: string
  refreshToken: string?
  accessToken: string?
  expiresAt: timestamp?
  createdAt: timestamp
}
```

### Multi-tenancy

#### Workspace
```typescript
{
  id: UUID
  name: string
  slug: string (unique)
  ownerId: UUID (FK)
  settings: JSON
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### WorkspaceMember
```typescript
{
  id: UUID
  workspaceId: UUID (FK)
  userId: UUID (FK)
  role: 'owner' | 'admin' | 'editor' | 'member'
  createdAt: timestamp
}
```

**Roles**:
- `owner`: Full control, can delete workspace
- `admin`: Manage members, settings, all content
- `editor`: Create/edit content, pages, components
- `member`: View-only access

### Headless CMS

#### ContentType
```typescript
{
  id: UUID
  workspaceId: UUID (FK)
  name: string
  slug: string
  description: string?
  schema: JSON // JSON Schema definition
  settings: JSON
  createdAt: timestamp
  updatedAt: timestamp
}
```

**Schema Example**:
```json
{
  "fields": [
    {
      "name": "title",
      "type": "text",
      "required": true,
      "validation": { "maxLength": 200 }
    },
    {
      "name": "content",
      "type": "richtext",
      "required": true
    },
    {
      "name": "author",
      "type": "reference",
      "contentType": "authors"
    },
    {
      "name": "tags",
      "type": "array",
      "itemType": "text"
    },
    {
      "name": "featuredImage",
      "type": "media"
    }
  ]
}
```

**Supported Field Types**:
- `text`: Short text
- `textarea`: Long text
- `richtext`: Rich text editor
- `number`: Integer or float
- `boolean`: True/false
- `date`: Date/datetime
- `media`: Reference to media asset
- `reference`: Reference to another entry
- `array`: Array of values
- `json`: Custom JSON data

#### ContentEntry
```typescript
{
  id: UUID
  contentTypeId: UUID (FK)
  workspaceId: UUID (FK)
  data: JSON // Actual content matching schema
  status: 'draft' | 'published' | 'archived'
  publishedAt: timestamp?
  createdBy: UUID (FK)
  updatedBy: UUID? (FK)
  createdAt: timestamp
  updatedAt: timestamp
}
```

**Data Example**:
```json
{
  "title": "Getting Started with Kilat CMS",
  "content": "<p>Welcome to Kilat...</p>",
  "author": "uuid-of-author-entry",
  "tags": ["tutorial", "cms"],
  "featuredImage": "uuid-of-media-asset"
}
```

### Media Management

#### MediaAsset
```typescript
{
  id: UUID
  workspaceId: UUID (FK)
  name: string
  fileName: string
  mimeType: string
  size: number (bytes)
  url: string (S3 URL)
  s3Key: string
  metadata: JSON
  uploadedBy: UUID (FK)
  createdAt: timestamp
}
```

**Metadata Example**:
```json
{
  "width": 1920,
  "height": 1080,
  "alt": "Hero image",
  "caption": "Beautiful landscape"
}
```

### Web Builder

#### Page
```typescript
{
  id: UUID
  workspaceId: UUID (FK)
  title: string
  slug: string
  content: JSON // Page builder structure
  seo: JSON
  status: 'draft' | 'published' | 'archived'
  publishedAt: timestamp?
  createdBy: UUID (FK)
  updatedBy: UUID? (FK)
  createdAt: timestamp
  updatedAt: timestamp
}
```

**Content Structure**:
```json
{
  "blocks": [
    {
      "id": "block-1",
      "type": "hero",
      "props": {
        "title": "Welcome",
        "subtitle": "Build amazing sites",
        "backgroundImage": "uuid-of-media",
        "ctaText": "Get Started",
        "ctaLink": "/signup"
      }
    },
    {
      "id": "block-2",
      "type": "features",
      "props": {
        "items": [
          {
            "icon": "rocket",
            "title": "Fast",
            "description": "Lightning fast performance"
          }
        ]
      }
    }
  ]
}
```

**SEO Example**:
```json
{
  "title": "Home - Kilat CMS",
  "description": "Build amazing websites with Kilat",
  "keywords": ["cms", "web builder"],
  "ogImage": "uuid-of-media",
  "canonical": "https://example.com/"
}
```

#### Component
```typescript
{
  id: UUID
  workspaceId: UUID (FK)
  name: string
  category: string?
  content: JSON // Component structure
  thumbnail: string?
  isGlobal: boolean
  createdBy: UUID (FK)
  createdAt: timestamp
  updatedAt: timestamp
}
```

**Component Example**:
```json
{
  "type": "card",
  "props": {
    "title": "Feature Card",
    "description": "Reusable card component",
    "icon": "star",
    "variant": "outlined"
  },
  "children": []
}
```

## API Endpoints

### Authentication

#### POST /api/auth/sign-up
Create a new user account.

**Request**:
```json
{
  "email": "user@example.com",
  "password": "secure-password",
  "name": "John Doe"
}
```

**Response** (201):
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe"
  },
  "session": {
    "token": "jwt-token",
    "expiresAt": "2024-12-31T23:59:59Z"
  }
}
```

#### POST /api/auth/sign-in
Sign in with email and password.

**Request**:
```json
{
  "email": "user@example.com",
  "password": "secure-password"
}
```

**Response** (200):
```json
{
  "user": { ... },
  "session": { ... }
}
```

#### POST /api/auth/sign-out
Sign out current session.

**Response** (200):
```json
{
  "success": true
}
```

#### GET /api/auth/session
Get current session information.

**Response** (200):
```json
{
  "user": { ... },
  "session": { ... }
}
```

### Workspaces

#### GET /api/workspaces
List all workspaces for the current user.

**Query Parameters**:
- `page`: number (default: 1)
- `limit`: number (default: 20)

**Response** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "My Workspace",
      "slug": "my-workspace",
      "role": "owner",
      "memberCount": 5,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

#### POST /api/workspaces
Create a new workspace.

**Request**:
```json
{
  "name": "My New Workspace",
  "slug": "my-new-workspace"
}
```

**Response** (201):
```json
{
  "id": "uuid",
  "name": "My New Workspace",
  "slug": "my-new-workspace",
  "ownerId": "user-uuid",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

#### GET /api/workspaces/:id
Get workspace details.

**Response** (200):
```json
{
  "id": "uuid",
  "name": "My Workspace",
  "slug": "my-workspace",
  "settings": {},
  "members": [
    {
      "userId": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "owner"
    }
  ]
}
```

#### PATCH /api/workspaces/:id
Update workspace.

**Request**:
```json
{
  "name": "Updated Name",
  "settings": { ... }
}
```

**Response** (200):
```json
{
  "id": "uuid",
  "name": "Updated Name",
  ...
}
```

#### DELETE /api/workspaces/:id
Delete workspace (owner only).

**Response** (204): No content

### Content Types

#### GET /api/content/types
List content types in a workspace.

**Headers**:
- `X-Workspace-Id`: UUID

**Response** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Blog Posts",
      "slug": "blog-posts",
      "description": "Blog post content type",
      "entryCount": 42,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /api/content/types
Create a content type.

**Request**:
```json
{
  "name": "Blog Posts",
  "slug": "blog-posts",
  "description": "Blog post content type",
  "schema": {
    "fields": [ ... ]
  }
}
```

**Response** (201):
```json
{
  "id": "uuid",
  "name": "Blog Posts",
  ...
}
```

### Content Entries

#### GET /api/content/entries
List content entries.

**Headers**:
- `X-Workspace-Id`: UUID

**Query Parameters**:
- `contentTypeId`: UUID (required)
- `status`: 'draft' | 'published' | 'archived'
- `page`: number
- `limit`: number
- `search`: string

**Response** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "contentTypeId": "uuid",
      "data": { ... },
      "status": "published",
      "publishedAt": "2024-01-01T00:00:00Z",
      "createdBy": { ... },
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": { ... }
}
```

#### POST /api/content/entries
Create a content entry.

**Request**:
```json
{
  "contentTypeId": "uuid",
  "data": {
    "title": "My First Post",
    "content": "<p>Hello world</p>",
    ...
  },
  "status": "draft"
}
```

**Response** (201):
```json
{
  "id": "uuid",
  "contentTypeId": "uuid",
  "data": { ... },
  "status": "draft",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

#### GET /api/content/entries/:id
Get a specific entry.

**Response** (200):
```json
{
  "id": "uuid",
  "contentTypeId": "uuid",
  "data": { ... },
  "status": "published",
  ...
}
```

#### PATCH /api/content/entries/:id
Update an entry.

**Request**:
```json
{
  "data": { ... },
  "status": "published"
}
```

**Response** (200):
```json
{
  "id": "uuid",
  ...
}
```

#### DELETE /api/content/entries/:id
Delete an entry.

**Response** (204): No content

### Media

#### GET /api/media
List media assets.

**Headers**:
- `X-Workspace-Id`: UUID

**Query Parameters**:
- `page`: number
- `limit`: number
- `mimeType`: string (filter by type)

**Response** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "hero-image.jpg",
      "url": "https://s3.../hero-image.jpg",
      "mimeType": "image/jpeg",
      "size": 245678,
      "metadata": { ... },
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": { ... }
}
```

#### POST /api/media/upload
Upload a media file.

**Request**: multipart/form-data
- `file`: File
- `name`: string (optional)
- `metadata`: JSON (optional)

**Response** (201):
```json
{
  "id": "uuid",
  "name": "hero-image.jpg",
  "url": "https://s3.../hero-image.jpg",
  "mimeType": "image/jpeg",
  "size": 245678,
  "metadata": { ... }
}
```

#### DELETE /api/media/:id
Delete a media asset.

**Response** (204): No content

### Pages

#### GET /api/pages
List pages.

**Headers**:
- `X-Workspace-Id`: UUID

**Query Parameters**:
- `status`: 'draft' | 'published' | 'archived'
- `page`: number
- `limit`: number

**Response** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Home",
      "slug": "home",
      "status": "published",
      "publishedAt": "2024-01-01T00:00:00Z",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": { ... }
}
```

#### POST /api/pages
Create a page.

**Request**:
```json
{
  "title": "About Us",
  "slug": "about",
  "content": {
    "blocks": [ ... ]
  },
  "seo": { ... },
  "status": "draft"
}
```

**Response** (201):
```json
{
  "id": "uuid",
  "title": "About Us",
  ...
}
```

#### GET /api/pages/:id
Get a specific page.

**Response** (200):
```json
{
  "id": "uuid",
  "title": "About Us",
  "slug": "about",
  "content": { ... },
  "seo": { ... },
  "status": "published"
}
```

#### PATCH /api/pages/:id
Update a page.

**Request**:
```json
{
  "title": "Updated Title",
  "content": { ... },
  "status": "published"
}
```

**Response** (200):
```json
{
  "id": "uuid",
  ...
}
```

#### DELETE /api/pages/:id
Delete a page.

**Response** (204): No content

### Components

#### GET /api/components
List components.

**Headers**:
- `X-Workspace-Id`: UUID

**Query Parameters**:
- `category`: string
- `isGlobal`: boolean

**Response** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Feature Card",
      "category": "cards",
      "thumbnail": "url",
      "isGlobal": false,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### POST /api/components
Create a component.

**Request**:
```json
{
  "name": "Feature Card",
  "category": "cards",
  "content": { ... },
  "isGlobal": false
}
```

**Response** (201):
```json
{
  "id": "uuid",
  "name": "Feature Card",
  ...
}
```

## Security

### Authentication
- JWT tokens stored in HTTP-only cookies
- Token expiration and refresh mechanism
- CSRF protection

### Authorization
- Role-based access control (RBAC)
- Workspace-level permissions
- Resource-level permissions

### Data Validation
- Input validation with Zod schemas
- SQL injection prevention (Drizzle ORM)
- XSS protection

### Rate Limiting
- Per-endpoint rate limits
- Per-user rate limits
- IP-based rate limits

## Performance Optimization

### Database
- Indexed columns for frequent queries
- Connection pooling
- Query optimization

### Caching
- Redis for session storage
- CDN for media assets
- API response caching

### File Uploads
- Direct S3 uploads with presigned URLs
- Image optimization and resizing
- Lazy loading for media lists

## Error Handling

### Standard Error Response
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

### Error Codes
- `VALIDATION_ERROR` (400)
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `CONFLICT` (409)
- `RATE_LIMIT_EXCEEDED` (429)
- `INTERNAL_SERVER_ERROR` (500)

## Next Steps

1. **Phase 1**: Core API implementation
   - Authentication routes
   - Workspace management
   - Basic CRUD operations

2. **Phase 2**: CMS features
   - Content type management
   - Content entry CRUD
   - Media upload and management

3. **Phase 3**: Web builder
   - Page builder API
   - Component library
   - SEO management

4. **Phase 4**: Advanced features
   - Webhooks
   - API versioning
   - GraphQL support
   - Real-time collaboration

5. **Phase 5**: Production readiness
   - Comprehensive testing
   - API documentation
   - Performance monitoring
   - Deployment automation
