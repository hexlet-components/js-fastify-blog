// @ts-check

export default {
  translation: {
    appName: "Simple blog",
    flash: {
      articles: {
        create: {
          error: "Failed to create article",
          success: "Article was created",
        },
      },
    },
    layouts: {
      application: {
        articles: "Articles",
      },
      actions: {
        view: "View",
        edit: "Edit",
        delete: "Delete",
      },
    },
    views: {
      article: {
        create: {
          success: "Success",
          error: "Error",
        },
        edit: {
          success: "Success",
          error: "Error",
        },
        delete: {
          success: "Success",
          error: "Error",
        },
        title: {
          label: "Title",
        },
        content: {
          label: "Content",
          placeholder: "Enter article content",
        },
      },
      comment: {
        create: {
          success: "Comment added",
          error: "Failed to add comment",
        },
        edit: {
          success: "Comment updated",
          error: "Failed to update comment",
        },
        delete: {
          success: "Comment deleted",
          error: "Failed to delete comment",
        },
        authorName: {
          label: "Name",
        },
        content: {
          label: "Comment",
          placeholder: "Write a comment",
        },
      },
      comments: {
        header: "Comments",
        empty: "No comments yet",
        sort: {
          label: "Sort",
          newest: "Newest first",
          oldest: "Oldest first",
        },
        form: {
          submit: "Post comment",
        },
        edit: {
          header: "Edit comment",
          submit: "Update",
        },
        delete_confirmation: "Delete this comment?",
      },
      articles: {
        index: {
          header: "Articles",
          id: "ID",
          title: "Title",
          createdAt: "Created at",
          actions: "Actions",
          new: "New article",
          delete_confirmation: "Delete confirmation",
        },
        edit: {
          header: "Edit article",
          submit: "Update",
        },
        new: {
          header: "New article",
          submit: "Create",
        },
      },

      welcome: {
        index: {
          hello: "Hello from Hexlet!",
          description: "Online programming school",
          more: "Learn more",
        },
      },
    },
  },
};
