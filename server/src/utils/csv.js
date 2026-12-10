/** Serialises rows to RFC 4180 CSV, neutralising spreadsheet formula injection. */
export function toCsv(columns, rows) {
  const escape = (value) => {
    if (value === null || value === undefined) return '';
    let text = Array.isArray(value) ? value.join('; ') : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const body = rows.map((row) => columns.map((c) => escape(c.value(row))).join(','));
  return [header, ...body].join('\r\n') + '\r\n';
}
