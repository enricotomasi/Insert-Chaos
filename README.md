# Insert Chaos v0.1

Insert Chaos è un arcade 2D originale per browser. Recupera i monitor CRT nel labirinto, trascinali fino al magazzino e insegui il loro segnale attraverso una corsa notturna, un fiume e i tetti della città. Dopo l’invasione ricominci dal labirinto con le vite e il punteggio accumulati e una difficoltà maggiore.

## Avvio locale

Servono Node.js 22.18 o successivo e pnpm. Le versioni di Phaser, TypeScript e Vite sono fissate in `package.json`, con un lockfile per le dipendenze transitive.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
pnpm preview
```

Apri l’indirizzo indicato da Vite. La build si trova in `dist/`.

## Controlli

| Comando | PC | Mobile |
| --- | --- | --- |
| Movimento, guida e mira | Frecce o WASD | Joystick virtuale |
| Salto, lancio e tiro | Spazio | A |
| Pausa | P, Esc o pulsante Ⅱ | Pulsante Ⅱ |
| Comandi virtuali | — | TOUCH |
| Effetti sonori | SUONO | SUONO |

Trascina il joystick senza sollevare il pollice per cambiare direzione e usa A con un secondo dito. Rilascia il joystick o riportalo nella zona morta centrale per annullare la direzione. Nell’Attraversamento, entra in una direzione per saltare di una casella e torna al centro per ripetere lo stesso salto. Il mirino dei Dischi volanti accetta anche le diagonali. Sui dispositivi mobili puoi mostrare o nascondere i comandi con TOUCH. **HOW TO PLAY** apre dal menu la guida ai comandi e ai dieci quadri. Durante la partita i suggerimenti appaiono per pochi secondi e i quadri si susseguono direttamente. **HELP** nella pausa riapre le istruzioni del quadro. La perdita del focus mette in pausa la partita.

Per provare il gioco, digita `raccattamonitor` sulla tastiera nel menu o durante la partita. Il simbolo ∞ indica le vite infinite. Le partite di prova hanno un punteggio ma non aggiornano il record locale.

## Quadri

| # | Quadro | Obiettivo |
| --- | --- | --- |
| 1 | Labirinto | Raccogli i CRT distribuiti lungo i corridoi ed evita il drone. |
| 2 | Coda | Continua a raccogliere nello stesso labirinto. Ogni gruppo di CRT allunga la coda. Evita i monitor man mano che diventano rosa. |
| 3 | Magazzino | Usa le scale e salta le casse per raggiungere l’uscita in alto. |
| 4 | Strada | Sterza nel traffico e salta i ponti interrotti quando appare SALTA ORA. |
| 5 | Attraversamento | Premi una direzione per saltare di una corsia. Attraversa la strada e usa le zattere. |
| 6 | Piramide | Accendi ogni gradone muovendoti in diagonale. |
| 7 | Città | Raccogli i chip e scala una facciata. |
| 8 | Duello sui tetti | Usa il selettore dell’angolo e la potenza per colpire il robot. Perdi una vita al decimo errore nel primo ciclo, al nono nel secondo e così via, fino a un errore per vita. |
| 9 | Dischi volanti | Insegui i dischi con il mirino e colpiscili prima che escano. |
| 10 | Invasione | Schiva i raggi e distruggi la formazione. |

## Architettura e difficoltà

- `src/main.ts` coordina scena Phaser, simulazione a 120 passi al secondo, pausa, tutorial e transizioni.
- `src/state.ts` contiene il modello della partita. Il record e le impostazioni sono salvati in `localStorage`.
- `src/stages/` contiene le meccaniche e le collisioni di ogni quadro. Labirinto e Coda condividono la mappa, la posizione e lo stato dei nemici. `src/stage.ts` definisce il contratto con il gestore centrale.
- `src/config.ts` contiene velocità, quantità, durate e progressione tra i cicli. Modifica `START_LIVES` in `src/state.ts` per cambiare le vite iniziali. Le posizioni delle piattaforme, le corsie e i percorsi sono definite nei relativi moduli dei quadri.
- `src/input.ts`, `src/ui.ts` e `src/audio.ts` gestiscono rispettivamente i controlli, l’interfaccia e gli effetti Web Audio originali. `src/art.ts` contiene gli sprite originali e il renderer pixel art a 320×240.
- `src/assets.ts` importa dinamicamente i quadri. Durante il gioco precarica i moduli e le palette successive tramite il loader Phaser. Moduli, palette e texture vengono riutilizzati nei cicli successivi.

## Distribuzione

- **GitHub Pages**. Pubblica il contenuto di `dist/` su Pages. Vite usa `base: './'` per supportare le sottocartelle.
- **itch.io**. Crea un progetto HTML5, comprimi il contenuto di `dist/` con `index.html` alla radice dello ZIP e caricalo come file giocabile nel browser.
- **CrazyGames**. Carica lo stesso artefatto e verifica la sandbox del portale. Per integrare l’SDK ufficiale, caricalo nella variante destinata al portale prima del modulo dell’applicazione. `src/platform.ts` usa il vero `window.CrazyGames.SDK` quando presente e collega `loadingStart`, `loadingStop`, `gameplayStart` e `gameplayStop`. La build standalone usa un server statico e include tutti gli asset. Funziona senza SDK, backend, CDN o pubblicità. Consulta i [requisiti tecnici](https://docs.crazygames.com/requirements/technical/) e la [documentazione del modulo Game](https://docs.crazygames.com/sdk/game/).
