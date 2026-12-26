# TCG Santosh

Gioco di carte collezionabili tra amici in stile TCG Pocket, set **Campari & Negroni**.

Si gioca dal browser del telefono; con "Aggiungi a schermata Home" diventa un'app.

## Come si aggiorna
1. Modifica i file del gioco (carte in `cards/`, codice in `index.html`).
2. In `version.json` aumenta `version` e scrivi le novità in `notes`.
3. Cambia lo stesso numero in `index.html` (`APP_VER`) e in `sw.js` (`CACHE`).
4. Fai commit e push: GitHub Pages pubblica da solo.

Chi ha il gioco aperto lo ricarica in automatico entro pochi minuti (mai durante l'apertura di una busta) e vede la finestra "Aggiornamento completato!" con le novità. I salvataggi restano sul dispositivo.
