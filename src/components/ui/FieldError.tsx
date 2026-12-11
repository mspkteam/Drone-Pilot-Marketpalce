/** Inline validation message under a form control (not a page-top banner). */
export function FieldError({
  id,
  children,
}: {
  id?: string;
  children: string | null | undefined;
}) {
  if (!children) return null;
  return (
    <p id={id} className="ras-field-error" role="alert">
      {children}
    </p>
  );
}
