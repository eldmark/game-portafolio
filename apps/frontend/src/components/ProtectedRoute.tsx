import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAdminSession } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

type ProtectedRouteProps = {
  children: ReactNode;
};

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const token = useAuthStore((state) => state.token);
  const setAuth = useAuthStore((state) => state.setAuth);
  const location = useLocation();
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!token || verifiedToken === token) return;

    const controller = new AbortController();
    getAdminSession(controller.signal).then(
      (user) => {
        if (controller.signal.aborted || useAuthStore.getState().token !== token) return;
        setAuth(token, user);
        setVerifiedToken(token);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [token, verifiedToken, setAuth, attempt]);

  if (!token) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (verifiedToken !== token) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          {failed ? (
            <>
              <p role="alert">Could not verify your session. Try again.</p>
              <button className="primary-button" type="button" onClick={() => {
                setFailed(false);
                setAttempt((value) => value + 1);
              }}>
                Retry
              </button>
            </>
          ) : (
            <p role="status">Verifying your session…</p>
          )}
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
