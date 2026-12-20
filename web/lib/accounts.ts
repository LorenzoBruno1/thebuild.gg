// Accounts: one thebuild user, any number of sign-in methods (Riot, Google, Apple) attached to it.
// Only Riot Sign-On proves the player owns a Riot account, so only it sets the user's Riot fields.
// No "@/" import: the tests load this file with an in-memory store.

export type Provider = "riot" | "google" | "apple";
export const PROVIDERS: Provider[] = ["riot", "google", "apple"];
export type Riot = { puuid: string; gameName: string; tagLine: string; region: string };
export type User = { id: string; riot?: Riot; createdAt: number };

export interface AccountStore {
  user(id: string): Promise<User | null>;
  /** The user a sign-in method belongs to. */
  owner(provider: Provider, subject: string): Promise<string | null>;
  providers(userId: string): Promise<Provider[]>;
  createUser(u: User): Promise<void>;
  setRiot(userId: string, riot: Riot): Promise<void>;
  attach(provider: Provider, subject: string, userId: string): Promise<void>;
  /** Deletes the user and every sign-in method attached to it. */
  deleteUser(userId: string): Promise<void>;
}

export type SignInResult = { user: User } | { error: "taken" };

/**
 * Signs in with a provider. A method already known signs into its user. A new one is attached to the user already signed
 * in (linking), or creates a new user. A method that belongs to another user than the one signed in is refused ("taken"):
 * merging two accounts silently would hand one person's data to whoever holds the other login.
 */
export async function signIn(store: AccountStore, provider: Provider, subject: string, current: string | null, riot?: Riot): Promise<SignInResult> {
  if (current && !(await store.user(current))) current = null; // a session pointing at a deleted user counts as signed out
  const known = await store.owner(provider, subject);
  if (known && current && known !== current) return { error: "taken" };
  let id = known ?? current;
  if (!id) {
    id = crypto.randomUUID();
    await store.createUser({ id, createdAt: Date.now() });
  }
  if (!known) await store.attach(provider, subject, id);
  if (provider === "riot" && riot) await store.setRiot(id, riot);
  return { user: (await store.user(id))! };
}

/** An in-memory store: the local dev fallback's shape, and the tests'. */
export function memoryStore(data: { users: Record<string, User>; identities: Record<string, string> } = { users: {}, identities: {} }): AccountStore & { data: typeof data } {
  const k = (p: Provider, s: string) => `${p}:${s}`;
  return {
    data,
    async user(id) { return data.users[id] ?? null; },
    async owner(p, s) { return data.identities[k(p, s)] ?? null; },
    async providers(id) { return PROVIDERS.filter((p) => Object.entries(data.identities).some(([key, u]) => u === id && key.startsWith(`${p}:`))); },
    async createUser(u) { data.users[u.id] = u; },
    async setRiot(id, riot) { data.users[id] = { ...data.users[id], riot }; },
    async attach(p, s, id) { data.identities[k(p, s)] = id; },
    async deleteUser(id) {
      delete data.users[id];
      for (const [key, u] of Object.entries(data.identities)) if (u === id) delete data.identities[key];
    },
  };
}
