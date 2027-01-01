// @ts-check

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import fastify from "fastify";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { articles, comments } from "../db/schema/index.js";
import init from "../server/plugin.js";

describe("comments", () => {
  let app;

  beforeAll(async () => {
    app = fastify({
      exposeHeadRoutes: false,
      logger: { target: "pino-pretty" },
    });
    await init(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const createArticle = async (title = "Article") => {
    const data = {
      title: `${title} ${randomUUID()}`,
      content: "Article content",
    };

    await app.inject({ method: "POST", url: "/articles", payload: { data } });

    const [article] = await app.db
      .select()
      .from(articles)
      .where(eq(articles.title, data.title))
      .limit(1);

    return article;
  };

  const sessionFrom = (response) => {
    const cookie = response.cookies.find(({ name }) => name === "session");

    return cookie ? { session: cookie.value } : {};
  };

  const postComment = async (articleId, data, cookies = {}) => {
    const response = await app.inject({
      method: "POST",
      url: `/articles/${articleId}/comments`,
      payload: { data },
      cookies,
    });

    return {
      response,
      cookies: sessionFrom(response),
    };
  };

  const getComment = async (articleId, commentId) => {
    const [comment] = await app.db
      .select()
      .from(comments)
      .where(and(eq(comments.id, commentId), eq(comments.articleId, articleId)))
      .limit(1);

    return comment ?? null;
  };

  const listComments = (articleId) =>
    app.db.select().from(comments).where(eq(comments.articleId, articleId));

  test("shows comment form and empty list on article page", async () => {
    const article = await createArticle("Show comments");
    const response = await app.inject({
      method: "GET",
      url: `/articles/${article.id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain(`/articles/${article.id}/comments`);
    expect(response.body).toContain('name="data[authorName]"');
    expect(response.body).toContain('name="data[content]"');
    expect(response.body).toContain("No comments yet");
  });

  test("creates a comment with author and shows comments newest first", async () => {
    const article = await createArticle("Comments sorting");

    const first = await postComment(article.id, {
      authorName: "Alice",
      content: "First comment",
    });
    expect(first.response.statusCode).toBe(302);

    const second = await postComment(
      article.id,
      { authorName: "Bob", content: "Second comment" },
      first.cookies,
    );
    expect(second.response.statusCode).toBe(302);

    const rows = await listComments(article.id);
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.authorToken.length > 0)).toBe(true);

    const page = await app.inject({
      method: "GET",
      url: `/articles/${article.id}`,
    });

    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("Alice");
    expect(page.body).toContain("Bob");
    expect(page.body.indexOf("Second comment")).toBeGreaterThan(-1);
    expect(page.body.indexOf("Second comment")).toBeLessThan(page.body.indexOf("First comment"));
    expect(page.body).not.toContain(rows[0].authorToken);
  });

  test("sorts comments oldest first with sort=oldest", async () => {
    const article = await createArticle("Comments oldest sorting");

    await postComment(article.id, { authorName: "Alice", content: "Older comment" });
    await postComment(article.id, { authorName: "Bob", content: "Newer comment" });

    const oldestPage = await app.inject({
      method: "GET",
      url: `/articles/${article.id}?sort=oldest`,
    });

    expect(oldestPage.statusCode).toBe(200);
    expect(oldestPage.body).toContain("Oldest first");
    expect(oldestPage.body).toContain(`/articles/${article.id}/comments?sort=oldest`);
    expect(oldestPage.body.indexOf("Older comment")).toBeGreaterThan(-1);
    expect(oldestPage.body.indexOf("Older comment")).toBeLessThan(
      oldestPage.body.indexOf("Newer comment"),
    );

    const fallbackPage = await app.inject({
      method: "GET",
      url: `/articles/${article.id}?sort=unknown`,
    });

    expect(fallbackPage.body).toContain("Newest first");
    expect(fallbackPage.body.indexOf("Newer comment")).toBeLessThan(
      fallbackPage.body.indexOf("Older comment"),
    );
  });

  test("rejects an empty comment and keeps the entered text", async () => {
    const article = await createArticle("Comment validation");

    const { response } = await postComment(article.id, {
      authorName: "   ",
      content: "Kept comment text",
    });

    expect(response.statusCode).toBe(422);
    expect(response.body).toContain("Kept comment text");
    expect(await listComments(article.id)).toHaveLength(0);
  });

  test("shows controls and allows edit only to the comment owner", async () => {
    const article = await createArticle("Comment ownership");
    const alice = await postComment(article.id, {
      authorName: "Alice",
      content: "Alice comment",
    });
    const bob = await postComment(article.id, {
      authorName: "Bob",
      content: "Bob comment",
    });
    const aliceComment = (await listComments(article.id)).find(
      ({ authorName }) => authorName === "Alice",
    );
    const bobComment = (await listComments(article.id)).find(
      ({ authorName }) => authorName === "Bob",
    );

    const alicePage = await app.inject({
      method: "GET",
      url: `/articles/${article.id}`,
      cookies: alice.cookies,
    });
    expect(alicePage.body).toContain(`/articles/${article.id}/comments/${aliceComment.id}/edit`);
    expect(alicePage.body).not.toContain(`/articles/${article.id}/comments/${bobComment.id}/edit`);

    const anonPage = await app.inject({
      method: "GET",
      url: `/articles/${article.id}`,
    });
    expect(anonPage.body).not.toContain(`/articles/${article.id}/comments/${aliceComment.id}/edit`);

    const ownEditPage = await app.inject({
      method: "GET",
      url: `/articles/${article.id}/comments/${aliceComment.id}/edit`,
      cookies: alice.cookies,
    });
    expect(ownEditPage.statusCode).toBe(200);
    expect(ownEditPage.body).toContain("Alice comment");

    const foreignEditPage = await app.inject({
      method: "GET",
      url: `/articles/${article.id}/comments/${aliceComment.id}/edit`,
      cookies: bob.cookies,
    });
    expect(foreignEditPage.statusCode).toBe(404);

    const foreignUpdate = await app.inject({
      method: "PATCH",
      url: `/articles/${article.id}/comments/${aliceComment.id}`,
      payload: { data: { content: "Hacked" } },
      cookies: bob.cookies,
    });
    expect(foreignUpdate.statusCode).toBe(404);

    const foreignDelete = await app.inject({
      method: "POST",
      url: `/articles/${article.id}/comments/${aliceComment.id}`,
      payload: { _method: "delete" },
      cookies: bob.cookies,
    });
    expect(foreignDelete.statusCode).toBe(404);
    expect((await getComment(article.id, aliceComment.id)).content).toBe("Alice comment");
  });

  test("owner edits a comment via _method=patch", async () => {
    const article = await createArticle("Comment edit");
    const { cookies } = await postComment(article.id, {
      authorName: "Alice",
      content: "Before edit",
    });
    const [comment] = await listComments(article.id);

    const validation = await app.inject({
      method: "POST",
      url: `/articles/${article.id}/comments/${comment.id}`,
      payload: { _method: "patch", data: { content: "   " } },
      cookies,
    });
    expect(validation.statusCode).toBe(422);
    expect((await getComment(article.id, comment.id)).content).toBe("Before edit");

    const response = await app.inject({
      method: "POST",
      url: `/articles/${article.id}/comments/${comment.id}`,
      payload: { _method: "patch", data: { content: "After edit" } },
      cookies,
    });
    expect(response.statusCode).toBe(302);

    const updated = await getComment(article.id, comment.id);
    expect(updated.content).toBe("After edit");
    expect(updated.authorName).toBe("Alice");
    expect(updated.authorToken).toBe(comment.authorToken);

    const page = await app.inject({
      method: "GET",
      url: `/articles/${article.id}`,
    });
    expect(page.body).toContain("After edit");
    expect(page.body).not.toContain("Before edit");
  });

  test("owner edits a comment via direct PATCH", async () => {
    const article = await createArticle("Comment direct patch");
    const { cookies } = await postComment(article.id, {
      authorName: "Alice",
      content: "Direct before",
    });
    const [comment] = await listComments(article.id);

    const response = await app.inject({
      method: "PATCH",
      url: `/articles/${article.id}/comments/${comment.id}`,
      payload: { data: { content: "Direct after" } },
      cookies,
    });

    expect(response.statusCode).toBe(302);
    expect((await getComment(article.id, comment.id)).content).toBe("Direct after");
  });

  test("owner deletes a comment via _method=delete", async () => {
    const article = await createArticle("Comment delete");
    const { cookies } = await postComment(article.id, {
      authorName: "Alice",
      content: "To delete",
    });
    const [comment] = await listComments(article.id);

    const response = await app.inject({
      method: "POST",
      url: `/articles/${article.id}/comments/${comment.id}`,
      payload: { _method: "delete" },
      cookies,
    });

    expect(response.statusCode).toBe(302);
    expect(await getComment(article.id, comment.id)).toBeNull();
    expect(await app.db.select().from(articles).where(eq(articles.id, article.id))).toHaveLength(1);
  });

  test("owner deletes a comment via direct DELETE", async () => {
    const article = await createArticle("Comment direct delete");
    const { cookies } = await postComment(article.id, {
      authorName: "Alice",
      content: "To delete directly",
    });
    const [comment] = await listComments(article.id);

    const response = await app.inject({
      method: "DELETE",
      url: `/articles/${article.id}/comments/${comment.id}`,
      cookies,
    });

    expect(response.statusCode).toBe(302);
    expect(await getComment(article.id, comment.id)).toBeNull();
  });

  test("returns 404 when commenting on a missing article", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/articles/999999/comments",
      payload: { data: { authorName: "Alice", content: "Comment" } },
    });

    expect(response.statusCode).toBe(404);
  });

  test("deleting an article deletes its comments", async () => {
    const article = await createArticle("Article cascade");
    await postComment(article.id, { authorName: "Alice", content: "Cascade comment" });
    expect(await listComments(article.id)).toHaveLength(1);

    const response = await app.inject({
      method: "DELETE",
      url: `/articles/${article.id}`,
    });

    expect(response.statusCode).toBe(302);
    expect(await listComments(article.id)).toHaveLength(0);
  });
});
