import { handleContact, type ContactEnv } from './contact.ts';
interface Env extends ContactEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}
export default {
  async fetch(request: Request, env: Env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/contact') return handleContact(request, env);
    if (path.startsWith('/api/')) return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
    return env.ASSETS.fetch(request);
  }
};
