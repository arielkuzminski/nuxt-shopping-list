// MCP endpoint for connectors that cannot send headers (claude.ai): /mcp/<MCP_TOKEN>
export default defineEventHandler((event) => handleMcp(event, getRouterParam(event, 'token')));
