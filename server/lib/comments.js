// @ts-check

import { and, asc, desc, eq } from "drizzle-orm";
import { comments } from "../../db/schema/index.js";
import { canManageComment } from "./commentAuthor.js";

export const normalizeSort = (value) => (value === "oldest" ? "oldest" : "newest");

// По умолчанию новые сверху. id вторым ключом, чтобы порядок не зависел от
// совпадения createdAt у комментариев, добавленных в одну миллисекунду.
export const listComments = (app, articleId, sort = "newest") => {
  const order =
    normalizeSort(sort) === "oldest"
      ? [asc(comments.createdAt), asc(comments.id)]
      : [desc(comments.createdAt), desc(comments.id)];

  return app.db
    .select()
    .from(comments)
    .where(eq(comments.articleId, Number(articleId)))
    .orderBy(...order);
};

export const findComment = async (app, articleId, commentId) => {
  const [comment] = await app.db
    .select()
    .from(comments)
    .where(and(eq(comments.id, Number(commentId)), eq(comments.articleId, Number(articleId))))
    .limit(1);

  return comment ?? null;
};

// Чужой комментарий неотличим от несуществующего: маршруты отвечают на него
// 404, чтобы не раскрывать, что такой комментарий есть.
export const findOwnComment = async (app, req, articleId, commentId) => {
  const comment = await findComment(app, articleId, commentId);

  return canManageComment(req, comment) ? comment : null;
};

// В шаблон не попадают authorToken и articleId: токен — секрет сессии, а
// статья уже известна шаблону.
export const toCommentView = (req, comment) => ({
  id: comment.id,
  authorName: comment.authorName,
  content: comment.content,
  createdAt: comment.createdAt,
  canEdit: canManageComment(req, comment),
});
