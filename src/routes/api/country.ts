import { createFileRoute } from '@tanstack/react-router';
import { countryFromRequest } from '@/lib/currency';

export const Route = createFileRoute('/api/country')({
  server: {
    handlers: {
      GET: ({ request }) => Response.json(
        { country: countryFromRequest(request) },
        { headers: { 'Cache-Control': 'private, no-store', Vary: 'CF-IPCountry' } },
      ),
    },
  },
});
