import { deleteItem, getAllItems } from '../db/items';

const MAX_IDS = 200;

export default defineEventHandler(async (event) => {
  const body = await readBody<{ itemIds?: unknown }>(event);
  const ids = body?.itemIds;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_IDS || !ids.every(Number.isInteger)) {
    return validationError(`itemIds must be a non-empty array of up to ${MAX_IDS} integer ids`);
  }

  await Promise.all((ids as number[]).map((id) => deleteItem(id)));
  const items = await getAllItems();
  return successResponse({ items });
});
