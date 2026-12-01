const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value) {
  return value ? dateFormatter.format(new Date(value)) : "Date not set";
}

function formatDateTime(value) {
  return value ? dateTimeFormatter.format(new Date(value)) : "Date not set";
}

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function localInputToIso(value) {
  const date = new Date(value);
  // A timezone-free datetime input is local time. Check that JavaScript did not normalize it.
  if (!Number.isFinite(date.getTime()) || toLocalInput(date) !== value)
    return null;
  return date.toISOString();
}

export { formatDate, formatDateTime, localInputToIso, toLocalInput };
