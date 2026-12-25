const code = 'raccattamonitor';

export class PracticeCode {
  private typed = '';

  press(key:string) {
    if(key.length!==1) return false;
    this.typed=(this.typed+key.toLowerCase()).slice(-code.length);
    if(this.typed!==code) return false;
    this.typed='';
    return true;
  }
}
