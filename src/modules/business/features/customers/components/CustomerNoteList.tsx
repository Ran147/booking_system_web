import type { ReactElement } from "react";
import type { CustomerNoteRow } from "../models";

interface CustomerNoteListProps {
  readonly rows: readonly CustomerNoteRow[];
}

/** The notes of the page, newest first, with their date (AC-KAN-92-01). */
export const CustomerNoteList = ({
  rows,
}: CustomerNoteListProps): ReactElement => (
  <ul className="flex flex-col divide-y divide-border">
    {rows.map((row) => (
      <li className="flex flex-col gap-1 py-3" key={row.id}>
        <time className="text-xs text-muted-foreground">
          {row.formattedDate}
        </time>
        <p className="whitespace-pre-line break-words text-sm text-foreground">
          {row.text}
        </p>
      </li>
    ))}
  </ul>
);
