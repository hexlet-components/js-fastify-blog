// @ts-check

import { createInsertSchema } from "drizzle-zod";
import { comments } from "../../db/schema/index.js";
import { formatErrors } from "./errors.js";

// Из формы принимаются только имя автора и текст. articleId и authorToken
// сервер выставляет сам: иначе читатель мог бы приписать комментарий чужой
// статье или чужой сессии.
const commentSchema = createInsertSchema(comments, {
  authorName: (schema) => schema.trim().min(1),
  content: (schema) => schema.trim().min(1),
}).pick({ authorName: true, content: true });

const commentEditSchema = commentSchema.pick({ content: true });

const validate = (schema, data) => {
  const result = schema.safeParse(data ?? {});

  return result.success
    ? { data: result.data, errors: null }
    : { data: null, errors: formatErrors(result.error) };
};

export const validateComment = (data) => validate(commentSchema, data);
export const validateCommentEdit = (data) => validate(commentEditSchema, data);
