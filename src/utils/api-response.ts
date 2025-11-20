export function successResponse(data: any, message?: string) {
    return {
        message,
        data
    };
}

export function errorResponse(message: string, code: string = 'ERROR', details?: any) {
    return {
        code,
        message,
        details
    };
}
