interface CrazyGamesSDK {
  init(): Promise<void>;
  game: {loadingStart():void; loadingStop():void; gameplayStart():void; gameplayStop():void};
}

export class Platform {
  private sdk?: CrazyGamesSDK;
  private loading = false;
  private playing = false;

  async init() {
    const sdk = (window as Window & {CrazyGames?:{SDK?:CrazyGamesSDK}}).CrazyGames?.SDK;
    if (!sdk) return;
    try {
      await sdk.init();
      this.sdk = sdk;
      if (this.loading) this.emit('loadingStart');
      if (this.playing) this.emit('gameplayStart');
    } catch { /* The local game remains available. */ }
  }

  setLoading(value:boolean) {
    if (value === this.loading) return;
    this.loading = value;
    this.emit(value ? 'loadingStart' : 'loadingStop');
  }

  setPlaying(value:boolean) {
    if (value === this.playing) return;
    this.playing = value;
    this.emit(value ? 'gameplayStart' : 'gameplayStop');
  }

  private emit(event:keyof CrazyGamesSDK['game']) {
    try {this.sdk?.game[event]();} catch { /* SDK errors do not interrupt play. */ }
  }
}
