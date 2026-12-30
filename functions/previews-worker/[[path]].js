// The worker's source lives in this repo but must not be served as a page.
export const onRequest = () => new Response('Not found', { status: 404 });
