// Dev entry point: defaults NODE_ENV to 'development' (cross-platform) so the dev-only JWT key is allowed.
// An explicitly set NODE_ENV (e.g. 'production') is never overridden.
process.env.NODE_ENV = process.env.NODE_ENV || 'development';
// eslint-disable-next-line @typescript-eslint/no-require-imports -- must load after NODE_ENV is set (imports are hoisted)
require('./index');
