export const WIDTH = 320;
export const HEIGHT = 240;
export const STEP = 1 / 120;
export const RECOVERY = 1.4;

export function difficulty(cycle: number) {
  const tier = Math.min(7, Math.max(0, cycle - 1));
  return {
    speed: 1 + tier * .075, extra: Math.min(3, Math.ceil(tier / 2)), mix: tier >= 2,
    maze: {player: 86, patrol: 34, tailRemaining: 18, crtPerLink: 2, maxLinks: 11, trailGrace: 4, activationStep: .9},
    warehouse: {player: 75, climb: 53, crate: 32, gravity: 420, jump: 133},
    road: {scroll: 78, steer: 112, length: 2660, jump: 1.72, gap: 38, approach: 66, traffic: 86},
    crossing: {hop: .13, traffic: 48, raft: 20},
    pyramid: {rows: 7, hop: .21, enemyStep: 1.25},
    city: {player: 106, drops: 12, interval: 2.3, fall: 69, climb: 68},
    duel: {hits: 3, gravity: 95, gust: 5, missLimit: Math.max(1,11-cycle)},
    saucers: {required: 12, aim: 125, speed: 48, misses: 4},
    invasion: {rows: 4, columns: 8, alien: 14, shot: .95, player: 126}
  };
}

export const chapters = [
  {name:'LABIRINTO', tag:'01 / IL RECUPERO', icon:'crt', tip:'Frecce / WASD / joystick · Raccogli i CRT', help:'Usa le direzioni per muoverti. Raccogli i CRT ed evita i droni. Puoi anticipare le svolte.'},
  {name:'CODA', tag:'02 / EFFETTO COLLATERALE', icon:'tail', tip:'Completa la raccolta · Evita la coda rosa', help:'Raccogli i CRT rimasti. Evita i monitor della coda man mano che diventano rosa.'},
  {name:'MAGAZZINO', tag:'03 / USCITA DI SERVIZIO', icon:'crate', tip:'↑ ↓ Scale · Spazio / A Salta', help:'Usa ↑ e ↓ sulle scale. Premi azione per saltare le casse. Raggiungi l’uscita in alto.'},
  {name:'STRADA', tag:'04 / CORSA NOTTURNA', icon:'car', tip:'← → Sterza · Spazio / A quando appare SALTA ORA', help:'Sterza con ← e →. Premi Spazio o A quando appare SALTA ORA. I bordi rosa segnalano il vuoto.'},
  {name:'ATTRAVERSAMENTO', tag:'05 / FINE DELLA CORSA', icon:'raft', tip:'Una direzione, un salto · Schiva le auto e usa le zattere', help:'Premi una direzione per saltare di una casella. Col joystick, torna al centro prima di saltare ancora nello stesso verso. Schiva le auto e sali sulle zattere.'},
  {name:'PIRAMIDE', tag:'06 / IL SEGNALE', icon:'tile', tip:'↑ ← Sali · → ↓ Scendi · Accendi i gradoni', help:'↑ e ← salgono in diagonale. → e ↓ scendono. Accendi tutte le caselle evitando i droni.'},
  {name:'CITTÀ', tag:'07 / PIOVONO RICAMBI', icon:'chip', tip:'Prendi i chip verdi, poi tieni ↑ sulla facciata', help:'Raccogli i chip verdi e schiva i detriti rosa. Poi entra in una facciata e tieni ↑ fino al tetto.'},
  {name:'DUELLO SUI TETTI', tag:'08 / TIRO PARABOLICO', icon:'bolt', tip:'↑ ↓ Angolo · ← → Potenza · Spazio / A Lancia', help:'Regola il selettore dell’angolo con ↑ e ↓, la potenza con ← e →. Premi Spazio o A per lanciare. Gli errori costano una vita dopo 10 tiri nel primo ciclo, poi la soglia cala di uno per ciclo fino a uno.'},
  {name:'DISCHI VOLANTI', tag:'09 / PRIMO CONTATTO', icon:'ufo', tip:'Muovi il mirino · Spazio / A Spara', help:'Muovi il mirino con le direzioni. Premi o tieni azione per colpire i dischi prima che fuggano.'},
  {name:'INVASIONE', tag:'10 / ULTIMO CREDITO', icon:'alien', tip:'← → Muoviti · Tieni Spazio / A per sparare', help:'Muoviti con ← e → e tieni azione per sparare. Elimina la formazione e schiva i colpi.'}
] as const;
