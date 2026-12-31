import { removeCandidate } from '@ejc/database';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import {
  assertSameOrigin,
  clientKey,
  handleRouteError,
  rateLimit,
  tooManyRequests,
} from '@/lib/api';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const removalSchema = z.object({
  profileUrl: z.string().trim().max(2048).url(),
  reason: z.string().max(500).optional(),
});

/**
 * Erases one person on request (GDPR Art. 17). The profile address stays on the suppression list, so
 * this also works, and is useful, for somebody who is not stored at the moment.
 */
export async function DELETE(request: Request) {
  try {
    const limit = await rateLimit(clientKey(request, 'admin'), 60, 60_000);
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);
    assertSameOrigin(request);
    await requireAdmin();

    const params = new URL(request.url).searchParams;
    const { profileUrl, reason } = removalSchema.parse({
      profileUrl: params.get('profileUrl') ?? '',
      reason: params.get('reason') ?? undefined,
    });
    return NextResponse.json({ ok: true, removed: await removeCandidate(profileUrl, reason) });
  } catch (error) {
    return handleRouteError(error, 'DELETE /api/admin/candidates');
  }
}
