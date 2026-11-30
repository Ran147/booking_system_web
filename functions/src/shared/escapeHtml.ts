const HTML_ENTITY_BY_CHARACTER: Readonly<Record<string, string>> =
  Object.freeze({
    '"': "&quot;",
    "&": "&amp;",
    "'": "&#39;",
    "<": "&lt;",
    ">": "&gt;",
  });

const HTML_SPECIAL_CHARACTER_PATTERN = /[&<>"']/g;

// Values typed by a user (a business or a person's name) go into the HTML of
// an email; escaping them keeps that text from becoming markup or a link.
export const escapeHtml = (value: string): string =>
  value.replace(
    HTML_SPECIAL_CHARACTER_PATTERN,
    (character) => HTML_ENTITY_BY_CHARACTER[character] ?? character,
  );
