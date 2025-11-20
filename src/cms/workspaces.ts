import { FastifyInstance } from 'fastify';
import { auth } from '../auth';
import { db } from '../db';
import { workspaces, workspaceMembers } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { successResponse, errorResponse } from '../utils/api-response';
import { z } from 'zod';

// Validation Schemas
const createWorkspaceSchema = z.object({
    name: z.string()
        .min(1, 'Workspace name is required')
        .min(3, 'Workspace name must be at least 3 characters'),
    slug: z.string()
        .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
        .optional(),
});

export async function registerWorkspaceRoutes(fastify: FastifyInstance) {
    // List Workspaces
    fastify.get('/api/workspaces', async (request, reply) => {
        const session = await auth.api.getSession({
            headers: request.headers,
        });

        if (!session) {
            return reply.status(401).send(errorResponse('Unauthorized', 'UNAUTHORIZED'));
        }

        // Get workspaces where user is a member
        const userWorkspaces = await db
            .select({
                workspace: workspaces,
                role: workspaceMembers.role,
            })
            .from(workspaceMembers)
            .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
            .where(eq(workspaceMembers.userId, session.user.id));

        const data = userWorkspaces.map(uw => ({
            ...uw.workspace,
            role: uw.role,
        }));

        return successResponse(data);
    });

    // Create Workspace
    fastify.post('/api/workspaces', async (request, reply) => {
        const session = await auth.api.getSession({
            headers: request.headers,
        });

        if (!session) {
            return reply.status(401).send(errorResponse('Unauthorized', 'UNAUTHORIZED'));
        }

        // Validate request body with Zod
        const result = createWorkspaceSchema.safeParse(request.body);

        if (!result.success) {
            return reply.status(400).send(errorResponse(
                'Validation failed',
                'VALIDATION_ERROR',
                result.error.issues
            ));
        }

        const { name, slug } = result.data;

        // Generate slug if not provided
        const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).substring(2, 7);

        try {
            // Create workspace
            const [workspace] = await db.insert(workspaces).values({
                name,
                slug: finalSlug,
                ownerId: session.user.id,
                settings: {},
            }).returning();

            // Add creator as owner
            await db.insert(workspaceMembers).values({
                workspaceId: workspace.id,
                userId: session.user.id,
                role: 'owner',
            });

            return successResponse(workspace, 'Workspace created successfully');
        } catch (error: any) {
            if (error.code === '23505') { // Unique violation
                return reply.status(409).send(errorResponse('Workspace slug already exists', 'CONFLICT'));
            }
            console.error('Create workspace error:', error);
            return reply.status(500).send(errorResponse('Failed to create workspace', 'INTERNAL_SERVER_ERROR'));
        }
    });
}
