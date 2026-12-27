create table librerias (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid(),
  clave text not null,
  t bigint not null,
  unique (owner, clave)
);
create table items (
  libreria_id bigint not null references librerias on delete cascade,
  id bigint not null,
  pos int not null,
  titulo text, poster text, notas text, estreno text, anio int, mod bigint,
  primary key (libreria_id, id)
);
create table campos (id int generated always as identity primary key, nombre text not null unique);
create table terminos (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid(),
  campo_id int not null references campos,
  nombre text not null,
  unique (owner, campo_id, nombre)
);
create table det_anime (
  libreria_id bigint not null,
  item_id bigint not null,
  "ingles" text,
  "nativo" text,
  "serie" text,
  "formato" text,
  "estado" text,
  "inicio" text,
  "fin" text,
  "temporada" text,
  "fuente" text,
  "episodios" numeric,
  "duracion" numeric,
  "lista" text,
  "capitulos" numeric,
  "volumenes" numeric,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table det_artistas (
  libreria_id bigint not null,
  item_id bigint not null,
  "inicio" text,
  "fin" text,
  "lugar" text,
  "seguidores" numeric,
  "url" text,
  "solista" boolean,
  "actual" text,
  "trabajo" text,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table det_cine (
  libreria_id bigint not null,
  item_id bigint not null,
  "alterno" text,
  "duracion" numeric,
  "visto" text,
  "rymVotos" numeric,
  "ranking" numeric,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table det_juegos (
  libreria_id bigint not null,
  item_id bigint not null,
  "alterno" text,
  "estado" text,
  "expansionde" text,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table det_libros (
  libreria_id bigint not null,
  item_id bigint not null,
  "paginas" numeric,
  "formato" text,
  "publicado" numeric,
  "estado" text,
  "ritmo" text,
  "enfoque" text,
  "desarrollo" text,
  "queribles" text,
  "diversidad" text,
  "defectos" text,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table det_musica (
  libreria_id bigint not null,
  item_id bigint not null,
  "escuchado" text,
  "vivo" boolean,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table det_sakuga (
  libreria_id bigint not null,
  item_id bigint not null,
  "serie" text,
  "fuente" text,
  "fecha" text,
  "posteado" text,
  "score" numeric,
  "favs" numeric,
  "tam" text,
  "fps" numeric,
  "url" text,
  "video" text,
  "gif" text,
  "temporada" text,
  "detalle" text,
  primary key (libreria_id, item_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table item_terminos (
  libreria_id bigint not null,
  item_id bigint not null,
  termino_id bigint not null references terminos,
  campo_id int not null references campos,
  pos int not null,
  primary key (libreria_id, item_id, campo_id, pos),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table item_staff (
  libreria_id bigint not null,
  item_id bigint not null,
  pos int not null,
  persona_id bigint not null references terminos,
  rol text,
  primary key (libreria_id, item_id, pos),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table item_relaciones (
  libreria_id bigint not null,
  item_id bigint not null,
  pos int not null,
  tipo text,
  titulo text,
  formato text,
  primary key (libreria_id, item_id, pos),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table item_notas (
  libreria_id bigint not null,
  item_id bigint not null,
  campo_id int not null references campos,
  valor numeric not null,
  primary key (libreria_id, item_id, campo_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table item_vacios (
  libreria_id bigint not null,
  item_id bigint not null,
  campo_id int not null references campos,
  lista boolean not null,
  primary key (libreria_id, item_id, campo_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);
create table item_extra (
  libreria_id bigint not null,
  item_id bigint not null,
  campo_id int not null references campos,
  valor jsonb not null,
  primary key (libreria_id, item_id, campo_id),
  foreign key (libreria_id, item_id) references items on delete cascade
);

create index on item_terminos (termino_id);
create index on item_staff (persona_id);

do $$ declare r text; begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table %I enable row level security', r);
    execute format('grant select, insert, update, delete on %I to authenticated', r);
    execute format('create policy mio on %I to authenticated using (%s)', r, case
      when r in ('librerias', 'terminos') then 'owner = auth.uid()'
      when r = 'campos' then 'true'
      else 'exists (select 1 from librerias l where l.id = libreria_id and l.owner = auth.uid())' end);
  end loop;
end $$;

-- Devuelve el id de un campo
create function campo(p text) returns int language sql as $$
  insert into campos (nombre) values (p) on conflict do nothing;
  select id from campos where nombre = p;
$$;
-- Devuelve el id de un término
create function termino(p_campo int, p text) returns bigint language sql as $$
  insert into terminos (campo_id, nombre) values (p_campo, p) on conflict do nothing;
  select id from terminos where owner = auth.uid() and campo_id = p_campo and nombre = p;
$$;

-- Guarda una librería; rechaza versiones viejas
create function guardar_libreria(p_clave text, p_t bigint, p_items jsonb) returns boolean language plpgsql as $$
declare
  lid bigint; m jsonb; n int; iid bigint; k text; v jsonb; c int; det regclass := to_regclass('det_' || p_clave); cols text[];
begin
  insert into librerias (clave, t) values (p_clave, p_t)
  on conflict (owner, clave) do update set t = excluded.t where librerias.t < excluded.t
  returning id into lid;
  if lid is null then return false; end if;
  delete from items where libreria_id = lid;
  select coalesce(array_agg(attname::text), '{}') into cols from pg_attribute where attrelid = det and attnum > 0 and not attisdropped;

  for m, n in select * from jsonb_array_elements(p_items) with ordinality loop
    iid := (m->>'id')::bigint;
    insert into items select (jsonb_populate_record(null::items, m || jsonb_build_object('libreria_id', lid, 'pos', n))).*;
    if det is not null then
      execute format('insert into %s select (jsonb_populate_record(null::%s, $1)).*', det, det)
      using m || jsonb_build_object('libreria_id', lid, 'item_id', iid);
    end if;
    for k, v in select * from jsonb_each(m) loop
      if jsonb_typeof(v) = 'null' or v = '[]' then
        insert into item_vacios values (lid, iid, campo(k), v = '[]');
      elsif k = any ('{rym,aoty,lb,al,mal,gw,bl,sg,gr,mia}'::text[]) then
        insert into item_notas values (lid, iid, campo(k), (v #>> '{}')::numeric);
      elsif k in ('staff', 'relaciones') and jsonb_typeof(v->0) = 'object' then
        if k = 'staff' then
          insert into item_staff select lid, iid, o, termino(campo(k), e->>'nombre'), e->>'rol' from jsonb_array_elements(v) with ordinality x(e, o);
        else
          insert into item_relaciones select lid, iid, o, e->>'tipo', e->>'titulo', e->>'formato' from jsonb_array_elements(v) with ordinality x(e, o);
        end if;
      elsif jsonb_typeof(v) = 'array' and not jsonb_path_exists(v, '$[*] ? (@.type() != "string")') then
        c := campo(k);
        insert into item_terminos select lid, iid, termino(c, e), c, o from jsonb_array_elements_text(v) with ordinality x(e, o);
      elsif k <> all (cols || array['id','titulo','poster','notas','estreno','anio','mod']) then
        insert into item_extra values (lid, iid, campo(k), v);
      end if;
    end loop;
  end loop;

  delete from terminos t where t.owner = auth.uid()
    and not exists (select 1 from item_terminos i where i.termino_id = t.id)
    and not exists (select 1 from item_staff s where s.persona_id = t.id);
  return true;
end $$;

-- Reconstruye el JSON de una librería
create function leer_libreria(p_clave text) returns jsonb language plpgsql stable as $$
declare lid bigint; det regclass := to_regclass('det_' || p_clave); i items; d jsonb; o jsonb; res jsonb := '[]';
begin
  select id into lid from librerias where owner = auth.uid() and clave = p_clave;
  for i in select * from items where libreria_id = lid order by pos loop
    d := '{}';
    if det is not null then
      execute format('select to_jsonb(x) from %s x where libreria_id = $1 and item_id = $2', det) into d using lid, i.id;
    end if;
    o := jsonb_strip_nulls((to_jsonb(i) - 'libreria_id' - 'pos') || (coalesce(d, '{}') - 'libreria_id' - 'item_id'));
    o := o
      || coalesce((select jsonb_object_agg(nombre, a) from (select c.nombre, jsonb_agg(t.nombre order by x.pos) a from item_terminos x join terminos t on t.id = x.termino_id join campos c on c.id = x.campo_id where x.libreria_id = lid and x.item_id = i.id group by c.nombre) g), '{}')
      || coalesce((select jsonb_build_object('staff', jsonb_agg(jsonb_build_object('nombre', t.nombre, 'rol', s.rol) order by s.pos)) from item_staff s join terminos t on t.id = s.persona_id where s.libreria_id = lid and s.item_id = i.id having count(*) > 0), '{}')
      || coalesce((select jsonb_build_object('relaciones', jsonb_agg(jsonb_build_object('tipo', tipo, 'titulo', titulo, 'formato', formato) order by pos)) from item_relaciones where libreria_id = lid and item_id = i.id having count(*) > 0), '{}')
      || coalesce((select jsonb_object_agg(c.nombre, x.valor) from item_notas x join campos c on c.id = x.campo_id where libreria_id = lid and item_id = i.id), '{}')
      || coalesce((select jsonb_object_agg(c.nombre, case when x.lista then '[]'::jsonb else 'null'::jsonb end) from item_vacios x join campos c on c.id = x.campo_id where libreria_id = lid and item_id = i.id), '{}')
      || coalesce((select jsonb_object_agg(c.nombre, x.valor) from item_extra x join campos c on c.id = x.campo_id where libreria_id = lid and item_id = i.id), '{}');
    res := res || jsonb_build_array(o);
  end loop;
  return res;
end $$;
revoke execute on function guardar_libreria, leer_libreria, campo, termino from public, anon;
grant execute on function guardar_libreria, leer_libreria, campo, termino to authenticated;
