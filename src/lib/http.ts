import { NextResponse } from 'next/server';
import { z } from 'zod';

export type FieldErrors = Record<string, string[]>;
export type ErrorCode =
  'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL';

export interface ActionError {
  code: ErrorCode;
  message: string;
  fieldErrors?: FieldErrors;
}

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
};

export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const { fieldErrors, formErrors } = z.flattenError(error);
  const result: FieldErrors = {};
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) result[field] = messages;
  }
  if (formErrors.length > 0) result._form = formErrors;
  return result;
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function jsonError(
  status: number,
  message: string,
  fieldErrors?: FieldErrors,
): NextResponse {
  const body =
    fieldErrors && Object.keys(fieldErrors).length > 0
      ? { error: message, fieldErrors }
      : { error: message };
  return NextResponse.json(body, { status });
}

export function errorResponse(error: ActionError): NextResponse {
  return jsonError(STATUS_BY_CODE[error.code], error.message, error.fieldErrors);
}

export async function parseJsonBody(
  request: Request,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, data: await request.json() };
  } catch {
    return { ok: false, response: jsonError(400, 'Invalid JSON body') };
  }
}
