import { handleContact, type ContactEnv } from './contact.ts';
import { apiResponse } from './response.ts';
interface Env extends ContactEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}
export default {
  async fetch(request: Request, env: Env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/contact') return handleContact(request, env);
    if (path === '/api' || path.startsWith('/api/')) return apiResponse(404, 'not_found');
    return env.ASSETS.fetch(request);
  }
};
