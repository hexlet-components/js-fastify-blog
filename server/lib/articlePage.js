// @ts-check

import { getCommentAuthor } from "./commentAuthor.js";
import { listComments, normalizeSort, toCommentView } from "./comments.js";

export const articleUrl = (app, articleId, sort = "newest") => {
  const url = app.reverse("article", { id: articleId });

  return normalizeSort(sort) === "oldest" ? `${url}?sort=oldest` : url;
};

export const renderArticlePage = async (
  app,
  req,
  reply,
  { article, comment = null, errors = null, statusCode = 200, sort = "newest" },
) => {
  const normalizedSort = normalizeSort(sort);
  const rows = await listComments(app, article.id, normalizedSort);
  const authorName = getCommentAuthor(req).name ?? "";

  reply.code(statusCode);
  reply.render("articles/show", {
    article,
    comments: rows.map((row) => toCommentView(req, row)),
    comment: comment ?? { authorName, content: "" },
    errors,
    sort: normalizedSort,
    sortQuery: normalizedSort === "oldest" ? "?sort=oldest" : "",
  });

  return reply;
};
