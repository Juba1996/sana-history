import { handleComics } from './comics.mjs';
import { handleGemini } from './gemini.mjs';
import { handleAccounts } from './accounts.mjs';
import { handleClasses } from './classes.mjs';
import { handleUsers } from './users.mjs';
import { handlePlus } from './plus.mjs';
import { handleCerts } from './certs.mjs';
import { handleCoins } from './coins.mjs';
import { handlePrivacy } from './privacy.mjs';
import { handleTeacherAi } from './teacher-ai.mjs';

export { CoinVault } from './coins.mjs';
export { ClassBattle } from './battle-live.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/health') return Response.json({ok:true,service:'sana-history'}, {headers:{'Cache-Control':'no-store'}});
      if (url.pathname === '/api/comics/session' && request.method === 'POST' && env.ADMIN_RATE_LIMITER) {
        const {success} = await env.ADMIN_RATE_LIMITER.limit({key:request.headers.get('CF-Connecting-IP') || 'unknown'});
        if (!success) return Response.json({error:'Too many sign-in attempts. Try again later.'}, {status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}});
      }
      if (url.pathname === '/api/comics' || url.pathname.startsWith('/api/comics/')) {
        const response = await handleComics(request,env);
        if (response) return response;
      }
      if (url.pathname.startsWith('/api/auth/') || url.pathname === '/api/progress') {
        const response = await handleAccounts(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/profile' || url.pathname === '/api/admin/users' || url.pathname.startsWith('/api/admin/users/')) {
        const response = await handleUsers(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/privacy' || url.pathname === '/api/account' || url.pathname.startsWith('/api/account/') || url.pathname === '/api/admin/privacy' || url.pathname === '/api/admin/old-answers') {
        const response = await handlePrivacy(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/plus' || url.pathname === '/api/admin/plus-text') {
        const response = await handlePlus(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/certs' || url.pathname.startsWith('/api/certs/') || url.pathname.endsWith('/cert-name')) {
        const response = await handleCerts(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/class' || url.pathname.startsWith('/api/class/')) {
        const response = await handleClasses(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/coins' || url.pathname.startsWith('/api/coins/')) {
        const response = await handleCoins(request,env);
        if (response) return response;
      }
      if (url.pathname === '/api/teacher-ai') {
        const response = await handleTeacherAi(request,env);
        if (response) return response;
      }
      if (url.pathname.startsWith('/api/ai/')) {
        const response = await handleGemini(request,env);
        if (response) return response;
      }
      if (url.pathname.startsWith('/api/')) return Response.json({error:'Not found'}, {status:404,headers:{'Cache-Control':'no-store'}});
      return env.ASSETS.fetch(request);
    } catch {
      return Response.json({error:'The request could not be completed. Please try again.'}, {status:500,headers:{'Cache-Control':'no-store'}});
    }
  }
};
