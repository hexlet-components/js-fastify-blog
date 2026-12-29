// @ts-check

import { and, asc, eq } from "drizzle-orm";
import i18next from "i18next";
import { articles, comments } from "../../db/schema/index.js";
import { validateArticle } from "../validators/article.js";
import { validateComment } from "../validators/comment.js";

export default (app) => {
  const findArticle = async (id) => {
    const [article] = await app.db
      .select()
      .from(articles)
      .where(eq(articles.id, Number(id)))
      .limit(1);

    return article ?? null;
  };

  const findComments = async (articleId) =>
    app.db
      .select()
      .from(comments)
      .where(eq(comments.articleId, articleId))
      .orderBy(asc(comments.createdAt), asc(comments.id));

  // Страница статьи и GET, и ошибка валидации комментария рендерят одно и то
  // же: список комментариев плюс (при необходимости) заполненную форму с
  // ошибками.
  const renderArticle = async (reply, article, extra = {}) => {
    reply.render("articles/show", {
      article,
      comments: await findComments(article.id),
      comment: { author: "", content: "" },
      errors: null,
      ...extra,
    });
    return reply;
  };

  const updateArticle = async (req, reply) => {
    const { id } = req.params;
    const article = await findArticle(id);
    const { data, errors } = validateArticle(req.body.data);

    if (errors) {
      req.flash("error", i18next.t("views.article.edit.error"));
      reply.code(422);
      reply.render("articles/edit", { article: { ...article, ...req.body.data }, errors });
      return reply;
    }

    await app.db
      .update(articles)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(articles.id, Number(id)));

    req.flash("info", i18next.t("views.article.edit.success"));
    reply.redirect(app.reverse("articles"));
    return reply;
  };

  const destroyArticle = async (req, reply) => {
    const { id } = req.params;

    try {
      await app.db.delete(articles).where(eq(articles.id, Number(id)));
      req.flash("info", i18next.t("views.article.delete.success"));
    } catch (e) {
      console.log(e);
      req.flash("error", i18next.t("views.article.delete.error"));
    }

    reply.redirect(app.reverse("articles"));
    return reply;
  };

  const createComment = async (req, reply) => {
    const articleId = Number(req.params.articleId);
    const article = Number.isInteger(articleId) ? await findArticle(articleId) : null;

    if (!article) {
      return reply.callNotFound();
    }

    const { data, errors } = validateComment(req.body?.data ?? {});

    if (errors) {
      req.flash("error", i18next.t("views.comment.create.error"));
      reply.code(422);
      return renderArticle(reply, article, {
        comment: req.body?.data ?? {},
        errors,
      });
    }

    const [comment] = await app.db
      .insert(comments)
      .values({ ...data, articleId: article.id })
      .returning();

    req.flash("info", i18next.t("views.comment.create.success"));
    reply.redirect(`${app.reverse("article", { id: article.id })}#comment-${comment.id}`);
    return reply;
  };

  const destroyComment = async (req, reply) => {
    const articleId = Number(req.params.articleId);
    const commentId = Number(req.params.id);
    const article = Number.isInteger(articleId) ? await findArticle(articleId) : null;

    if (!article) {
      return reply.callNotFound();
    }

    if (!Number.isInteger(commentId)) {
      return reply.callNotFound();
    }

    try {
      // Комментарий ищем только среди принадлежащих этой статье: чужой id в
      // URL не должен удалять комментарий другой статьи.
      const [deleted] = await app.db
        .delete(comments)
        .where(and(eq(comments.id, commentId), eq(comments.articleId, article.id)))
        .returning({ id: comments.id });

      if (!deleted) {
        return reply.callNotFound();
      }

      req.flash("info", i18next.t("views.comment.delete.success"));
    } catch (e) {
      console.log(e);
      req.flash("error", i18next.t("views.comment.delete.error"));
    }

    reply.redirect(`${app.reverse("article", { id: article.id })}#comments`);
    return reply;
  };

  app
    .get("/articles", { name: "articles" }, async (req, reply) => {
      reply.render("articles/index", { articles: await app.db.select().from(articles) });
      return reply;
    })
    .get("/articles/new", { name: "newArticle" }, (req, reply) => {
      reply.render("articles/new", { article: { title: "", content: "" } });
    })
    .post("/articles", async (req, reply) => {
      const { data, errors } = validateArticle(req.body.data);

      if (errors) {
        req.flash("error", i18next.t("views.article.create.error"));
        reply.code(422);
        reply.render("articles/new", { article: req.body.data ?? {}, errors });
        return reply;
      }

      await app.db.insert(articles).values(data);
      req.flash("info", i18next.t("views.article.create.success"));
      reply.redirect(app.reverse("articles"));
      return reply;
    })
    .get("/articles/:id", { name: "article" }, async (req, reply) => {
      const article = await findArticle(req.params.id);
      return renderArticle(reply, article);
    })
    .get("/articles/:id/edit", { name: "editArticle" }, async (req, reply) => {
      reply.render("articles/edit", { article: await findArticle(req.params.id) });
      return reply;
    })
    // HTML-форма умеет только GET и POST, поэтому PATCH и DELETE приходят
    // POST-запросом со скрытым полем `_method`. Разбирает его плагин
    // @hexlet/fastify-method-override, подключённый в plugin.js.
    .patch("/articles/:id", updateArticle)
    .delete("/articles/:id", destroyArticle)
    .post("/articles/:articleId/comments", { name: "articleComments" }, createComment)
    .delete("/articles/:articleId/comments/:id", { name: "comment" }, destroyComment);
};
