// Dati di esempio (fittizi) per far girare l'app in modalità DEMO, senza Supabase.
// I testi sono costruiti per attivare le euristiche di classificazione e semaforo.
// Nessun dato reale: nomi, indirizzi e cifre sono inventati.

export const demoRecordings = [
  {
    id: 'plaud_001',
    data: '2026-07-28',
    titolo: 'Sopralluogo Via Garibaldi 12',
    agente: 'Edoardo',
    speakers: ['Edoardo', 'Sig. Rossi'],
    summary: 'Sopralluogo per valutazione di un trilocale che il proprietario vuole vendere.',
    transcript:
      'Buongiorno Sig. Rossi, piacere di conoscerla. Mi racconti, da quanto tempo vive qui? ' +
      'Complimenti, si vede che ha tenuto benissimo la casa. Prima di parlare di numeri: come mai ha deciso di vendere? ' +
      'Capisco come si sente, immagino non sia una scelta facile, però le dico che il mercato in questa zona è vivo. ' +
      'Chi decide insieme a lei? Perfetto che ci sia anche sua moglie. ' +
      'Il vero motivo per cui vuole vendere è avvicinarsi ai figli, giusto? ' +
      'Guardi, la valutazione è corretta: il valore è questo e non scendo, la casa vale questa cifra. ' +
      'Le porto un esempio: ho altri clienti che in tre mesi hanno chiuso. Firmiamo il mandato e partiamo, preparo i documenti.',
  },
  {
    id: 'plaud_002',
    data: '2026-07-27',
    titolo: 'Visita acquirente Corso Italia',
    agente: 'Andrea',
    speakers: ['Andrea', 'Sig.ra Bianchi'],
    summary: 'Visita di una potenziale acquirente, trattativa su una proposta.',
    transcript:
      'Andiamo al sodo, ho poco tempo oggi. Questo appartamento ha 90 metri quadri, classe energetica B, anno di costruzione 2010. ' +
      'Il prezzo richiesto è 240.000 euro. La signora fa una controproposta. ' +
      'Capisco la sua perplessità sul prezzo, mi lasci spiegare. ' +
      'Allora, ci pensiamo su e le faccio sapere la prossima settimana.',
  },
  {
    id: 'plaud_003',
    data: '2026-07-29',
    titolo: 'Riunione settimanale team',
    speakers: ['Andrea', 'Samuele', 'Edoardo', 'Stefania'],
    summary: 'Riunione organizzativa settimanale del team.',
    transcript:
      'Parliamo di come organizziamo la settimana prossima. ' +
      'Abbiamo deciso di puntare sulle acquisizioni in centro. ' +
      'Samuele dobbiamo preparare i nuovi cartelli vendita, entro venerdì. ' +
      'Stefania contatta i proprietari della lista di giugno entro martedì. ' +
      'Edoardo si occupa del portale annunci, deve aggiornare le foto questa settimana. ' +
      'Facciamo così per il fatturato: obiettivo tre incarichi questo mese.',
  },
  {
    id: 'plaud_004',
    data: '2026-07-26',
    titolo: 'Primo contatto acquirente Verdi',
    agente: 'Maria',
    speakers: ['Maria', 'Sig. Verdi'],
    summary: 'Primo contatto e qualifica di un acquirente.',
    transcript:
      'Mi presento, sono Maria. Mi dica, che tipo di casa sta cercando? ' +
      'Cerco un trilocale in zona stazione, con un budget intorno a 200.000 euro. ' +
      'Il mutuo è già pre-approvato dalla banca. Decido con mia moglie. ' +
      'Ho fretta, devo trasferirmi entro pochi mesi per lavoro. Preferirei in zona centro.',
  },
  {
    id: 'plaud_005',
    data: '2026-07-25',
    titolo: 'Nota promemoria',
    speakers: ['Andrea'],
    summary: '',
    transcript: 'Nota per me: ricordarmi di richiamare il geometra per la planimetria di Via Dante.',
  },
  {
    id: 'plaud_006',
    data: '2026-07-24',
    titolo: 'Valutazione villa periferia',
    agente: 'Edoardo',
    speakers: ['Edoardo', 'Sig. Neri'],
    summary: 'Valutazione di una villa che il proprietario vuole mettere in vendita.',
    transcript:
      'Buongiorno, veniamo subito al punto, facciamo in fretta. Questa villa ha 220 metri quadri. ' +
      'Il proprietario vuole vendere per motivi economici. ' +
      'Sul prezzo, se vuole possiamo scendere, facciamo come vuole lei. ' +
      'Non ho chiesto chi decide. Guardi, ci pensi su e ci risentiamo.',
  },
  {
    id: 'plaud_007',
    data: '2026-07-23',
    titolo: 'Profilazione Sig.ra Gialli',
    agente: 'Andrea',
    speakers: ['Andrea', 'Sig.ra Gialli'],
    summary: 'Qualifica acquirente con liquidità.',
    transcript:
      'Mi dica cosa cerca. Sto cercando un bilocale da mettere a reddito. ' +
      'Pago in contanti, ho la liquidità, senza mutuo. Decido io, da sola. ' +
      'Non ho particolare fretta, ma se trovo l\'affare giusto chiudo subito. Zona universitaria.',
  },
  {
    id: 'plaud_008',
    data: '2026-07-22',
    titolo: 'Acquisizione appartamento centro',
    agente: 'Maria',
    speakers: ['Maria', 'Sig. Blu'],
    summary: 'Sopralluogo e discussione mandato.',
    transcript:
      'Piacere, mi parli di lei. Complimenti per la casa, che bel terrazzo. ' +
      'Come mai ha deciso di vendere? Capisco, la capisco, però proprio per questo le conviene affidarsi a noi. ' +
      'Chi si occupa della parte economica in famiglia? Bene che firmate entrambi. ' +
      'So che per lei conta la sicurezza: questo è un investimento intelligente. ' +
      'Si immagini quando avrà venduto e potrà finalmente trasferirsi al mare: questo significa per lei serenità. ' +
      'Copriamo tutto: budget, chi decide, tempistiche, ha già venduto in passato? ' +
      'Ci ha dato l\'incarico, firmiamo l\'incarico oggi stesso.',
  },
  {
    id: 'plaud_009',
    data: '2026-07-21',
    titolo: 'Visita Corso Umberto',
    agente: 'Edoardo',
    speakers: ['Edoardo', 'Sig. Marroni'],
    summary: 'Visita con acquirente, tentativo di chiusura.',
    transcript:
      'Le va di partire con una proposta? Questo appartamento le permette di avere lo studio in casa. ' +
      'Il vantaggio per lei è che è già ristrutturato. ' +
      'Facciamo così allora, procediamo: accetto la proposta a 185.000 euro, affare fatto.',
  },
  {
    id: 'plaud_010',
    data: '2026-07-20',
    titolo: 'Profilazione famiglia Rosa',
    agente: 'Maria',
    speakers: ['Maria', 'Sig. Rosa'],
    summary: 'Contatto acquirente con mutuo da verificare.',
    transcript:
      'Mi dica le sue esigenze. Cerco una casa con quattro camere per la famiglia. ' +
      'Dipende dal mutuo, mi serve il mutuo per comprare. Ne parlo con la famiglia. ' +
      'Non abbiamo fretta particolare. Vorrei in zona collinare.',
  },
  {
    id: 'plaud_011',
    data: '2026-07-19',
    titolo: 'Riunione strategia acquisizioni',
    speakers: ['Andrea', 'Edoardo', 'Michela'],
    summary: 'Punto della situazione sulle acquisizioni.',
    transcript:
      'Punto della situazione sulle acquisizioni del mese. ' +
      'Abbiamo concordato di aumentare le valutazioni gratuite. ' +
      'Michela deve preparare la campagna social entro fine mese. ' +
      'Andrea, dobbiamo richiamare i tre rimandi della settimana scorsa, chiama tu domani.',
  },
  {
    id: 'plaud_012',
    data: '2026-07-18',
    titolo: 'Visita difficile Via Roma',
    agente: 'Andrea',
    speakers: ['Andrea', 'Sig. Grigi'],
    summary: 'Visita con acquirente indeciso.',
    transcript:
      'Questa casa è messa un po\' male, ci sono parecchi problemi qui. ' +
      '90 metri quadri, classe energetica F. Il prezzo è 150.000. ' +
      'Non saprei cosa dirle sul riscaldamento. ' +
      'Va bene, devo parlarne con mia moglie, ci risentiamo.',
  },
]
