import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type AuthUser = {
  id: string;
  username: string;
  email: string;
  role: string;
  profileImage?: string;
};

type AuthContextValue = {
  apiHost: string;
  token: string;
  user: AuthUser | null;
  loading: boolean;
  error: string;
  login: (email: string, password: string) => Promise<boolean>;
  uploadProfileImage: (imageUri: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
};

const TOKEN_KEY = "expo_chat_auth_token";
const USER_KEY = "expo_chat_auth_user";

const defaultApiHost =
  process.env.EXPO_PUBLIC_API_HOST ||
  "https://extended-backend-with-chat.vercel.app";

function isAsyncStorageUnavailable(error: unknown) {
  const message = String(error || "").toLowerCase();
  return (
    message.includes("native module is null") ||
    message.includes("cannot access legacy storage")
  );
}

function normalizeApiHost(value: string) {
  const base = value.trim() || defaultApiHost;
  const withProtocol = /^https?:\/\//i.test(base) ? base : `https://${base}`;

  try {
    return new URL(withProtocol).toString().replace(/\/$/, "");
  } catch {
    return withProtocol.replace(/\/$/, "");
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function ChatAuthProvider({ children }: { children: React.ReactNode }) {
  const [apiHost, setApiHostState] = useState(normalizeApiHost(defaultApiHost));
  const [token, setToken] = useState("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);

        if (!mounted) return;

        if (storedToken) setToken(storedToken);
        if (storedUser) setUser(JSON.parse(storedUser) as AuthUser);
      } catch (storageError) {
        if (mounted) {
          if (isAsyncStorageUnavailable(storageError)) {
            setStorageAvailable(false);
            setError(
              "Local storage is unavailable in this build. Session data will not persist.",
            );
          } else {
            setError("Failed to load saved auth state.");
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    void hydrate();

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setError("");
      try {
        const response = await fetch(`${apiHost}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });

        const data = await response.json();

        if (!response.ok || !data?.token) {
          setError(data?.error || data?.message || "Login failed.");
          return false;
        }

        const nextUser: AuthUser = {
          id: String(data?.id || data?._id || ""),
          username: String(data?.username || email.split("@")[0]),
          email: String(data?.email || email),
          role: String(data?.role || "user"),
          profileImage: String(
            data?.profileImage || data?.image || data?.avatar || "",
          ),
        };

        setToken(data.token);
        setUser(nextUser);

        if (storageAvailable) {
          try {
            await Promise.all([
              AsyncStorage.setItem(TOKEN_KEY, data.token),
              AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser)),
            ]);
          } catch (storageError) {
            if (isAsyncStorageUnavailable(storageError)) {
              setStorageAvailable(false);
              setError(
                "Logged in, but local storage is unavailable. Session will reset on restart.",
              );
            }
          }
        }

        return true;
      } catch {
        setError(
          "Login request failed. Check backend availability and network.",
        );
        return false;
      }
    },
    [apiHost, storageAvailable],
  );

  const logout = useCallback(async () => {
    setToken("");
    setUser(null);
    setError("");
    if (!storageAvailable) return;

    try {
      await Promise.all([
        AsyncStorage.removeItem(TOKEN_KEY),
        AsyncStorage.removeItem(USER_KEY),
      ]);
    } catch (storageError) {
      if (isAsyncStorageUnavailable(storageError)) {
        setStorageAvailable(false);
        return;
      }
      setError("Failed to clear local session.");
    }
  }, [storageAvailable]);

  const uploadProfileImage = useCallback(
    async (imageUri: string) => {
      if (!token || !user) {
        setError("Login required to upload profile image.");
        return false;
      }

      setError("");
      try {
        const fd = new FormData();
        fd.append("profileImg", {
          uri: imageUri,
          name: `profile-${Date.now()}.jpg`,
          type: "image/jpeg",
        } as any);

        const response = await fetch(`${apiHost}/api/v1/auth/profile-image`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: fd,
        });

        const data = await response.json();
        if (!response.ok || data?.error) {
          setError(
            data?.error || data?.message || "Profile image upload failed.",
          );
          return false;
        }

        const nextUser: AuthUser = {
          ...user,
          profileImage: String(
            data?.profileImage || data?.image || data?.avatar || "",
          ),
        };

        setUser(nextUser);
        if (storageAvailable) {
          try {
            await AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser));
          } catch {
            // Keep in-memory user state even if persistence fails.
          }
        }

        return true;
      } catch {
        setError(
          "Profile image upload failed. Check backend availability and network.",
        );
        return false;
      }
    },
    [apiHost, storageAvailable, token, user],
  );

  const clearError = useCallback(() => setError(""), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      apiHost,
      token,
      user,
      loading,
      error,
      login,
      uploadProfileImage,
      logout,
      clearError,
    }),
    [
      apiHost,
      token,
      user,
      loading,
      error,
      login,
      uploadProfileImage,
      logout,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useChatAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useChatAuth must be used inside ChatAuthProvider");
  }
  return context;
}
