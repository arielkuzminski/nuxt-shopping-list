import { addNewItem } from '../db/items';
import { LABELS } from '../../app/types/item';
import type { LabelType } from '../../app/types/item';

const MAX_NAME_LENGTH = 500;

export default defineEventHandler(async (event) => {
  const body = await readBody<{ item?: unknown; label?: unknown }>(event);
  const name = typeof body?.item === 'string' ? body.item.trim() : '';
  if (!name || name.length > MAX_NAME_LENGTH) {
    return validationError(`Item name must be a non-empty string up to ${MAX_NAME_LENGTH} characters`);
  }
  const label = body?.label ?? null;
  if (label !== null && !LABELS.some((l) => l.id === label)) {
    return validationError('Unknown label');
  }

  const items = await addNewItem(name, label as LabelType);
  return successResponse({ items });
});
