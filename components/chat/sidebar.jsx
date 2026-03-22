"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, MessageCircle, Bell, Settings, LogOut } from "lucide-react";
import { motion } from "framer-motion";
import { signOut } from "firebase/auth";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { auth } from "@/lib/firebase";
import { getAvatarSrc, getLetterAvatarDataUri } from "@/lib/avatar";
import { setActiveUser } from "@/store/slices/userSlice";
import { setChatTarget } from "@/store/slices/chatSlice";

const links = [
  { href: "/chat", label: "Home", icon: Home },
  { href: "/chat/messages", label: "Messages", icon: MessageCircle },
  { href: "/chat/notification", label: "Notification", icon: Bell },
  { href: "/chat/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ compact = false, onNavigate }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.activeUser.value);
  const MotionAside = motion.aside;
  const MotionDiv = motion.div;

  const handleNavigate = () => {
    if (typeof onNavigate === "function") {
      onNavigate();
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      dispatch(setActiveUser(null));
      dispatch(setChatTarget(null));
      window.localStorage.removeItem("friendLists");
      toast.success("Logged out");
      router.push("/login");
    } catch (error) {
      toast.error(error.code || "Logout failed");
    }
  };

  return (
    <MotionAside
      className={`glass-panel h-full rounded-3xl shadow-soft ${compact ? "max-h-[calc(100vh-1rem)] overflow-y-auto p-2.5" : "min-h-[calc(100vh-2.5rem)] p-4"}`}
      initial={{ opacity: 0, x: -18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={`flex items-center gap-3 border-b border-slate-200 ${compact ? "mb-3 pb-3" : "mb-8 pb-5"}`}>
        <img
          className={`${compact ? "h-10 w-10 rounded-lg" : "h-14 w-14 rounded-2xl"} object-cover flex-shrink-0`}
          src={getAvatarSrc(user?.photoURL, user?.displayName)}
          alt="profile"
          onError={(event) => {
            event.currentTarget.src = getLetterAvatarDataUri(user?.displayName);
          }}
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-wide text-slate-500">Signed in as</p>
          <h3 className={`${compact ? "text-sm" : "text-base"} font-bold text-slate-900 truncate`}>{user?.displayName}</h3>
        </div>
      </div>

      <nav className={`${compact ? "space-y-2" : "space-y-2"}`}>
        {links.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <MotionDiv key={item.href} whileHover={{ x: 3 }} whileTap={{ scale: 0.985 }}>
            <Link
              key={item.href}
              href={item.href}
              onClick={handleNavigate}
              className={`flex items-center gap-3 rounded-xl min-h-[44px] ${compact ? "px-3 py-2.5 text-sm" : "px-4 py-3 text-sm"} font-medium transition ${
                active ? "bg-sky-600 text-white shadow-lg shadow-sky-400/25" : "text-slate-600 hover:bg-white/70"
              }`}
            >
              <Icon size={compact ? 18 : 18} />
              {item.label}
            </Link>
            </MotionDiv>
          );
        })}
      </nav>

      <button
        onClick={() => {
          handleNavigate();
          handleLogout();
        }}
        className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-rose-200 min-h-[44px] px-4 text-sm font-semibold text-rose-600 hover:bg-rose-50 active:bg-rose-100 transition ${compact ? "mt-3" : "mt-8"}`}
        type="button"
        aria-label="Logout"
      >
        <LogOut size={18} /> Logout
      </button>
    </MotionAside>
  );
}
