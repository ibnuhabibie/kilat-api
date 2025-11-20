# Kilat CMS API - Collections & Fields

## Overview

The Kilat CMS provides a flexible headless CMS with dynamic collections and field types. This allows you to create custom content structures for your applications.

## Field Types

The CMS supports the following field types:

### Basic Fields
- **text**: Single-line text input
- **richtext**: Rich text editor with formatting
- **number**: Numeric values (integer, float, decimal)
- **boolean**: True/false values
- **date**: Date picker
- **datetime**: Date and time picker
- **email**: Email address validation
- **url**: URL validation

### Advanced Fields
- **select**: Single choice from predefined options
- **multiselect**: Multiple choices from predefined options
- **media**: File upload (images, videos, documents)
- **relation**: Relationships to other collections
- **json**: Custom JSON data

## API Endpoints

### Collections

#### List Collections
```
GET /api/workspaces/:workspaceId/collections
```

#### Get Collection
```
GET /api/workspaces/:workspaceId/collections/:collectionId
```

#### Create Collection
```
POST /api/workspaces/:workspaceId/collections
```

**Request Body:**
```json
{
  "name": "Blog Posts",
  "slug": "blog-posts",
  "description": "Blog post content",
  "fields": [
    {
      "name": "title",
      "label": "Title",
      "type": "text",
      "required": true,
      "maxLength": 200
    },
    {
      "name": "content",
      "label": "Content",
      "type": "richtext",
      "required": true
    },
    {
      "name": "publishDate",
      "label": "Publish Date",
      "type": "datetime",
      "required": true
    },
    {
      "name": "featured",
      "label": "Featured",
      "type": "boolean",
      "defaultValue": false
    }
  ],
  "settings": {
    "displayField": "title",
    "enableDrafts": true
  }
}
```

#### Update Collection
```
PATCH /api/workspaces/:workspaceId/collections/:collectionId
```

#### Delete Collection
```
DELETE /api/workspaces/:workspaceId/collections/:collectionId
```

### Fields

#### Get Collection Fields
```
GET /api/workspaces/:workspaceId/collections/:collectionId/fields
```

#### Add Field
```
POST /api/workspaces/:workspaceId/collections/:collectionId/fields
```

**Request Body:**
```json
{
  "name": "author",
  "label": "Author",
  "type": "relation",
  "relatedCollection": "authors",
  "relationType": "one-to-one",
  "required": true
}
```

#### Update Field
```
PATCH /api/workspaces/:workspaceId/collections/:collectionId/fields/:fieldId
```

#### Delete Field
```
DELETE /api/workspaces/:workspaceId/collections/:collectionId/fields/:fieldId
```

### Entries

#### List Entries
```
GET /api/workspaces/:workspaceId/collections/:collectionId/entries?page=1&limit=50&sort=createdAt&order=desc&status=published
```

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50)
- `sort`: Sort field (createdAt, updatedAt, publishedAt)
- `order`: Sort order (asc, desc)
- `status`: Filter by status (draft, published, archived)
- `search`: Search term

#### Get Entry
```
GET /api/workspaces/:workspaceId/collections/:collectionId/entries/:entryId
```

#### Create Entry
```
POST /api/workspaces/:workspaceId/collections/:collectionId/entries
```

**Request Body:**
```json
{
  "data": {
    "title": "My First Blog Post",
    "content": "<p>This is the content...</p>",
    "publishDate": "2024-01-01T00:00:00Z",
    "featured": true
  },
  "status": "published"
}
```

#### Update Entry
```
PATCH /api/workspaces/:workspaceId/collections/:collectionId/entries/:entryId
```

#### Delete Entry
```
DELETE /api/workspaces/:workspaceId/collections/:collectionId/entries/:entryId
```

#### Bulk Operations
```
POST /api/workspaces/:workspaceId/collections/:collectionId/entries/bulk
```

**Request Body:**
```json
{
  "action": "publish",
  "entryIds": ["id1", "id2", "id3"]
}
```

**Actions:** `publish`, `unpublish`, `archive`, `delete`

## Field Configuration Examples

### Text Field
```json
{
  "name": "title",
  "label": "Title",
  "type": "text",
  "required": true,
  "minLength": 3,
  "maxLength": 200,
  "pattern": "^[a-zA-Z0-9\\s]+$"
}
```

### Number Field
```json
{
  "name": "price",
  "label": "Price",
  "type": "number",
  "required": true,
  "min": 0,
  "max": 10000,
  "format": "decimal"
}
```

### Select Field
```json
{
  "name": "category",
  "label": "Category",
  "type": "select",
  "required": true,
  "options": [
    { "label": "Technology", "value": "tech" },
    { "label": "Business", "value": "business" },
    { "label": "Lifestyle", "value": "lifestyle" }
  ]
}
```

### Media Field
```json
{
  "name": "coverImage",
  "label": "Cover Image",
  "type": "media",
  "required": true,
  "allowedTypes": ["image"],
  "maxSize": 5242880,
  "multiple": false
}
```

### Relation Field
```json
{
  "name": "author",
  "label": "Author",
  "type": "relation",
  "required": true,
  "relatedCollection": "authors",
  "relationType": "one-to-one",
  "displayField": "name"
}
```

## Validation

All entries are automatically validated against their collection's field schema:

- **Required fields**: Must have a value
- **Type validation**: Values must match the field type
- **Min/Max**: Numeric and text length constraints
- **Pattern**: Regex pattern matching for text fields
- **Options**: Select fields must use predefined options
- **Custom validations**: Additional validation rules

## Status Workflow

Entries support three statuses:

1. **draft**: Work in progress
2. **published**: Live content
3. **archived**: Removed from public view

## Next Steps

- Implement authentication middleware
- Add media upload endpoints (S3 integration)
- Add workspace management endpoints
- Implement search functionality
- Add webhooks for content changes
- Add content versioning
