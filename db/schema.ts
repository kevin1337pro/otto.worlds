import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const demoOrders = sqliteTable('demo_orders', {
  attemptId: text('attempt_id').primaryKey().notNull(),
  fingerprint: text('fingerprint').notNull(),
  reference: text('reference').notNull().unique(),
  receiptJson: text('receipt_json').notNull(),
  delivery: text('delivery').notNull(),
  createdAt: text('created_at').notNull(),
  ownerId: text('owner_id'),
  historyVersion: integer('history_version'),
  itemLabelsJson: text('item_labels_json'),
}, table => [
  index('demo_orders_owner_history').on(table.ownerId, table.createdAt, table.reference),
]);
