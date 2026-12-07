// MCP endpoint for Claude Code: Authorization: Bearer <MCP_TOKEN>
export default defineEventHandler((event) => {
  const auth = getRequestHeader(event, 'authorization') || '';
  return handleMcp(event, auth.replace(/^Bearer\s+/i, ''));
});
