import { redirect } from 'next/navigation';

/** Staff sign-in lives at /login; keep this path working for old links. */
export default function StaffLoginRedirect() {
  redirect('/login');
}
