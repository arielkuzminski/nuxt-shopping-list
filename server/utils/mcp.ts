// Minimal stateless MCP server (Streamable HTTP transport, JSON responses only).
import type { H3Event } from 'h3';
import { addNewItem, completeItem, deleteItem, getAllItems } from '../db/items';
import type { ItemDTO, LabelType } from '../../app/types/item';
import { LABELS } from '../../app/types/item';

const SUPPORTED_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const LABEL_IDS = LABELS.map((l) => l.id as string);

type JsonRpcMessage = { jsonrpc: '2.0'; id?: string | number | null; method?: string; params?: any };

const TOOLS = [
  {
    name: 'list_items',
    title: 'Pokaż listę',
    description:
      'Returns the items of the to-do / shopping list (lista.wotan91.pl). Each line: id, status ([x] = done), label, name. Labels: ariel, xfg (the gym), baba, wspolna (shared).',
    inputSchema: {
      type: 'object',
      properties: {
        include_completed: { type: 'boolean', description: 'Include completed items (default true).' },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'add_item',
    title: 'Dodaj pozycję',
    description: 'Adds a new item to the list.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Item text.' },
        label: { type: 'string', enum: LABEL_IDS, description: 'Optional label.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'set_completed',
    title: 'Odhacz / odznacz',
    description: 'Marks an item as done (completed=true, default) or not done (completed=false). Get the id from list_items.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        completed: { type: 'boolean', description: 'Default true.' },
      },
      required: ['id'],
    },
    annotations: { idempotentHint: true },
  },
  {
    name: 'delete_items',
    title: 'Usuń pozycje',
    description: 'Permanently deletes items by id. Prefer set_completed unless the user asks to delete.',
    inputSchema: {
      type: 'object',
      properties: { ids: { type: 'array', items: { type: 'number' }, minItems: 1 } },
      required: ['ids'],
    },
    annotations: { destructiveHint: true },
  },
];

function formatItems(items: ItemDTO[], includeCompleted = true): string {
  const shown = includeCompleted ? items : items.filter((i) => !i.is_completed);
  if (!shown.length) return 'Lista jest pusta.';
  return shown
    .map((i) => `${i.id} | ${i.is_completed ? '[x]' : '[ ]'} | ${i.label ?? '-'} | ${i.name}`)
    .join('\n');
}

async function callTool(name: string, args: any): Promise<string> {
  args = args || {};
  switch (name) {
    case 'list_items':
      return formatItems(await getAllItems(), args.include_completed !== false);
    case 'add_item': {
      const text = typeof args.name === 'string' ? args.name.trim() : '';
      if (!text) throw new Error('name must be a non-empty string');
      if (args.label != null && !LABEL_IDS.includes(args.label)) throw new Error(`label must be one of: ${LABEL_IDS.join(', ')}`);
      const items = await addNewItem(text, (args.label ?? null) as LabelType);
      return `Dodano „${text}”.\n\n${formatItems(items)}`;
    }
    case 'set_completed': {
      const id = Number(args.id);
      const items = await getAllItems();
      const item = items.find((i) => i.id === id);
      if (!item) throw new Error(`No item with id ${args.id}`);
      const completed = args.completed !== false;
      await completeItem({ id, name: item.name, isCompleted: completed, label: item.label });
      return `${completed ? 'Odhaczono' : 'Odznaczono'}: „${item.name}”.`;
    }
    case 'delete_items': {
      const ids: number[] = Array.isArray(args.ids) ? args.ids.map(Number) : [];
      if (!ids.length) throw new Error('ids must be a non-empty array');
      const items = await getAllItems();
      const found = items.filter((i) => ids.includes(i.id));
      await Promise.all(found.map((i) => deleteItem(i.id)));
      return `Usunięto: ${found.map((i) => `„${i.name}”`).join(', ') || 'nic (brak takich id)'}.`;
    }
    default:
      throw Object.assign(new Error(`Unknown tool: ${name}`), { rpcCode: -32602 });
  }
}

async function handleMessage(msg: JsonRpcMessage): Promise<object | null> {
  const isRequest = msg && msg.id !== undefined && msg.id !== null && typeof msg.method === 'string';
  if (!isRequest) return null; // notifications and responses need no reply
  const reply = (result: object) => ({ jsonrpc: '2.0', id: msg.id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id: msg.id, error: { code, message } });

  switch (msg.method) {
    case 'initialize': {
      const requested = msg.params?.protocolVersion;
      return reply({
        protocolVersion: SUPPORTED_VERSIONS.includes(requested) ? requested : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'lista-wotan91', title: 'Lista Ariela', version: '1.0.0' },
        instructions:
          'Ariel’s personal to-do / shopping list. Use list_items to find ids, then set_completed to tick items off. Delete only when explicitly asked.',
      });
    }
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call':
      try {
        const text = await callTool(msg.params?.name, msg.params?.arguments);
        return reply({ content: [{ type: 'text', text }] });
      } catch (e: any) {
        if (e?.rpcCode) return fail(e.rpcCode, e.message);
        return reply({ content: [{ type: 'text', text: `Błąd: ${e?.message || e}` }], isError: true });
      }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export async function handleMcp(event: H3Event, token: string | undefined | null) {
  if (!checkMcpToken(token)) {
    throw createError({ statusCode: 401, message: 'Invalid MCP token' });
  }
  if (event.method !== 'POST') {
    setResponseHeader(event, 'Allow', 'POST');
    throw createError({ statusCode: 405, message: 'Only POST is supported' });
  }
  const body = await readBody(event);
  const messages: JsonRpcMessage[] = Array.isArray(body) ? body : [body];
  const replies = (await Promise.all(messages.map(handleMessage))).filter(Boolean);
  if (!replies.length) {
    setResponseStatus(event, 202);
    return '';
  }
  setResponseHeader(event, 'Content-Type', 'application/json');
  return Array.isArray(body) ? replies : replies[0];
}
