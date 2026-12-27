-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Ranking: suma el juego «Trivia de menos a más»
-- Requiere 20261215000000_juegos_ranking. Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════
alter table public.sno_partidas drop constraint if exists sno_partidas_juego_check;
alter table public.sno_partidas add constraint sno_partidas_juego_check
  check (juego in ('bingo', 'marca', 'impostor', 'rapido', 'stop', 'papa', 'mimica', 'trivia'));
