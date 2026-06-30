"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

function AuthLoader({ children }: { children: React.ReactNode }) {
  const { accessToken, loadProfile, user } = useAuthStore();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (accessToken && !user) {
      loadProfile().finally(() => setLoaded(true));
    } else {
      setLoaded(true);
    }
  }, []);

  if (!loaded) return null;
  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthLoader>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            className: "dark:bg-surface-800 dark:text-white",
            duration: 4000,
          }}
        />
      </AuthLoader>
    </QueryClientProvider>
  );
}
