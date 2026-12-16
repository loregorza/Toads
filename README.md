# Ligushko & Ligushka 🐸

Piccolo gioco browser cooperativo per due persone sullo stesso dispositivo.

## Avvio locale
Apri `index.html` nel browser. Per un ambiente più simile a GitHub Pages puoi anche avviare un server statico locale.

## Pubblicazione su GitHub Pages
1. Crea un repository GitHub chiamato `ligushko-ligushka`.
2. Carica `index.html`, `style.css` e `game.js` nella cartella principale.
3. Vai in **Settings → Pages**.
4. In **Build and deployment**, seleziona **Deploy from a branch**, branch `main`, cartella `/ (root)`.
5. Salva: GitHub mostrerà il link pubblico del gioco.

## Note sulla prima versione
- La mappa è una rappresentazione schematica e giocabile con paesi selezionati e collegamenti semplificati, non una carta geografica di precisione.
- Ogni spostamento costa 5 monete.
- Il minigioco dura 20 secondi: mosca normale = 5 monete, mosca dorata = 20.
- Monete, turno e posizioni vengono salvati nel browser tramite localStorage.
- Per ora la modalità è locale sullo stesso dispositivo; non c'è sincronizzazione online.

## Prossimi miglioramenti possibili
- Aggiungere più paesi e collegamenti verificati geograficamente.
- Disegnare una vera mappa del mondo con confini nazionali.
- Sostituire le emoji con illustrazioni originali dei due rospi.
- Aggiungere animazioni, suoni e una schermata di ritrovo.
