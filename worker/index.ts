import { handleCheckout } from './checkout';

type Bindings = Parameters<typeof handleCheckout>[1] & {
  ASSETS: { fetch(request: Request): Promise<Response> };
};

export default {
  async fetch(request: Request, env: Bindings): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/checkout' || pathname.startsWith('/api/checkout/')) {
      return handleCheckout(request, env);
    }
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return new Response(null, { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
};
