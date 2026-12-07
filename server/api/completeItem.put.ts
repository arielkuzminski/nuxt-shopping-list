import { completeItem, getAllItems } from '../db/items';

export default defineEventHandler(async (event) => {
  const body = await readBody<{ item?: { id?: unknown; isCompleted?: unknown } }>(event);
  const id = body?.item?.id;
  const isCompleted = body?.item?.isCompleted;
  if (!Number.isInteger(id) || typeof isCompleted !== 'boolean') {
    return validationError('Invalid item data');
  }

  await completeItem({ id: id as number, name: '', isCompleted });
  const items = await getAllItems();
  return successResponse({ items });
});
