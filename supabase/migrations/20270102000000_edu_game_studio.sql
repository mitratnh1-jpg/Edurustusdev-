insert into edu.plans (code, name, kind, seats, monthly_price, features, docs_limit, storage_mb, submissions_month, sort, active) values
  ('gamesolo', 'Game Studio Solo', 'app', 1, 10000, array['game_studio_solo'], 5, 100, 300, 20, false),
  ('gameclass', 'Game Studio Class', 'app', 1, 25000, array['game_studio_solo', 'game_studio_class'], 5, 200, 600, 21, false)
on conflict (code) do nothing;

delete from edu.meta where k like 'game_capacity_price_%';
