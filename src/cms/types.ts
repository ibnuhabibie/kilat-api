// Field Types for CMS
export type FieldType =
    | 'text'
    | 'richtext'
    | 'number'
    | 'boolean'
    | 'date'
    | 'datetime'
    | 'email'
    | 'url'
    | 'select'
    | 'multiselect'
    | 'media'
    | 'relation'
    | 'json';

export interface BaseField {
    id: string;
    name: string;
    label: string;
    type: FieldType;
    description?: string;
    required: boolean;
    unique?: boolean;
    defaultValue?: any;
    validations?: FieldValidation[];
}

export interface FieldValidation {
    type: 'min' | 'max' | 'pattern' | 'custom';
    value: any;
    message?: string;
}

export interface TextField extends BaseField {
    type: 'text';
    minLength?: number;
    maxLength?: number;
    pattern?: string;
}

export interface RichTextField extends BaseField {
    type: 'richtext';
    allowedFormats?: ('bold' | 'italic' | 'underline' | 'link' | 'heading' | 'list' | 'code')[];
}

export interface NumberField extends BaseField {
    type: 'number';
    min?: number;
    max?: number;
    step?: number;
    format?: 'integer' | 'float' | 'decimal';
}

export interface BooleanField extends BaseField {
    type: 'boolean';
}

export interface DateField extends BaseField {
    type: 'date' | 'datetime';
    min?: string;
    max?: string;
}

export interface EmailField extends BaseField {
    type: 'email';
}

export interface UrlField extends BaseField {
    type: 'url';
}

export interface SelectField extends BaseField {
    type: 'select' | 'multiselect';
    options: SelectOption[];
}

export interface SelectOption {
    label: string;
    value: string;
}

export interface MediaField extends BaseField {
    type: 'media';
    allowedTypes?: ('image' | 'video' | 'audio' | 'document')[];
    maxSize?: number; // in bytes
    multiple?: boolean;
}

export interface RelationField extends BaseField {
    type: 'relation';
    relatedCollection: string;
    relationType: 'one-to-one' | 'one-to-many' | 'many-to-many';
    displayField?: string; // Which field to display from related collection
}

export interface JsonField extends BaseField {
    type: 'json';
    schema?: any; // JSON Schema for validation
}

export type Field =
    | TextField
    | RichTextField
    | NumberField
    | BooleanField
    | DateField
    | EmailField
    | UrlField
    | SelectField
    | MediaField
    | RelationField
    | JsonField;

// Collection (Content Type) Definition
export interface Collection {
    id: string;
    workspaceId: string;
    name: string;
    slug: string;
    description?: string;
    fields: Field[];
    settings: CollectionSettings;
    createdAt: Date;
    updatedAt: Date;
}

export interface CollectionSettings {
    displayField?: string; // Which field to use as the entry title
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
    enableDrafts?: boolean;
    enableVersioning?: boolean;
    enableLocalization?: boolean;
    locales?: string[];
}

// Entry (Content) Definition
export interface Entry {
    id: string;
    collectionId: string;
    workspaceId: string;
    data: Record<string, any>;
    status: 'draft' | 'published' | 'archived';
    publishedAt?: Date;
    createdBy: string;
    updatedBy?: string;
    createdAt: Date;
    updatedAt: Date;
}

// API Request/Response Types
export interface CreateCollectionRequest {
    name: string;
    slug?: string;
    description?: string;
    fields: Omit<Field, 'id'>[];
    settings?: Partial<CollectionSettings>;
}

export interface UpdateCollectionRequest {
    name?: string;
    description?: string;
    fields?: Field[];
    settings?: Partial<CollectionSettings>;
}

export interface CreateEntryRequest {
    data: Record<string, any>;
    status?: 'draft' | 'published';
}

export interface UpdateEntryRequest {
    data?: Record<string, any>;
    status?: 'draft' | 'published' | 'archived';
}

export interface ListEntriesQuery {
    page?: number;
    limit?: number;
    sort?: string;
    order?: 'asc' | 'desc';
    status?: 'draft' | 'published' | 'archived';
    search?: string;
    filters?: Record<string, any>;
}
