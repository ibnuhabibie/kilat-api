import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { db } from '../db/index.js';
import { contentTypes, contentEntries } from '../db/schema.js';
import { eq, and, desc, asc, like, or } from 'drizzle-orm';
import { CreateCollectionRequest, UpdateCollectionRequest, Field } from './types.js';
import { generateSlug, isSlugUnique, validateEntry } from './validation.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Register CMS collection routes
 */
export async function registerCollectionRoutes(fastify: FastifyInstance) {
    // List all collections in a workspace
    fastify.get<{
        Params: { workspaceId: string };
    }>('/api/workspaces/:workspaceId/collections', async (request, reply) => {
        const { workspaceId } = request.params;

        const collections = await db
            .select()
            .from(contentTypes)
            .where(eq(contentTypes.workspaceId, workspaceId))
            .orderBy(desc(contentTypes.createdAt));

        return { collections };
    });

    // Get a single collection
    fastify.get<{
        Params: { workspaceId: string; collectionId: string };
    }>('/api/workspaces/:workspaceId/collections/:collectionId', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;

        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        return { collection };
    });

    // Create a new collection
    fastify.post<{
        Params: { workspaceId: string };
        Body: CreateCollectionRequest;
    }>('/api/workspaces/:workspaceId/collections', async (request, reply) => {
        const { workspaceId } = request.params;
        const { name, slug: providedSlug, description, fields, settings } = request.body;

        // Validate required fields
        if (!name || !fields || fields.length === 0) {
            return reply.status(400).send({ error: 'Name and fields are required' });
        }

        // Generate or use provided slug
        const slug = providedSlug || generateSlug(name);

        // Check if slug is unique
        const slugUnique = await isSlugUnique(db, contentTypes, slug, workspaceId);
        if (!slugUnique) {
            return reply.status(400).send({ error: 'A collection with this slug already exists' });
        }

        // Add IDs to fields
        const fieldsWithIds: Field[] = fields.map(field => ({
            ...field as any,
            id: uuidv4(),
        }));

        // Create collection
        const [collection] = await db
            .insert(contentTypes)
            .values({
                id: uuidv4(),
                workspaceId,
                name,
                slug,
                description: description || null,
                schema: fieldsWithIds,
                settings: settings || {},
            })
            .returning();

        return reply.status(201).send({ collection });
    });

    // Update a collection
    fastify.patch<{
        Params: { workspaceId: string; collectionId: string };
        Body: UpdateCollectionRequest;
    }>('/api/workspaces/:workspaceId/collections/:collectionId', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;
        const { name, description, fields, settings } = request.body;

        // Check if collection exists
        const [existing] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!existing) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        // Prepare update data
        const updateData: any = {
            updatedAt: new Date(),
        };

        if (name !== undefined) {
            updateData.name = name;
        }

        if (description !== undefined) {
            updateData.description = description;
        }

        if (fields !== undefined) {
            // Ensure all fields have IDs
            const fieldsWithIds = fields.map(field =>
                field.id ? field : { ...field as any, id: uuidv4() }
            );
            updateData.schema = fieldsWithIds;
        }

        if (settings !== undefined) {
            updateData.settings = { ...(existing.settings as any), ...settings };
        }

        // Update collection
        const [collection] = await db
            .update(contentTypes)
            .set(updateData)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .returning();

        return { collection };
    });

    // Delete a collection
    fastify.delete<{
        Params: { workspaceId: string; collectionId: string };
    }>('/api/workspaces/:workspaceId/collections/:collectionId', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;

        // Check if collection exists
        const [existing] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!existing) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        // Delete collection (entries will be cascade deleted)
        await db
            .delete(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)));

        return reply.status(204).send();
    });

    // Get collection fields
    fastify.get<{
        Params: { workspaceId: string; collectionId: string };
    }>('/api/workspaces/:workspaceId/collections/:collectionId/fields', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;

        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        return { fields: collection.schema };
    });

    // Add a field to collection
    fastify.post<{
        Params: { workspaceId: string; collectionId: string };
        Body: Omit<Field, 'id'>;
    }>('/api/workspaces/:workspaceId/collections/:collectionId/fields', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;
        const fieldData = request.body;

        // Check if collection exists
        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        // Check if field name already exists
        const existingFields = collection.schema as Field[];
        if (existingFields.some(f => f.name === fieldData.name)) {
            return reply.status(400).send({ error: 'A field with this name already exists' });
        }

        // Add new field
        const newField: Field = {
            ...fieldData,
            id: uuidv4(),
        } as Field;

        const updatedFields = [...existingFields, newField];

        // Update collection
        const [updated] = await db
            .update(contentTypes)
            .set({
                schema: updatedFields,
                updatedAt: new Date(),
            })
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .returning();

        return reply.status(201).send({ field: newField, collection: updated });
    });

    // Update a field
    fastify.patch<{
        Params: { workspaceId: string; collectionId: string; fieldId: string };
        Body: Partial<Field>;
    }>('/api/workspaces/:workspaceId/collections/:collectionId/fields/:fieldId', async (request, reply) => {
        const { workspaceId, collectionId, fieldId } = request.params;
        const updates = request.body;

        // Check if collection exists
        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        const existingFields = collection.schema as Field[];
        const fieldIndex = existingFields.findIndex(f => f.id === fieldId);

        if (fieldIndex === -1) {
            return reply.status(404).send({ error: 'Field not found' });
        }

        // Update field
        const updatedFields = [...existingFields];
        updatedFields[fieldIndex] = { ...updatedFields[fieldIndex] as any, ...updates, id: fieldId } as Field;

        // Update collection
        const [updated] = await db
            .update(contentTypes)
            .set({
                schema: updatedFields,
                updatedAt: new Date(),
            })
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .returning();

        return { field: updatedFields[fieldIndex], collection: updated };
    });

    // Delete a field
    fastify.delete<{
        Params: { workspaceId: string; collectionId: string; fieldId: string };
    }>('/api/workspaces/:workspaceId/collections/:collectionId/fields/:fieldId', async (request, reply) => {
        const { workspaceId, collectionId, fieldId } = request.params;

        // Check if collection exists
        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        const existingFields = collection.schema as Field[];
        const updatedFields = existingFields.filter(f => f.id !== fieldId);

        if (updatedFields.length === existingFields.length) {
            return reply.status(404).send({ error: 'Field not found' });
        }

        // Update collection
        await db
            .update(contentTypes)
            .set({
                schema: updatedFields,
                updatedAt: new Date(),
            })
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)));

        return reply.status(204).send();
    });
}
