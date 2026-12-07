export default defineEventHandler(async (event) => {
  const body = await readBody<{ password?: string }>(event);
  if (!checkPassword(body?.password)) {
    throw createError({ statusCode: 401, message: 'Wrong password' });
  }
  setSession(event);
  return { success: true };
});
