import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Диалект один, PostgreSQL: локально его роль играет PGlite (тот же postgres,
// собранный в WebAssembly), на деплое настоящий сервер. Раньше диалектов было
// два, и схему приходилось держать в двух файлах: типы колонок drizzle берёт
// из разных пакетов, и таблица из sqlite-core в pg-core не подходит.
//
// Колонки в snake_case: так их создала первая миграция, и существующая база
// должна остаться читаемой.
export const articles = pgTable("articles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { mode: "string" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "string" }).notNull().defaultNow(),
});

// Автор комментария определяется сессией браузера, аккаунтов в приложении нет.
// author_token — случайный токен из сессии: по нему сервер понимает, что
// комментарий принадлежит этому читателю, и разрешает его править и удалять.
// Наружу токен не выводится.
export const comments = pgTable(
  "comments",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    authorName: text("author_name").notNull(),
    authorToken: text("author_token").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { mode: "string" }).notNull().defaultNow(),
  },
  (table) => [index("comments_article_id_idx").on(table.articleId)],
);

export default { articles, comments };
