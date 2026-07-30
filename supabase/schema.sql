-- Schema Supabase per l'organizzazione delle registrazioni Plaud.
-- Esegui in Supabase → SQL Editor. Coerente con lo stack di dashboard-compravendite.
--
-- Modello: `recordings` conserva la registrazione grezza (trascrizione + summary
-- Plaud + speaker). L'app classifica e analizza lato client (src/logic/*).
-- Le tabelle `analisi_*` sono opzionali: servono a persistere l'output se in
-- futuro l'elaborazione viene spostata su un job server-side / edge function.

-- =====================================================================
-- Registrazioni grezze (fonte)
-- =====================================================================
create table if not exists public.recordings (
  id            text primary key,                 -- es. "plaud_001"
  data          date not null,
  titolo        text,
  agente        text,                             -- agente noto a priori (es. da calendario)
  cliente       text,
  speakers      text[] default '{}',              -- speaker ID / nomi dal diarization Plaud
  summary       text,                             -- eventuale summary generato da Plaud
  transcript    text,                             -- trascrizione completa
  audio_url     text,                             -- link all'audio su storage (opzionale)
  created_at    timestamptz not null default now()
);

create index if not exists recordings_data_idx on public.recordings (data desc);

-- =====================================================================
-- Classificazione (una riga per registrazione)
-- =====================================================================
create table if not exists public.classificazioni (
  recording_id  text primary key references public.recordings(id) on delete cascade,
  categoria     text not null check (categoria in ('acquisizione','vendita','profilazione','riunione_team','nota')),
  confidenza    text not null check (confidenza in ('alta','media','bassa')),
  partecipanti  text[] default '{}',
  da_rivedere   boolean not null default false,
  updated_at    timestamptz not null default now()
);

-- =====================================================================
-- Analisi semaforo 12 passaggi (acquisizione/vendita)
-- =====================================================================
create table if not exists public.analisi_semaforo (
  recording_id          text primary key references public.recordings(id) on delete cascade,
  agente                text,
  agente_confidenza     text check (agente_confidenza in ('alta','media','bassa')),
  passaggi              jsonb not null,           -- [{n,nome,stato,nota}, ...]
  verdi                 int not null default 0,
  gialli                int not null default 0,
  rossi                 int not null default 0,
  sintesi               text,
  esito                 text check (esito in ('incarico_preso','proposta_accettata','rimando','nessun_esito')),
  esito_dettaglio       text,
  follow_up_consigliato text,
  rimando_richiamato    boolean not null default false,
  updated_at            timestamptz not null default now()
);

create index if not exists analisi_semaforo_agente_idx on public.analisi_semaforo (agente);

-- =====================================================================
-- Analisi riunioni (to-do + mail di riepilogo)
-- =====================================================================
create table if not exists public.analisi_riunioni (
  recording_id  text primary key references public.recordings(id) on delete cascade,
  argomenti     text[] default '{}',
  decisioni     text[] default '{}',
  to_do         jsonb not null default '[]',      -- [{cosa,responsabile,scadenza,fatto}]
  mail_inviata  boolean not null default false,
  updated_at    timestamptz not null default now()
);

-- =====================================================================
-- Profilazioni acquirenti (scheda + lead)
-- =====================================================================
create table if not exists public.profilazioni (
  recording_id        text primary key references public.recordings(id) on delete cascade,
  cliente             text,
  potere_economico    text,
  potere_decisionale  text,
  situazione_problema text,
  finanziabilita      text,
  altri_segnali_utili text,
  punteggio_lead      int check (punteggio_lead between 1 and 10),
  messaggio_post_call text,
  updated_at          timestamptz not null default now()
);

create index if not exists profilazioni_lead_idx on public.profilazioni (punteggio_lead desc);

-- =====================================================================
-- Row Level Security (attiva e adatta alle tue policy di team)
-- =====================================================================
-- alter table public.recordings enable row level security;
-- create policy "team legge tutto" on public.recordings for select using (auth.role() = 'authenticated');
-- (ripetere per le altre tabelle secondo necessità)
