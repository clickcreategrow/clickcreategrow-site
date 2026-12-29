// Drafts are for review on preview links only. On the live domain they don't exist.
export const onRequest = (context) => {
  const host = new URL(context.request.url).hostname;
  if (/(^|\.)clickcreategrow\.com$/.test(host)) return new Response('Not found', { status: 404 });
  return context.next();
};
