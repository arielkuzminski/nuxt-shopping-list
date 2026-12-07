// Every /api route except login requires the device session cookie.
// /mcp has its own token check (server/routes/mcp*).
export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname;
  if (!path.startsWith('/api/') || path === '/api/login') return;

  if (!hasSession(event)) {
    throw createError({ statusCode: 401, message: 'Login required' });
  }
  // Keep the device logged in indefinitely.
  setSession(event);
});
