/**
 * Erro de domínio com status HTTP e código estável para o cliente.
 * O manipulador global (app.ts) converte para `{ error: { code, message } }`.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
