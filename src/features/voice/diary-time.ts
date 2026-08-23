/**
 * ==> the diary day is the speaker's own calendar day, never the server's
 * ==> both values are computed in the browser and sent with every entry
 */

/** ==> YYYY-MM-DD in local time, so a 1 AM entry still belongs to the night before's date only if the clock says so */
export function localDiaryDate(date: Date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/** ==> the clock time the speaker would recognise, such as "9:30 AM" */
export function localTimeLabel(date: Date = new Date()) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    hour12: true,
    minute: "2-digit",
  }).format(date);
}
