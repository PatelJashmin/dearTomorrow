const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

function formatDate(value) {
  return value ? dateFormatter.format(new Date(value)) : "Date not set";
}

export { formatDate };
