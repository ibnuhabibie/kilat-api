import Fastify, { FastifyError } from 'fastify';
import cors from '@fastify/cors';
import { auth } from './auth/index.js';
import { registerCollectionRoutes, registerEntryRoutes, registerWorkspaceRoutes } from './cms/index.js';
import dotenv from 'dotenv';

dotenv.config();

const fastify = Fastify({
    // logger: true,
});

// Register CORS
await fastify.register(cors, {
    origin: [process.env.FRONTEND_URL || 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'Accept'],
});



// Global error handler
fastify.setErrorHandler((error: FastifyError, request, reply) => {
    console.error('=== ERROR HANDLER ===');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    console.error('Request Method:', request.method);
    console.error('Request URL:', request.url);
    console.error('Request Body:', request.body);
    console.error('=====================');

    reply.status(error.statusCode || 500).send({
        statusCode: error.statusCode || 500,
        error: error.name || 'Internal Server Error',
        message: error.message || 'An unexpected error occurred',
    });
});

// Health check endpoint
fastify.get('/health', async (request, reply) => {
    return { status: 'ok', timestamp: new Date().toISOString() };
});

// Better Auth routes
fastify.all('/api/auth/*', async (request, reply) => {
    // Construct full URL for Better Auth
    const protocol = request.headers['x-forwarded-proto'] || 'http';
    const host = request.headers.host || 'localhost:3000';
    const fullUrl = `${protocol}://${host}${request.url}`;
    const origin = request.headers.origin || `${protocol}://${host}`;

    // Prepare headers with Origin
    const headers: Record<string, string> = {
        ...request.headers as Record<string, string>,
        origin,
    };

    const response = await auth.handler(new Request(fullUrl, {
        method: request.method,
        headers,
        body: request.method !== 'GET' && request.method !== 'HEAD' ? JSON.stringify(request.body) : undefined,
    }));

    reply.status(response.status);
    response.headers.forEach((value, key) => {
        reply.header(key, value);
    });

    return reply.send(await response.text());
});

// Register CMS routes
await registerCollectionRoutes(fastify);
await registerEntryRoutes(fastify);
await registerWorkspaceRoutes(fastify);

// API routes placeholder
fastify.get('/api', async (request, reply) => {
    return {
        message: 'Kilat API - Headless CMS & Web Builder',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth/*',
            collections: '/api/workspaces/:workspaceId/collections',
            entries: '/api/workspaces/:workspaceId/collections/:collectionId/entries',
            workspaces: '/api/workspaces',
            media: '/api/media',
            pages: '/api/pages',
            components: '/api/components',
        },
    };
});

// Start server
const start = async () => {
    try {
        const port = parseInt(process.env.PORT || '3000', 10);
        const host = process.env.HOST || '0.0.0.0';

        await fastify.listen({ port, host });
        console.log(`🚀 Server is running on http://${host}:${port}`);
        console.log(`📚 API Documentation: http://${host}:${port}/api`);
    } catch (err) {
        console.error(err)
        process.exit(1);
    }
};

start();
