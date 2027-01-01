/**
 * Escapes special regular expression characters in user-supplied search strings
 * to prevent regex injection and ReDoS attacks.
 */
export default function escapeRegex(input = "") {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
