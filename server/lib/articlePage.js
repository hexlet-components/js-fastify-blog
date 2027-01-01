// @ts-check

import { getCommentAuthor } from "./commentAuthor.js";
import { listComments, toCommentView } from "./comments.js";

export const renderArticlePage = async (
  app,
  req,
  reply,
  { article, comment = null, errors = null, statusCode = 200 },
) => {
  const rows = await listComments(app, article.id);
  const authorName = getCommentAuthor(req).name ?? "";

  reply.code(statusCode);
  reply.render("articles/show", {
    article,
    comments: rows.map((row) => toCommentView(req, row)),
    comment: comment ?? { authorName, content: "" },
    errors,
  });

  return reply;
};
