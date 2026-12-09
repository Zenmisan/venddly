/** "+2348031111111" -> "+234 803 111 1111". Other formats are returned as they are. */
export function formatPhone(p: string): string {
  const m = p.match(/^\+?234(\d{3})(\d{3})(\d{4})$/);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : p;
}
