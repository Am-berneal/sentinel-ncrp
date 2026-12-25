// Who's logged in, held in plain React state (not a token, not local
// storage) -- a real reminder that there's no actual auth server behind
// this: a page refresh logs the officer out, by design, since this is a
// demo officer identity, not a credential. `officer.role` is what
// AdminSettings/api.ts's updateWeight pass along for the server-side
// nodal-officer-only check.
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Officer } from "../types/domain";

interface SessionContextValue {
  officer: Officer | null;
  login: (officer: Officer) => void;
  logout: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [officer, setOfficer] = useState<Officer | null>(null);

  return (
    <SessionContext.Provider
      value={{
        officer,
        login: setOfficer,
        logout: () => setOfficer(null),
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
