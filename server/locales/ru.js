// @ts-check

export default {
  translation: {
    appName: "Простой блог",
    flash: {
      session: {
        create: {
          success: "Вы вошли в систему",
          error: "Неправильный email или пароль",
        },
        delete: {
          success: "Вы вышли из системы",
        },
      },
    },
    layouts: {
      application: {
        articles: "Статьи",
      },
      actions: {
        view: "Просмотр",
        edit: "Редактировать",
        delete: "Удалить",
      },
    },
    views: {
      article: {
        create: {
          success: "Статья создана",
          error: "Не удалось создать статью",
        },
        edit: {
          success: "Статья обновлена",
          error: "Не удалось обновить статью",
        },
        delete: {
          success: "Статья удалена",
          error: "Не удалось удалить статью",
        },
        title: {
          label: "Заголовок",
        },
        content: {
          label: "Содержимое",
          placeholder: "Введите содержимое статьи",
        },
      },
      comment: {
        create: {
          success: "Комментарий добавлен",
          error: "Не удалось добавить комментарий",
        },
        edit: {
          success: "Комментарий обновлён",
          error: "Не удалось обновить комментарий",
        },
        delete: {
          success: "Комментарий удалён",
          error: "Не удалось удалить комментарий",
        },
        authorName: {
          label: "Имя",
        },
        content: {
          label: "Комментарий",
          placeholder: "Напишите комментарий",
        },
      },
      comments: {
        header: "Комментарии",
        empty: "Комментариев пока нет",
        sort: {
          label: "Сортировка",
          newest: "Новые сверху",
          oldest: "Старые сверху",
        },
        form: {
          submit: "Отправить",
        },
        edit: {
          header: "Редактировать комментарий",
          submit: "Обновить",
        },
        delete_confirmation: "Удалить комментарий?",
      },
      articles: {
        index: {
          header: "Статьи",
          id: "ID",
          title: "Заголовок",
          createdAt: "Создано",
          actions: "Действия",
          new: "Новая статья",
          delete_confirmation: "Подтверждение удаления",
        },
        edit: {
          header: "Редактировать статью",
          submit: "Обновить",
        },
        new: {
          header: "Новая статья",
          submit: "Создать",
        },
      },
      welcome: {
        index: {
          hello: "Привет от Хекслета!",
          description: "Школа онлайн программирования",
          more: "Узнать больше",
        },
      },
    },
  },
};
