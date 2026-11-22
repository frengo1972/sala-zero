# Sala Zero — linee guida per gli agenti

Valgono per ogni assistente o agente (Claude, GitHub Copilot, Codex e altri) che lavora su questo repository. Si scrive in italiano.

## Cos'è questo repository

È il **catalogo pubblico** di Sala Zero, pubblicato con GitHub Pages dal ramo `main` su <https://frengo1972.github.io/sala-zero/>. Ogni gioco sta in una cartella con il proprio `index.html` ed è fatto di HTML, CSS e JavaScript statici, senza build.

Sala Zero ha tre repository. Lo sviluppo e le decisioni avvengono in un laboratorio privato; le versioni candidate si provano in [sala-zero-playtest](https://github.com/frengo1972/sala-zero-playtest); qui arriva solo la versione provata.

## Regole

- **Solo versioni provate.** Un gioco nuovo o aggiornato entra solo dopo il playtest, nella stessa versione provata, con un rimando all'esito della prova.
- **Catalogo.** `index.html` ha sezioni per genere. I giochi 18+ stanno **solo** nella sezione `#riservata` (Sala riservata · 18+), dentro il blocco `<details>` di conferma, e chiedono l'età all'avvio. Una scheda nuova segue il formato `<a class="cabinet" href="<slug>/">` con copertina in `copertine/` (1440×900).
- **Pubblico.** Niente segreti, token, indirizzi email, note interne, prompt o materiali di progettazione.
- **Minori.** Nei giochi per tutti: niente account, chat, tracciamento o acquisti con estrazioni casuali; il salvataggio resta sul dispositivo.
- **Originalità e crediti.** Solo giochi e asset originali; licenze e crediti accanto ai file e nella pagina del gioco. Le dipendenze vanno in `js/vendor/` con la loro licenza, niente CDN.
- **Telefono e computer.** Ogni gioco funziona con il touch e con la tastiera.
- **Salvataggi.** Chiave in `localStorage` `<gioco>-<versione>`; si dichiara se i salvataggi precedenti restano validi.
- **Pubblicazione.** Il proprietario ha autorizzato in modo permanente gli agenti a unire e pubblicare su `main`: si lavora su un ramo, si verifica, si unisce e si riporta al proprietario cosa è stato pubblicato. Servono invece l'ok esplicito per force push, cancellazione del repository e cambi di impostazioni.
