export function wantsField(widget, name) {
  let fields = widget?.fields;
  if (typeof fields === "string") {
    try {
      fields = JSON.parse(fields);
    } catch {
      return false;
    }
  }
  return Array.isArray(fields) && (fields.includes(name) || fields.includes(`kavita.${name}`));
}

export function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}
