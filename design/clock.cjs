/** Moves the clock of a program or of a page. So the film always plays on the same evening, whenever it is made. */
function moveClock(ms) {
  const RealDate = Date;
  globalThis.Date = class extends RealDate {
    constructor(...about) {
      super(...(about.length ? about : [RealDate.now() + ms]));
    }
    static now() {
      return RealDate.now() + ms;
    }
  };
}

if (process.env.FILM_CLOCK_MS) moveClock(Number(process.env.FILM_CLOCK_MS));

module.exports = { moveClock };
