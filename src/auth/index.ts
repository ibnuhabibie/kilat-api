import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '../db';
import * as schema from '../db/schema';

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: 'pg',
        schema: {
            user: schema.users,
            session: schema.sessions,
            account: schema.accounts,
        },
    }),
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: false, // Set to true in production
    },
    socialProviders: {
        // Add OAuth providers as needed
        // github: {
        //   clientId: process.env.GITHUB_CLIENT_ID!,
        //   clientSecret: process.env.GITHUB_CLIENT_SECRET!,
        // },
        // google: {
        //   clientId: process.env.GOOGLE_CLIENT_ID!,
        //   clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        // },
    },
    secret: process.env.BETTER_AUTH_SECRET!,
    baseURL: process.env.BETTER_AUTH_URL!,
    trustedOrigins: [
        'http://localhost:5173',
        'http://localhost:3000',
    ],
    databaseHooks: {
        user: {
            create: {
                after: async (user) => {
                    // Create a default workspace for the new user
                    const workspaceName = `${user.name}'s Workspace`;
                    const slug = workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).substring(2, 7);

                    const [workspace] = await db.insert(schema.workspaces).values({
                        name: workspaceName,
                        slug: slug,
                        ownerId: user.id,
                        settings: {},
                    }).returning();

                    // Add user as owner of the workspace
                    await db.insert(schema.workspaceMembers).values({
                        workspaceId: workspace.id,
                        userId: user.id,
                        role: 'owner',
                    });
                },
            },
        },
    },
});

export type Auth = typeof auth;
