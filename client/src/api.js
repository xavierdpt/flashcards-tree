// Every backend call goes through POST /api/ops/:name. The HTTP API only serves the
// read operations: writes are done from Claude sessions with the MCP / command line tools.
export async function op(name, input = {}) {
  const res = await fetch(`/api/ops/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return resultOf(await res.json());
}

function resultOf(body) {
  if (body.error) throw Object.assign(new Error(body.error.message), { code: body.error.code });
  return body.result;
}

/** The id of the deck that holds a card. */
export const deckOfCard = async (id) => resultOf(await (await fetch(`/api/cards/${id}`)).json()).deck_id;

export * from '../../server/limits.js';
export const parseTags = (s) => s.split(',').map((t) => t.trim()).filter(Boolean);
