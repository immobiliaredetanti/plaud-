-- Dati di esempio (fittizi) per popolare Supabase con le stesse registrazioni
-- della modalità DEMO. Utile per provare la vista "supabase" end-to-end.
-- Esegui DOPO schema.sql. I testi sono inventati, nessun dato reale.

insert into public.recordings (id, data, titolo, agente, cliente, speakers, summary, transcript) values
('plaud_001','2026-07-28','Sopralluogo Via Garibaldi 12','Edoardo',null, array['Edoardo','Sig. Rossi'],
 'Sopralluogo per valutazione di un trilocale che il proprietario vuole vendere.',
 'Buongiorno Sig. Rossi, piacere di conoscerla. Mi racconti, da quanto tempo vive qui? Complimenti, si vede che ha tenuto benissimo la casa. Prima di parlare di numeri: come mai ha deciso di vendere? Capisco come si sente, immagino non sia una scelta facile, però le dico che il mercato in questa zona è vivo. Chi decide insieme a lei? Perfetto che ci sia anche sua moglie. Il vero motivo per cui vuole vendere è avvicinarsi ai figli, giusto? Guardi, la valutazione è corretta: il valore è questo e non scendo, la casa vale questa cifra. Le porto un esempio: ho altri clienti che in tre mesi hanno chiuso. Firmiamo il mandato e partiamo, preparo i documenti.')
on conflict (id) do nothing;

-- Le restanti registrazioni demo sono in src/lib/demoData.js.
-- Per un seed completo, replicare qui gli stessi record oppure importare via script.
-- L'app funziona già solo con schema.sql applicato: la classificazione avviene lato client.
