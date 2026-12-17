import countries from "#lib/data/countries.json?raw";

export const prerender = true;

export function GET() {
  return new Response(countries, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="countries.json"',
    },
  });
}
