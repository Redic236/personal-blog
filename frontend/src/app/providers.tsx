'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/auth/AuthContext';
import { ToastProvider } from '@/components/Toast';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <ToastProvider>
      <AuthProvider>{children}</AuthProvider>
    </ToastProvider>
  );
}
