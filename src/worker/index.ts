interface Env {
  ASSETS: Fetcher
}

// The app is local-first and talks to Supabase directly from the browser.
// The Worker only serves the built SPA.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      return Response.json({ error: 'Not found' }, { status: 404 })
    }
    return env.ASSETS.fetch(request)
  },
}
