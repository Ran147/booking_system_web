/**
 * Replaces every placeholder of an email template with its value (Q11). The
 * caller escapes the values first when the result goes into an HTML body.
 */
export const fillTemplate = (
  template: string,
  values: Readonly<Record<string, string>>,
): string =>
  Object.entries(values).reduce(
    (filledText, [placeholder, value]) =>
      filledText.replaceAll(placeholder, value),
    template,
  );
