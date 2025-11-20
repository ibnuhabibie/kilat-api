import { FastifyInstance } from 'fastify';
import { db } from '../db/index.js';
import { contentTypes, contentEntries } from '../db/schema.js';
import { eq, and, desc, asc, sql } from 'drizzle-orm';
import { CreateEntryRequest, UpdateEntryRequest, ListEntriesQuery, Field } from './types.js';
import { validateEntry } from './validation.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Register CMS entry routes
 */
export async function registerEntryRoutes(fastify: FastifyInstance) {
    // List entries in a collection
    fastify.get<{
        Params: { workspaceId: string; collectionId: string };
        Querystring: ListEntriesQuery;
    }>('/api/workspaces/:workspaceId/collections/:collectionId/entries', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;
        const { page = 1, limit = 50, sort, order = 'desc', status, search } = request.query;

        // Check if collection exists
        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        // Build query conditions
        const conditions: any[] = [
            eq(contentEntries.contentTypeId, collectionId),
            eq(contentEntries.workspaceId, workspaceId),
        ];

        // Add status filter
        if (status) {
            conditions.push(eq(contentEntries.status, status));
        }

        // Add sorting
        const sortField = sort || 'createdAt';
        const orderByFn = order === 'asc' ? asc : desc;

        let orderByColumn;
        if (sortField === 'createdAt') {
            orderByColumn = orderByFn(contentEntries.createdAt);
        } else if (sortField === 'updatedAt') {
            orderByColumn = orderByFn(contentEntries.updatedAt);
        } else if (sortField === 'publishedAt') {
            orderByColumn = orderByFn(contentEntries.publishedAt);
        } else {
            orderByColumn = orderByFn(contentEntries.createdAt);
        }

        // Add pagination
        const offset = (page - 1) * limit;
        const entries = await db
            .select()
            .from(contentEntries)
            .where(and(...conditions))
            .orderBy(orderByColumn)
            .limit(limit)
            .offset(offset);

        // Get total count
        const [{ count }] = await db
            .select({ count: sql<number>`count(*)` })
            .from(contentEntries)
            .where(and(...conditions));

        return {
            entries,
            pagination: {
                page,
                limit,
                total: Number(count),
                totalPages: Math.ceil(Number(count) / limit),
            },
        };
    });

    // Get a single entry
    fastify.get<{
        Params: { workspaceId: string; collectionId: string; entryId: string };
    }>('/api/workspaces/:workspaceId/collections/:collectionId/entries/:entryId', async (request, reply) => {
        const { workspaceId, collectionId, entryId } = request.params;

        const [entry] = await db
            .select()
            .from(contentEntries)
            .where(and(
                eq(contentEntries.id, entryId),
                eq(contentEntries.contentTypeId, collectionId),
                eq(contentEntries.workspaceId, workspaceId)
            ))
            .limit(1);

        if (!entry) {
            return reply.status(404).send({ error: 'Entry not found' });
        }

        return { entry };
    });

    // Create a new entry
    fastify.post<{
        Params: { workspaceId: string; collectionId: string };
        Body: CreateEntryRequest;
    }>('/api/workspaces/:workspaceId/collections/:collectionId/entries', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;
        const { data, status = 'draft' } = request.body;

        // Get collection to validate against schema
        const [collection] = await db
            .select()
            .from(contentTypes)
            .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
            .limit(1);

        if (!collection) {
            return reply.status(404).send({ error: 'Collection not found' });
        }

        // Validate entry data against collection schema
        const fields = collection.schema as Field[];
        const validation = validateEntry(fields, data);

        if (!validation.valid) {
            return reply.status(400).send({
                error: 'Validation failed',
                errors: validation.errors,
            });
        }

        // TODO: Get user ID from session/auth
        const userId = 'temp-user-id'; // Replace with actual user ID from auth

        // Create entry
        const [entry] = await db
            .insert(contentEntries)
            .values({
                id: uuidv4(),
                contentTypeId: collectionId,
                workspaceId,
                data,
                status,
                publishedAt: status === 'published' ? new Date() : null,
                createdBy: userId,
                updatedBy: userId,
            })
            .returning();

        return reply.status(201).send({ entry });
    });

    // Update an entry
    fastify.patch<{
        Params: { workspaceId: string; collectionId: string; entryId: string };
        Body: UpdateEntryRequest;
    }>('/api/workspaces/:workspaceId/collections/:collectionId/entries/:entryId', async (request, reply) => {
        const { workspaceId, collectionId, entryId } = request.params;
        const { data, status } = request.body;

        // Check if entry exists
        const [existing] = await db
            .select()
            .from(contentEntries)
            .where(and(
                eq(contentEntries.id, entryId),
                eq(contentEntries.contentTypeId, collectionId),
                eq(contentEntries.workspaceId, workspaceId)
            ))
            .limit(1);

        if (!existing) {
            return reply.status(404).send({ error: 'Entry not found' });
        }

        // If data is being updated, validate it
        if (data) {
            const [collection] = await db
                .select()
                .from(contentTypes)
                .where(and(eq(contentTypes.id, collectionId), eq(contentTypes.workspaceId, workspaceId)))
                .limit(1);

            if (!collection) {
                return reply.status(404).send({ error: 'Collection not found' });
            }

            const fields = collection.schema as Field[];
            const validation = validateEntry(fields, data);

            if (!validation.valid) {
                return reply.status(400).send({
                    error: 'Validation failed',
                    errors: validation.errors,
                });
            }
        }

        // Prepare update data
        const updateData: any = {
            updatedAt: new Date(),
        };

        if (data !== undefined) {
            updateData.data = data;
        }

        if (status !== undefined) {
            updateData.status = status;
            // Set publishedAt when publishing
            if (status === 'published' && !existing.publishedAt) {
                updateData.publishedAt = new Date();
            }
        }

        // TODO: Get user ID from session/auth
        updateData.updatedBy = 'temp-user-id';

        // Update entry
        const [entry] = await db
            .update(contentEntries)
            .set(updateData)
            .where(and(
                eq(contentEntries.id, entryId),
                eq(contentEntries.contentTypeId, collectionId),
                eq(contentEntries.workspaceId, workspaceId)
            ))
            .returning();

        return { entry };
    });

    // Delete an entry
    fastify.delete<{
        Params: { workspaceId: string; collectionId: string; entryId: string };
    }>('/api/workspaces/:workspaceId/collections/:collectionId/entries/:entryId', async (request, reply) => {
        const { workspaceId, collectionId, entryId } = request.params;

        // Check if entry exists
        const [existing] = await db
            .select()
            .from(contentEntries)
            .where(and(
                eq(contentEntries.id, entryId),
                eq(contentEntries.contentTypeId, collectionId),
                eq(contentEntries.workspaceId, workspaceId)
            ))
            .limit(1);

        if (!existing) {
            return reply.status(404).send({ error: 'Entry not found' });
        }

        // Delete entry
        await db
            .delete(contentEntries)
            .where(and(
                eq(contentEntries.id, entryId),
                eq(contentEntries.contentTypeId, collectionId),
                eq(contentEntries.workspaceId, workspaceId)
            ));

        return reply.status(204).send();
    });

    // Bulk operations
    fastify.post<{
        Params: { workspaceId: string; collectionId: string };
        Body: { action: 'publish' | 'unpublish' | 'archive' | 'delete'; entryIds: string[] };
    }>('/api/workspaces/:workspaceId/collections/:collectionId/entries/bulk', async (request, reply) => {
        const { workspaceId, collectionId } = request.params;
        const { action, entryIds } = request.body;

        if (!entryIds || entryIds.length === 0) {
            return reply.status(400).send({ error: 'No entry IDs provided' });
        }

        if (action === 'delete') {
            await db
                .delete(contentEntries)
                .where(and(
                    eq(contentEntries.contentTypeId, collectionId),
                    eq(contentEntries.workspaceId, workspaceId),
                    sql`${contentEntries.id} = ANY(${entryIds})`
                ));
        } else {
            const statusMap = {
                publish: 'published',
                unpublish: 'draft',
                archive: 'archived',
            };

            const newStatus = statusMap[action];
            const updateData: any = {
                status: newStatus,
                updatedAt: new Date(),
            };

            if (action === 'publish') {
                updateData.publishedAt = new Date();
            }

            await db
                .update(contentEntries)
                .set(updateData)
                .where(and(
                    eq(contentEntries.contentTypeId, collectionId),
                    eq(contentEntries.workspaceId, workspaceId),
                    sql`${contentEntries.id} = ANY(${entryIds})`
                ));
        }

        return { success: true, affected: entryIds.length };
    });
}
