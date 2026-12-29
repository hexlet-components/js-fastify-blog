<div align="center">

<a href="https://hexlet.io/?utm_source=github&utm_medium=link&utm_campaign=js-fastify-blog">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Hexlet/brand-assets/master/images/svg/hexlet_wordmark_white_rus.svg">
        <img src="https://raw.githubusercontent.com/Hexlet/brand-assets/master/images/svg/hexlet_wordmark_primary_rus.svg" alt="Хекслет" height="64">
    </picture>
</a>

# JS Fastify Blog

[![CI](https://github.com/hexlet-components/js-fastify-blog/actions/workflows/nodeci.yml/badge.svg)](https://github.com/hexlet-components/js-fastify-blog/actions/workflows/nodeci.yml)

</div>

Проект создаёт и поддерживает команда [Хекслета](https://hexlet.io/?utm_source=github&utm_medium=link&utm_campaign=js-fastify-blog), образовательного проекта.

## Зачем это нужно

Блог на [Fastify](https://fastify.dev/): статьи, формы, серверный рендеринг шаблонов, база через ORM, локализация.

Служит примером приложения, которое больше одного файла с маршрутами, и используется курсами про докер, Vagrant и деплой как то, что нужно упаковать и развернуть. База одна, PostgreSQL: локально её роль играет PGlite, тот же postgres, собранный в WebAssembly и живущий внутри процесса, а на деплое указывается настоящий сервер.

## Запуск в браузере

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/hexlet-components/js-fastify-blog?quickstart=1)

Кнопка открывает проект в редакторе GitHub Codespaces. Node.js, pnpm и зависимости ставятся сами при создании, это занимает несколько минут. Когда установка закончится, выполните в терминале `make test` или `make dev`.

## Requirement

- NodeJS v26
- PostgreSQL — только для деплоя, локально не нужен

## Commands

```bash
make install
make dev
```

## Database

The application runs on PGlite by default, so `make install && make dev` needs nothing else installed. The database lives in the `database/` directory, migrations are applied at startup.

To use a PostgreSQL server, point the app at it, either with `DATABASE_URL` or with the separate variables below.

```bash
make prepare-env    # creates .env from .env.example
```

```dotenv
DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres

# instead of DATABASE_URL the parts can be given separately
DATABASE_NAME=postgres
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DATABASE_PORT=5432
DATABASE_HOST=localhost
```

The dialect is the same either way, so schema (`db/schema/index.js`) and migrations (`db/migrations`) are single.

```bash
make test               # PGlite, in memory
pnpm run db:generate    # generate a migration from the schema
```

## Running an application with Postgres (production)

Set the connection variables, then run

```bash
make build # build assets
make start # Open in browser: http://localhost:8080
```
