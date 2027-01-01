// @ts-check

import { eq } from "drizzle-orm";
import i18next from "i18next";
import { comments } from "../../db/schema/index.js";
import { renderArticlePage } from "../lib/articlePage.js";
import { findArticle } from "../lib/articles.js";
import { ensureCommentAuthor } from "../lib/commentAuthor.js";
import { findOwnComment } from "../lib/comments.js";
import { validateComment, validateCommentEdit } from "../validators/comment.js";

export default (app) => {
  app
    .post("/articles/:id/comments", { name: "articleComments" }, async (req, reply) => {
      const article = await findArticle(app, req.params.id);

      if (!article) {
        return reply.notFound();
      }

      const { data, errors } = validateComment(req.body?.data);

      if (errors) {
        req.flash("error", i18next.t("views.comment.create.error"));
        return renderArticlePage(app, req, reply, {
          article,
          comment: req.body?.data ?? {},
          errors,
          statusCode: 422,
        });
      }

      const author = ensureCommentAuthor(req, data.authorName);

      await app.db.insert(comments).values({
        articleId: article.id,
        authorName: author.name,
        authorToken: author.token,
        content: data.content,
      });

      req.flash("info", i18next.t("views.comment.create.success"));
      reply.redirect(app.reverse("article", { id: article.id }));
      return reply;
    })
    .get(
      "/articles/:id/comments/:commentId/edit",
      { name: "editArticleComment" },
      async (req, reply) => {
        const article = await findArticle(app, req.params.id);

        if (!article) {
          return reply.notFound();
        }

        const comment = await findOwnComment(app, req, article.id, req.params.commentId);

        if (!comment) {
          return reply.notFound();
        }

        reply.render("comments/edit", { article, comment });
        return reply;
      },
    )
    .patch(
      "/articles/:id/comments/:commentId",
      { name: "updateArticleComment" },
      async (req, reply) => {
        const article = await findArticle(app, req.params.id);

        if (!article) {
          return reply.notFound();
        }

        const comment = await findOwnComment(app, req, article.id, req.params.commentId);

        if (!comment) {
          return reply.notFound();
        }

        const { data, errors } = validateCommentEdit(req.body?.data);

        if (errors) {
          req.flash("error", i18next.t("views.comment.edit.error"));
          reply.code(422);
          reply.render("comments/edit", {
            article,
            comment: { ...comment, ...req.body?.data },
            errors,
          });
          return reply;
        }

        await app.db
          .update(comments)
          .set({ content: data.content })
          .where(eq(comments.id, comment.id));

        req.flash("info", i18next.t("views.comment.edit.success"));
        reply.redirect(app.reverse("article", { id: article.id }));
        return reply;
      },
    )
    .delete(
      "/articles/:id/comments/:commentId",
      { name: "deleteArticleComment" },
      async (req, reply) => {
        const article = await findArticle(app, req.params.id);

        if (!article) {
          return reply.notFound();
        }

        const comment = await findOwnComment(app, req, article.id, req.params.commentId);

        if (!comment) {
          return reply.notFound();
        }

        try {
          await app.db.delete(comments).where(eq(comments.id, comment.id));
          req.flash("info", i18next.t("views.comment.delete.success"));
        } catch (e) {
          console.log(e);
          req.flash("error", i18next.t("views.comment.delete.error"));
        }

        reply.redirect(app.reverse("article", { id: article.id }));
        return reply;
      },
    );
};
