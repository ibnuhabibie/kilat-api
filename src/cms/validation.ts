import { Field, FieldValidation } from './types';

/**
 * Validates a field value against its field definition
 */
export function validateFieldValue(field: Field, value: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check required
    if (field.required && (value === null || value === undefined || value === '')) {
        errors.push(`${field.label} is required`);
        return { valid: false, errors };
    }

    // If value is empty and not required, skip validation
    if (value === null || value === undefined || value === '') {
        return { valid: true, errors: [] };
    }

    // Type-specific validation
    switch (field.type) {
        case 'text':
            if (typeof value !== 'string') {
                errors.push(`${field.label} must be a string`);
            } else {
                if (field.minLength && value.length < field.minLength) {
                    errors.push(`${field.label} must be at least ${field.minLength} characters`);
                }
                if (field.maxLength && value.length > field.maxLength) {
                    errors.push(`${field.label} must be at most ${field.maxLength} characters`);
                }
                if (field.pattern && !new RegExp(field.pattern).test(value)) {
                    errors.push(`${field.label} does not match the required pattern`);
                }
            }
            break;

        case 'number':
            if (typeof value !== 'number') {
                errors.push(`${field.label} must be a number`);
            } else {
                if (field.min !== undefined && value < field.min) {
                    errors.push(`${field.label} must be at least ${field.min}`);
                }
                if (field.max !== undefined && value > field.max) {
                    errors.push(`${field.label} must be at most ${field.max}`);
                }
                if (field.format === 'integer' && !Number.isInteger(value)) {
                    errors.push(`${field.label} must be an integer`);
                }
            }
            break;

        case 'boolean':
            if (typeof value !== 'boolean') {
                errors.push(`${field.label} must be a boolean`);
            }
            break;

        case 'email':
            if (typeof value !== 'string') {
                errors.push(`${field.label} must be a string`);
            } else {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    errors.push(`${field.label} must be a valid email address`);
                }
            }
            break;

        case 'url':
            if (typeof value !== 'string') {
                errors.push(`${field.label} must be a string`);
            } else {
                try {
                    new URL(value);
                } catch {
                    errors.push(`${field.label} must be a valid URL`);
                }
            }
            break;

        case 'date':
        case 'datetime':
            if (typeof value !== 'string' && !(value instanceof Date)) {
                errors.push(`${field.label} must be a valid date`);
            } else {
                const date = new Date(value);
                if (isNaN(date.getTime())) {
                    errors.push(`${field.label} must be a valid date`);
                }
                if (field.min && date < new Date(field.min)) {
                    errors.push(`${field.label} must be after ${field.min}`);
                }
                if (field.max && date > new Date(field.max)) {
                    errors.push(`${field.label} must be before ${field.max}`);
                }
            }
            break;

        case 'select':
            if (typeof value !== 'string') {
                errors.push(`${field.label} must be a string`);
            } else {
                const validOptions = field.options.map(opt => opt.value);
                if (!validOptions.includes(value)) {
                    errors.push(`${field.label} must be one of: ${validOptions.join(', ')}`);
                }
            }
            break;

        case 'multiselect':
            if (!Array.isArray(value)) {
                errors.push(`${field.label} must be an array`);
            } else {
                const validOptions = field.options.map(opt => opt.value);
                const invalidValues = value.filter(v => !validOptions.includes(v));
                if (invalidValues.length > 0) {
                    errors.push(`${field.label} contains invalid values: ${invalidValues.join(', ')}`);
                }
            }
            break;

        case 'media':
            if (field.multiple) {
                if (!Array.isArray(value)) {
                    errors.push(`${field.label} must be an array`);
                }
            } else {
                if (typeof value !== 'string') {
                    errors.push(`${field.label} must be a media ID`);
                }
            }
            break;

        case 'relation':
            if (field.relationType === 'one-to-many' || field.relationType === 'many-to-many') {
                if (!Array.isArray(value)) {
                    errors.push(`${field.label} must be an array of IDs`);
                }
            } else {
                if (typeof value !== 'string') {
                    errors.push(`${field.label} must be an ID`);
                }
            }
            break;

        case 'json':
            if (typeof value !== 'object') {
                errors.push(`${field.label} must be a valid JSON object`);
            }
            break;

        case 'richtext':
            if (typeof value !== 'string' && typeof value !== 'object') {
                errors.push(`${field.label} must be a string or rich text object`);
            }
            break;
    }

    // Custom validations
    if (field.validations) {
        for (const validation of field.validations) {
            // Custom validation logic can be added here
        }
    }

    return { valid: errors.length === 0, errors };
}

/**
 * Validates all fields in an entry
 */
export function validateEntry(fields: Field[], data: Record<string, any>): { valid: boolean; errors: Record<string, string[]> } {
    const errors: Record<string, string[]> = {};

    for (const field of fields) {
        const value = data[field.name];
        const result = validateFieldValue(field, value);

        if (!result.valid) {
            errors[field.name] = result.errors;
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
    };
}

/**
 * Generates a slug from a string
 */
export function generateSlug(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * Checks if a slug is unique within a workspace
 */
export async function isSlugUnique(
    db: any,
    table: any,
    slug: string,
    workspaceId: string,
    excludeId?: string
): Promise<boolean> {
    const { eq, and, ne } = await import('drizzle-orm');

    const conditions = excludeId
        ? and(eq(table.slug, slug), eq(table.workspaceId, workspaceId), ne(table.id, excludeId))
        : and(eq(table.slug, slug), eq(table.workspaceId, workspaceId));

    const existing = await db.select().from(table).where(conditions).limit(1);

    return existing.length === 0;
}
