# DNK — стратбук CS2

Командный стратбук: раскидки гранат (3 скрина + видео) и стратки по картам актив-пула.
Next.js 15 + Supabase (база и хранилище файлов), деплой на Vercel.

## Как пользоваться
- Вход по коду команды + ник (ник подписывается под раскидками).
- Карта → «+ Раскидка»: название, граната, сторона, тип броска, откуда/куда.
  Скрины вставляются **Ctrl+V** прямо в форму (встают в первый пустой слот), можно перетаскивать файлы.
- Видео: MP4/WEBM до 50 МБ или ссылка на YouTube/Medal/Allstar.
- «Стратки»: план раунда, роли, привязка нужных гранат.

## Переменные окружения (Vercel)
| Имя | Что это |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key |
| `TEAM_PASSWORD` | код команды для входа |

## Сменить код команды
1. В Vercel поменяй `TEAM_PASSWORD` и сделай Redeploy.
2. В Supabase → SQL Editor:
```sql
update public.app_settings
set value = encode(extensions.digest('НОВЫЙ_КОД', 'sha256'), 'hex')
where key = 'team_key_sha256';
```
Схема базы — `supabase/schema.sql`.
