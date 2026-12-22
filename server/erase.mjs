/** Erasing a person's data completely: used by the user's own «delete my account» and by the admin's delete.
 * The record and the sessions go last, so if something fails half-way the user is still signed in and can repeat it. */

async function dropPrefix(env, prefix) {
  let cursor;
  do {
    const page = await env.ACCOUNTS.list({prefix, cursor});
    await Promise.all(page.keys.map(k => env.ACCOUNTS.delete(k.name)));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
}

/** A class with its students' names and results, homework and battles. */
export async function eraseClass(env, code) {
  await dropPrefix(env, `member:${code}:`);
  await Promise.all(['class:', 'hw:', 'daybattle:', 'battle:'].map(p => env.ACCOUNTS.delete(p + code)));
}

export async function endSessions(env, record) {
  await Promise.all((record.sessions || []).map(id => env.ACCOUNTS.delete('session:' + id)));
  record.sessions = [];
}

export async function eraseUser(env, sub) {
  const kv = env.ACCOUNTS;
  for (const code of await kv.get('teacher:' + sub, 'json') || []) await eraseClass(env, code);
  await dropPrefix(env, `aiq:${sub}:`);
  if (env.COINS) for (const name of [sub, 'teacher:' + sub]) {
    const r = await env.COINS.get(env.COINS.idFromName(name)).fetch(new Request('https://coins.internal/erase', {method: 'POST', body: '{}'}));
    if (!r.ok) throw new Error('erase_failed');
  }
  /* certificates show a name to anyone with the number (server/certs.mjs) */
  const certs = (await kv.get('certs:' + sub, 'json'))?.list || [];
  await Promise.all(certs.map(c => kv.delete('cert:' + c.code)));
  await Promise.all(['teacher:', 'progress:', 'certs:'].map(p => kv.delete(p + sub)));
  const record = await kv.get('user:' + sub, 'json');
  await kv.delete('user:' + sub);
  if (record) await endSessions(env, record);
}
