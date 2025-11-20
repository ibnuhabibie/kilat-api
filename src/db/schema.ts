import { pgTable, text, timestamp, uuid, jsonb, boolean, integer, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table (managed by Better Auth)
export const users = pgTable('users', {
    id: text('id').primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: text('name'),
    emailVerified: boolean('emailVerified').notNull().default(false),
    image: text('image'),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow(),
});

// Sessions table (for Better Auth)
export const sessions = pgTable('sessions', {
    id: text('id').primaryKey(),
    userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expiresAt').notNull(),
    token: text('token').notNull().unique(),
    ipAddress: text('ipAddress'),
    userAgent: text('userAgent'),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow(),
});

// Accounts table (for OAuth providers and email/password)
export const accounts = pgTable('accounts', {
    id: text('id').primaryKey(),
    accountId: text('accountId').notNull(),
    providerId: text('providerId').notNull(),
    userId: text('userId').notNull().references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('accessToken'),
    refreshToken: text('refreshToken'),
    idToken: text('idToken'),
    accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
    refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt').notNull().defaultNow(),
});

// Workspaces (for multi-tenancy)
export const workspaces = pgTable('workspaces', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    settings: jsonb('settings').default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Workspace Members
export const workspaceMembers = pgTable('workspace_members', {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 50 }).notNull().default('member'), // owner, admin, editor, member
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Content Types (for headless CMS)
export const contentTypes = pgTable('content_types', {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull(),
    description: text('description'),
    schema: jsonb('schema').notNull(), // JSON Schema for content fields
    settings: jsonb('settings').default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Content Entries
export const contentEntries = pgTable('content_entries', {
    id: uuid('id').primaryKey().defaultRandom(),
    contentTypeId: uuid('content_type_id').notNull().references(() => contentTypes.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    data: jsonb('data').notNull(), // Actual content data
    status: varchar('status', { length: 50 }).notNull().default('draft'), // draft, published, archived
    publishedAt: timestamp('published_at'),
    createdBy: text('created_by').notNull().references(() => users.id),
    updatedBy: text('updated_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Media Assets (S3 integration)
export const mediaAssets = pgTable('media_assets', {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    size: integer('size').notNull(), // in bytes
    url: text('url').notNull(), // S3 URL
    s3Key: text('s3_key').notNull(),
    metadata: jsonb('metadata').default({}), // dimensions, alt text, etc.
    uploadedBy: text('uploaded_by').notNull().references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Pages (for web builder)
export const pages = pgTable('pages', {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull(),
    content: jsonb('content').notNull(), // Page builder JSON structure
    seo: jsonb('seo').default({}), // SEO metadata
    status: varchar('status', { length: 50 }).notNull().default('draft'),
    publishedAt: timestamp('published_at'),
    createdBy: text('created_by').notNull().references(() => users.id),
    updatedBy: text('updated_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Components (reusable web builder components)
export const components = pgTable('components', {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    category: varchar('category', { length: 100 }),
    content: jsonb('content').notNull(), // Component structure
    thumbnail: text('thumbnail'),
    isGlobal: boolean('is_global').default(false),
    createdBy: text('created_by').notNull().references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
    sessions: many(sessions),
    accounts: many(accounts),
    workspaces: many(workspaces),
    workspaceMembers: many(workspaceMembers),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
    owner: one(users, {
        fields: [workspaces.ownerId],
        references: [users.id],
    }),
    members: many(workspaceMembers),
    contentTypes: many(contentTypes),
    contentEntries: many(contentEntries),
    mediaAssets: many(mediaAssets),
    pages: many(pages),
    components: many(components),
}));

export const contentTypesRelations = relations(contentTypes, ({ one, many }) => ({
    workspace: one(workspaces, {
        fields: [contentTypes.workspaceId],
        references: [workspaces.id],
    }),
    entries: many(contentEntries),
}));

export const contentEntriesRelations = relations(contentEntries, ({ one }) => ({
    contentType: one(contentTypes, {
        fields: [contentEntries.contentTypeId],
        references: [contentTypes.id],
    }),
    workspace: one(workspaces, {
        fields: [contentEntries.workspaceId],
        references: [workspaces.id],
    }),
    creator: one(users, {
        fields: [contentEntries.createdBy],
        references: [users.id],
    }),
}));

export const pagesRelations = relations(pages, ({ one }) => ({
    workspace: one(workspaces, {
        fields: [pages.workspaceId],
        references: [workspaces.id],
    }),
    creator: one(users, {
        fields: [pages.createdBy],
        references: [users.id],
    }),
}));
