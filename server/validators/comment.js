// @ts-check

import { createInsertSchema } from "drizzle-zod";
import { comments } from "../../db/schema/index.js";

const commentSchema = createInsertSchema(comments, {
  author: (schema) => schema.min(1),
  content: (schema) => schema.min(1),
}).pick({ author: true, content: true });

/**
 * Тот же формат ошибок, что и у статей: массив `{ path, message }`, по `path`
 * миксины форм находят поле.
 */
const formatErrors = (error) =>
  error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));

export const validateComment = (data) => {
  const result = commentSchema.safeParse(data ?? {});

  return result.success
    ? { data: result.data, errors: null }
    : { data: null, errors: formatErrors(result.error) };
};
