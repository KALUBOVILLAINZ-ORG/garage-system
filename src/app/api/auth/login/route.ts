import {
  authenticateStaff, createSessionToken, demoLoginAllowed,
  isSecureRequest, sessionCookieHeader, DEMO_STAFF,
} from '@/server/auth';
import { ApiError } from '@/server/booking-service';
import { assertSameOrigin, errorResponse, readJsonBody } from '@/server/http';
import { clientKey, lockoutStatus, rateLimit, recordFailure, recordSuccess } from '@/server/rate-limit';
import { getOpsRepository } from '@/server/ops-repository';
import { getStaffUsersRepository } from '@/server/staff-users';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const lockKey = clientKey(request, 'login-fail');
    const lock = lockoutStatus(lockKey);
    if (lock.locked) throw new ApiError(429, `Too many failed sign-in attempts. Retry in ${lock.retryAfterSeconds}s.`);
    const limit = rateLimit(clientKey(request, 'login'), 10, 5 * 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, `Too many sign-in attempts. Retry in ${limit.retryAfterSeconds}s.`);
    }
    const body = await readJsonBody(request) as Record<string, unknown>;
    const username = (typeof body.identifier === 'string' ? body.identifier
      : typeof body.username === 'string' ? body.username
      : typeof body.email === 'string' ? body.email : '').slice(0, 120);
    const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
    const identity = await getStaffUsersRepository().authenticate(username, password)
      ?? authenticateStaff(username, password);
    if (!identity) { recordFailure(lockKey); await getOpsRepository().audit({actor:username||'unknown',actorRole:'',action:'auth.login.denied',entity:'staff',entityId:username||'unknown',detail:{}}).catch(()=>{}); throw new ApiError(401, 'Invalid email/username or password.'); }
    recordSuccess(lockKey);
    await getOpsRepository().audit({actor:identity.username,actorRole:identity.role,action:'auth.login',entity:'staff',entityId:identity.username,detail:{demo:identity.demo}}).catch(()=>{});
    const token = createSessionToken(identity);
    return Response.json(
      { staff: identity },
      { headers: { 'Set-Cookie': sessionCookieHeader(token, isSecureRequest(request)) } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

/** Tells the login page whether to show the labelled demo account hint. */
export async function GET() {
  const demo = demoLoginAllowed() && !process.env.STAFF_USERNAME;
  return Response.json({
    demoLogin: demo,
    demoUsername: demo ? DEMO_STAFF.username : null,
    demoEmail: demo ? DEMO_STAFF.email : null,
    demoPassword: demo ? DEMO_STAFF.password : null,
  });
}
