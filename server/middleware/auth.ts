// Every /api route except login requires the device session cookie.
// /mcp has its own token check (server/routes/mcp*).
export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname;
  if (!path.startsWith('/api/')) return;

  // Block state-changing requests sent from other sites (incl. other *.wotan91.pl pages).
  if (event.method !== 'GET' && event.method !== 'HEAD') {
    const site = getRequestHeader(event, 'sec-fetch-site');
    if (site && site !== 'same-origin') {
      throw createError({ statusCode: 403, message: 'Cross-site request blocked' });
    }
  }
  if (path === '/api/login') return;

  if (!hasSession(event)) {
    throw createError({ statusCode: 401, message: 'Login required' });
  }
  // Keep the device logged in indefinitely.
  setSession(event);
});
