'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to dashboard. If not authenticated, AuthGuard/proxy will intercept
    // and show the login form itself.
    router.replace('/dashboard');
  }, [router]);

  return null;
}
