# Mangiare asiatico vicino ai musei di Milano

App web installabile (PWA) con 45 posti asiatici e 28 attrazioni di Milano: mappa, classifiche e filtri.
È fatta di file statici: niente compilazione, niente librerie esterne, niente server.

## 1. Pubblicarla su GitHub (dal browser, senza riga di comando)

1. Entra su github.com e crea un repository: **+ → New repository**. Nome consigliato: `mangiare-asiatico-milano`. Visibilità: **Public** (con il piano gratuito GitHub Pages richiede un repository pubblico).
2. Nel repository vuoto clicca **uploading an existing file**.
3. Trascina **il contenuto** di questa cartella, comprese `fonts` e `icons`. `index.html` deve trovarsi al primo livello del repository, non dentro un'altra cartella.
4. Clicca **Commit changes**.
5. Apri **Settings → Pages**. In *Source* scegli **Deploy from a branch**, poi branch **main**, cartella **/(root)**, e **Save**.
6. Dopo qualche minuto la stessa pagina mostra l'indirizzo, di solito `https://TUO-NOME.github.io/mangiare-asiatico-milano/`.

Con git da terminale, dopo aver creato il repository vuoto:

```
cd mangiare-asiatico-milano
git init -b main
git add .
git commit -m "Prima versione"
git remote add origin https://github.com/TUO-NOME/mangiare-asiatico-milano.git
git push -u origin main
```

Poi fai il passo 5.

## 2. Installarla sul telefono

**Android (Chrome).** Apri l'indirizzo, vai in **Altro** e tocca **Installa**. Se il pulsante non c'è: menu ⋮ → *Aggiungi a schermata Home* → *Installa*.

**iPhone (Safari).** Apri l'indirizzo, tocca **Condividi → Aggiungi alla schermata Home**. Se compare *Apri come app web*, lascialo attivo. Poi tocca **Aggiungi**.

**Prima di usarla offline** apri l'app dall'icona una volta con la connessione attiva e controlla che in **Altro** ci sia scritto "Copia offline pronta". Su iPhone questo passaggio serve anche se avevi già aperto il sito in Safari.

## 3. Cosa funziona senza connessione

| Offline | Serve internet |
|---|---|
| Classifiche, filtri, mappa dei posti, consigliati, attrazioni | Aprire un posto in Google Maps |
| Orari, prezzi e voti salvati | Ricevere una versione aggiornata |

La mappa è un disegno con le posizioni, non una carta stradale. Per navigare offline scarica l'area di Milano nell'app Google Maps.
Il telefono può cancellare la copia offline se lo spazio è poco o se l'app resta inutilizzata a lungo: basta riaprirla una volta con la connessione.

## 4. Aggiornare i dati

Orari, voti e prezzi sono quelli del 30 dicembre 2026 e non si aggiornano da soli. Modifica `data.json` direttamente su GitHub (icona della matita) e salva con **Commit changes**. La modifica appare sul telefono dalla **seconda apertura** con connessione: la prima la scarica, la seconda la mostra.

Per aggiungere un posto copia una riga di `posti` e cambia i valori. Distanze e classifica si ricalcolano da sole.

| Campo | Valori |
|---|---|
| `voto` | numero con il punto, ad esempio `4.7`; `null` se manca |
| `fascia` | `1` = 1–10 €, `2` = 10–20 €, `3` = 20–30 €, `4` = oltre, `0` = prezzo non indicato |
| `apertura` | `fino16`, `pranzo`, `weekend` (fino alle 16 solo nel weekend), `ignoto` |
| `sabato`, `domenica` | `true` se aperto a pranzo, `false` se chiuso, `null` se non si sa |
| `lat`, `lon` | in Google Maps: tasto destro sul posto, clic sulle coordinate |
| `cid` | codice numerico della scheda Google Maps |

Se aggiungi, rinomini o elimini un **file**, aggiorna l'elenco `FILE` in `sw.js` e cambia `v1` in `v2`.

## 5. Provarla sul computer

Aprire `index.html` con un doppio clic non basta. Dalla cartella: `python3 -m http.server 8000`, poi apri `http://localhost:8000`.

## File

| File | A cosa serve |
|---|---|
| `index.html`, `app.css`, `app.js` | Struttura, grafica e funzioni |
| `data.json` | Posti, attrazioni, consigliati |
| `manifest.webmanifest` | Nome, icone e colori dell'app installata |
| `sw.js` | Copia offline e aggiornamenti |
| `icons/` | Icone Android, iPhone e browser; `icon.svg` è l'originale |
| `fonts/` | Carattere Zen Kaku Gothic New, licenza in `OFL.txt` |

Il sito pubblicato è visibile a chiunque abbia l'indirizzo. `noindex` chiede ai motori di ricerca di non elencarlo, ma non lo rende privato.
