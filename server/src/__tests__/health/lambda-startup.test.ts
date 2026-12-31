import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

describe('Lambda startup', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('starts without a writable working directory and serves preflight and health requests', async() => {
    vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'test-function');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ALLOWED_ORIGINS', 'https://lab1.warteamx.com');
    vi.stubEnv('SUPABASE_KEY', 'test-key');
    vi.spyOn(process, 'cwd').mockReturnValue('/dev/null');

    await import('../../common/utils/logger');
    vi.restoreAllMocks();

    const { default: app } = await import('../../app');
    const preflight = await request(app)
      .options('/api/todo?view=day&status=pending&limit=300')
      .set('Origin', 'https://lab1.warteamx.com')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(preflight.status).toBe(200);
    expect(preflight.headers['access-control-allow-origin']).toBe(
      'https://lab1.warteamx.com'
    );
    expect(preflight.headers['access-control-allow-headers']).toContain(
      'Authorization'
    );

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
  });
});
