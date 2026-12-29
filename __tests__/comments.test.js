// @ts-check

import { eq } from "drizzle-orm";
import fastify from "fastify";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { articles, comments } from "../db/schema/index.js";
import init from "../server/plugin.js";

describe("comments", () => {
  let app;

  const createArticle = async (title) => {
    const response = await app.inject({
      method: "POST",
      url: "/articles",
      payload: { data: { title, content: `${title} content` } },
    });

    expect(response.statusCode).toBe(302);

    const [article] = await app.db
      .select()
      .from(articles)
      .where(eq(articles.title, title))
      .limit(1);

    return article;
  };

  const createComment = async (articleId, author, content) => {
    const [comment] = await app.db
      .insert(comments)
      .values({ articleId, author, content })
      .returning();

    return comment;
  };

  const findComments = (articleId) =>
    app.db.select().from(comments).where(eq(comments.articleId, articleId));

  const postComment = (articleId, data) =>
    app.inject({
      method: "POST",
      url: `/articles/${articleId}/comments`,
      payload: { data },
    });

  beforeAll(async () => {
    app = fastify({
      exposeHeadRoutes: false,
      logger: { target: "pino-pretty" },
    });
    await init(app);
  });

  test("create comment - POST /articles/:id/comments", async () => {
    const article = await createArticle("Article with comment");
    const response = await postComment(article.id, {
      author: "Alice",
      content: "First comment",
    });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toMatch(new RegExp(`^/articles/${article.id}#comment-\\d+$`));

    const rows = await findComments(article.id);
    expect(rows).toHaveLength(1);
    expect(rows[0].author).toBe("Alice");
    expect(rows[0].content).toBe("First comment");

    const page = await app.inject({ method: "GET", url: `/articles/${article.id}` });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("Alice");
    expect(page.body).toContain("First comment");
    expect(page.body).toContain(`id="comment-${rows[0].id}"`);
  });

  test("comment content is escaped", async () => {
    const article = await createArticle("Article with dangerous comment");
    await postComment(article.id, {
      author: "Mallory",
      content: "<script>alert(1)</script>",
    });

    const page = await app.inject({ method: "GET", url: `/articles/${article.id}` });
    expect(page.statusCode).toBe(200);
    expect(page.body).not.toContain("<script>alert(1)</script>");
    expect(page.body).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  test("invalid comment returns 422", async () => {
    const article = await createArticle("Article for comment validation");

    const response = await postComment(article.id, { author: "Alice", content: "" });

    expect(response.statusCode).toBe(422);
    expect(response.body).toContain('value="Alice"');
    expect(response.body).toContain("text-red-600");
    expect(await findComments(article.id)).toHaveLength(0);
  });

  test("comment to missing article returns 404", async () => {
    const response = await postComment(999999, { author: "Alice", content: "No article" });
    expect(response.statusCode).toBe(404);

    const nonNumeric = await app.inject({
      method: "POST",
      url: "/articles/not-a-number/comments",
      payload: { data: { author: "Alice", content: "No article" } },
    });
    expect(nonNumeric.statusCode).toBe(404);
  });

  test("delete comment - POST with _method=delete", async () => {
    const article = await createArticle("Article to delete comment from");
    const comment = await createComment(article.id, "Bob", "Delete me");

    const response = await app.inject({
      method: "POST",
      url: `/articles/${article.id}/comments/${comment.id}`,
      payload: { _method: "delete" },
    });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe(`/articles/${article.id}#comments`);
    expect(await findComments(article.id)).toHaveLength(0);

    const page = await app.inject({ method: "GET", url: `/articles/${article.id}` });
    expect(page.body).not.toContain("Delete me");
  });

  test("delete comment with wrong article id returns 404", async () => {
    const article = await createArticle("Comment owner article");
    const otherArticle = await createArticle("Other article");
    const comment = await createComment(article.id, "Bob", "Stay here");

    const response = await app.inject({
      method: "POST",
      url: `/articles/${otherArticle.id}/comments/${comment.id}`,
      payload: { _method: "delete" },
    });

    expect(response.statusCode).toBe(404);
    expect(await findComments(article.id)).toHaveLength(1);
  });

  test("deleting article removes its comments", async () => {
    const article = await createArticle("Article to cascade");
    await createComment(article.id, "Carol", "Cascade comment");

    const response = await app.inject({
      method: "DELETE",
      url: `/articles/${article.id}`,
    });

    expect(response.statusCode).toBe(302);
    expect(await findComments(article.id)).toHaveLength(0);
  });

  test("comments of another article are not shown", async () => {
    const firstArticle = await createArticle("First isolation article");
    const secondArticle = await createArticle("Second isolation article");
    await postComment(firstArticle.id, { author: "Alice", content: "Only on first" });

    const page = await app.inject({ method: "GET", url: `/articles/${secondArticle.id}` });
    expect(page.statusCode).toBe(200);
    expect(page.body).not.toContain("Only on first");
  });

  afterAll(async () => {
    await app.close();
  });
});
