// Costanti condivise per la classificazione e l'analisi delle registrazioni.

// Nomi del team interno (usati per riconoscere le riunioni e gli agenti).
export const TEAM = ['Andrea', 'Samuele', 'Edoardo', 'Stefania', 'Michela']

// Agenti su cui si calcolano le statistiche dei 12 passaggi.
export const AGENTI = ['Andrea', 'Edoardo', 'Maria']

export const CATEGORIE = [
  'acquisizione',
  'vendita',
  'profilazione',
  'riunione_team',
  'nota',
]

// Etichette leggibili per la UI.
export const CATEGORIA_LABEL = {
  acquisizione: 'Acquisizione',
  vendita: 'Vendita',
  profilazione: 'Profilazione',
  riunione_team: 'Riunione team',
  nota: 'Nota',
}

export const CONFIDENZA = ['alta', 'media', 'bassa']

// I 12 passaggi del Sistema ForMulas (manuale "Vendere di Più" / Titolare Top).
export const PASSAGGI = [
  { n: 1, nome: 'Lavora su te stesso', fase: 'Prendi la patente' },
  { n: 2, nome: 'Impara a conoscere gli altri', fase: 'Prendi la patente' },
  { n: 3, nome: 'Il fattore amicizia', fase: 'Prendi la patente' },
  { n: 4, nome: 'Empatia e gestione', fase: 'Convinci il cliente a salire a bordo' },
  { n: 5, nome: 'Chi paga e chi decide', fase: 'Convinci il cliente a salire a bordo' },
  { n: 6, nome: 'Status e ruoli', fase: 'Convinci il cliente a salire a bordo' },
  { n: 7, nome: 'Le 8 personalità', fase: 'Convinci il cliente a salire a bordo' },
  { n: 8, nome: 'Situazione/problema', fase: 'Convinci il cliente a salire a bordo' },
  { n: 9, nome: 'Il Film', fase: 'Conduci il cliente al traguardo' },
  { n: 10, nome: 'Chiudi la vendita', fase: 'Conduci il cliente al traguardo' },
  { n: 11, nome: 'Il questionario', fase: 'Conduci il cliente al traguardo' },
  { n: 12, nome: 'Superamento obiezioni', fase: 'Conduci il cliente al traguardo' },
]

export const STATI_SEMAFORO = ['verde', 'giallo', 'rosso']

// Normalizza il testo per il matching: minuscolo, senza accenti, spazi compattati.
export function normalize(text = '') {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Conta quante espressioni (stringhe o RegExp) compaiono nel testo normalizzato.
export function countHits(normText, patterns) {
  let hits = 0
  const matched = []
  for (const p of patterns) {
    if (p instanceof RegExp) {
      if (p.test(normText)) {
        hits++
        matched.push(p.source)
      }
    } else if (normText.includes(p)) {
      hits++
      matched.push(p)
    }
  }
  return { hits, matched }
}
