export class ResolverError extends Error {
  constructor(message, code = 'RESOLVER_ERROR') {
    super(message);
    this.name = 'ResolverError';
    this.code = code;
  }
}
