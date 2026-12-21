// The project's Drizzle schema — the source of truth for `npm run db:generate` (A3.5). Add the app's tables
// below. Event logs, telemetry and analytics streams do not belong in this database (A3.18).
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export * from './schema.auth';

/** AlertConfiguration: one work site (obra / centro de trabajo) with its location, heat thresholds and work hours. */
export const alertConfigurations = sqliteTable(
  'alert_configurations',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    place: text().notNull(),
    latitude: real().notNull(),
    longitude: real().notNull(),
    /** Apparent-temperature thresholds (°C) for the moderate, high and extreme risk levels. */
    thresholdCaution: real().notNull().default(27),
    thresholdDanger: real().notNull().default(32),
    thresholdExtreme: real().notNull().default(40),
    /** 'HH:MM' */
    workStart: text().notNull().default('07:00'),
    workEnd: text().notNull().default('15:00'),
    isPrimary: integer({ mode: 'boolean' }).notNull().default(false),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  },
  (t) => [
    index('alert_configurations_created_at_idx').on(t.createdAt),
    index('alert_configurations_primary_idx').on(t.isPrimary, t.createdAt),
  ],
);

/** A crew (equipo / cuadrilla) working at one site in one shift. */
export const crews = sqliteTable(
  'crews',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    leader: text().notNull().default(''),
    workers: integer().notNull().default(1),
    activity: text().notNull().default(''),
    alertConfigurationId: text()
      .notNull()
      .references(() => alertConfigurations.id),
    shiftStart: text().notNull().default('07:00'),
    shiftEnd: text().notNull().default('15:00'),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull().$defaultFn(() => new Date()),
  },
  (t) => [index('crews_alert_configuration_id_idx').on(t.alertConfigurationId), index('crews_created_at_idx').on(t.createdAt)],
);
