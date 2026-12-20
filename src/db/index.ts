import { createClient } from '@libsql/client/web';
import { drizzle } from 'drizzle-orm/libsql/web';

import * as schema from './schema';

const client = createClient({
  url: process.env.TURSO_DATABASE_URL || 'libsql://placeholder.turso.io',
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema, casing: 'snake_case' });
