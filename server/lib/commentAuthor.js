// @ts-check

import { randomUUID } from "node:crypto";

const TOKEN_KEY = "commentAuthorToken";
const NAME_KEY = "commentAuthorName";

export const getCommentAuthor = (req) => ({
  token: req.session.get(TOKEN_KEY) ?? null,
  name: req.session.get(NAME_KEY) ?? null,
});

// Токен создаётся при первом комментарии и дальше переиспользуется: он
// отличает читателя от других читателей без регистрации и входа.
export const ensureCommentAuthor = (req, name) => {
  let token = req.session.get(TOKEN_KEY);

  if (!token) {
    token = randomUUID();
    req.session.set(TOKEN_KEY, token);
  }

  req.session.set(NAME_KEY, name);

  return { token, name };
};

export const canManageComment = (req, comment) => {
  const token = req.session.get(TOKEN_KEY);

  return Boolean(token && comment?.authorToken === token);
};
