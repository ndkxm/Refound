/** Lỗi từ server (ProblemDetail, 06 §6.1) hoặc lỗi mạng (`status = 0`). `message` là câu tiếng Việt hiện được cho người dùng. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Lỗi từng trường khi `code = VALIDATION_FAILED`. */
  readonly errors: { field: string; message: string }[];
  readonly retryAfterSeconds?: number;
  /** Id tin cũ khi `code = DUPLICATE_SUSPECTED`. */
  readonly existingItemId?: string;

  constructor(
    status: number,
    code: string,
    message: string,
    extra: {
      errors?: { field: string; message: string }[];
      retryAfterSeconds?: number;
      existingItemId?: string;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = extra.errors ?? [];
    this.retryAfterSeconds = extra.retryAfterSeconds;
    this.existingItemId = extra.existingItemId;
  }
}

export const NETWORK_ERROR = 'NETWORK_ERROR';
/** 409 của `POST /items`: cùng người vừa đăng tin tương tự (FR-MATCH-04), gửi lại với `force=true` để vẫn đăng. */
export const DUPLICATE_SUSPECTED = 'DUPLICATE_SUSPECTED';
export const TIMEOUT = 'TIMEOUT';
