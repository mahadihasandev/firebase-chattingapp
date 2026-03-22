"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { onValue, push, ref, set } from "firebase/database";
import { useDispatch, useSelector } from "react-redux";
import { Phone, Video, Send, ImagePlus, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { getAvatarSrc, getLetterAvatarDataUri } from "@/lib/avatar";
import { setChatTarget } from "@/store/slices/chatSlice";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function MessageUi() {
  const currentChat = useSelector((state) => state.friendList.value);
  const currentLogin = useSelector((state) => state.activeUser.value);
  const dispatch = useDispatch();

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [friends, setFriends] = useState([]);
  const [search, setSearch] = useState("");
  const chatScrollRef = useRef(null);
  const MotionDiv = motion.div;

  const currentChatKey = useMemo(() => {
    if (!currentChat?.uid || !currentLogin?.uid) return null;
    return [currentLogin.uid, currentChat.uid].sort().join("-");
  }, [currentChat?.uid, currentLogin?.uid]);

  const filteredFriends = useMemo(() => {
    if (!search.trim()) return friends;
    return friends.filter((item) => item.name?.toLowerCase().includes(search.toLowerCase()));
  }, [friends, search]);

  const formatTime = (timestamp) => {
    if (!timestamp) return "Just now";
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleSend = async () => {
    if (!input.trim() || !currentChat?.uid || !currentLogin?.uid) return;

    await set(push(ref(db, "sendMessage/")), {
      message: input.trim(),
      messageType: "text",
      messagesenderId: currentLogin.uid,
      massagesenderName: currentLogin.displayName,
      messagereceiverId: currentChat.uid,
      messagereceiverName: currentChat.name,
      chatKey: currentChatKey,
      timestamp: Date.now(),
    });

    setInput("");
  };

  const handleSendImage = async () => {
    if (!currentChat?.uid || !currentLogin?.uid) return;

    const imageUrl = window.prompt("Paste image URL");
    if (!imageUrl) return;

    await set(push(ref(db, "sendMessage/")), {
      message: "Sent an image",
      messageType: "image",
      imageUrl,
      messagesenderId: currentLogin.uid,
      massagesenderName: currentLogin.displayName,
      messagereceiverId: currentChat.uid,
      messagereceiverName: currentChat.name,
      chatKey: currentChatKey,
      timestamp: Date.now(),
    });
  };

  const startCall = (callType) => {
    if (!currentChatKey || !currentChat?.name) {
      toast.info("Select a conversation first");
      return;
    }

    const roomName = `bartabox-${currentChatKey}`;
    const config =
      callType === "audio"
        ? "#config.startWithAudioMuted=false&config.startWithVideoMuted=true"
        : "#config.startWithVideoMuted=false&config.startWithAudioMuted=false";

    const url = `https://meet.jit.si/${roomName}${config}`;
    window.open(url, "_blank", "noopener,noreferrer");
    toast.success(`${callType === "audio" ? "Audio" : "Video"} call started`);
  };

  useEffect(() => {
    if (!currentLogin?.uid) return undefined;

    const friendRef = ref(db, "friendList/");
    const unsub = onValue(friendRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        const value = item.val();
        if (value.receiverId === currentLogin.uid || value.senderId === currentLogin.uid) {
          const friend =
            value.receiverId === currentLogin.uid
              ? {
                  uid: value.senderId,
                  name: value.senderName,
                  photo: getAvatarSrc(value.photo, value.senderName),
                }
              : {
                  uid: value.receiverId,
                  name: value.receiverName,
                  photo: getAvatarSrc(value.photo, value.receiverName),
                };

          if (!arr.find((x) => x.uid === friend.uid)) {
            arr.push(friend);
          }
        }
      });

      setFriends(arr);
    });

    return () => unsub();
  }, [currentLogin?.uid]);

  useEffect(() => {
    const msgRef = ref(db, "sendMessage/");
    const unsub = onValue(msgRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        const messageData = item.val();
        const isCurrentChat =
          messageData?.chatKey === currentChatKey ||
          ((messageData?.messagesenderId === currentLogin?.uid &&
            messageData?.messagereceiverId === currentChat?.uid) ||
            (messageData?.messagesenderId === currentChat?.uid &&
              messageData?.messagereceiverId === currentLogin?.uid));

        if (isCurrentChat) {
          arr.push({ ...messageData, id: item.key });
        }
      });

      setMessages(arr.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0)));
    });

    return () => {
      unsub();
      setMessages([]);
    };
  }, [currentLogin?.uid, currentChat?.uid, currentChatKey]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, currentChat?.uid]);

  return (
    <MotionDiv
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
    <Card className="glass-panel h-[calc(100vh-3.2rem)] overflow-hidden rounded-3xl border-white/70 p-0">
      <div className="grid h-full md:grid-cols-[320px_1fr]">
        <aside className={`border-r border-white/60 bg-white/35 p-4 ${currentChat?.uid ? "hidden md:block" : "block"}`}>
          <h3 className="mb-3 text-lg font-bold">Chats</h3>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats" />
          <div className="mt-4 space-y-2 overflow-y-auto max-h-[calc(100vh-12rem)] pr-1">
            {filteredFriends.map((friend) => (
              <button
                key={friend.uid}
                className={`lift-card flex w-full items-center gap-3 rounded-xl border border-transparent p-3 text-left transition ${
                  currentChat?.uid === friend.uid ? "frost-card border-sky-200/70" : "hover:bg-white/65"
                }`}
                onClick={() => dispatch(setChatTarget(friend))}
                type="button"
              >
                <img
                  src={getAvatarSrc(friend.photo, friend.name)}
                  alt={friend.name}
                  className="h-12 w-12 rounded-full object-cover"
                  onError={(event) => {
                    event.currentTarget.src = getLetterAvatarDataUri(friend.name);
                  }}
                />
                <div>
                  <p className="font-semibold text-slate-800">{friend.name}</p>
                  <p className="text-xs text-slate-500">Tap to continue chat</p>
                </div>
              </button>
            ))}
            {filteredFriends.length === 0 && <p className="text-sm text-slate-500">No conversations yet.</p>}
          </div>
        </aside>

        <section className={`flex h-full flex-col ${currentChat?.uid ? "block" : "hidden md:flex"}`}>
          <div className="flex items-center justify-between border-b border-white/65 bg-white/40 p-4 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <button className="md:hidden" onClick={() => dispatch(setChatTarget(null))} type="button">
                <ArrowLeft size={18} />
              </button>
              <img
                src={getAvatarSrc(currentChat?.photo, currentChat?.name)}
                alt="profile"
                className="h-11 w-11 rounded-full object-cover"
                onError={(event) => {
                  event.currentTarget.src = getLetterAvatarDataUri(currentChat?.name);
                }}
              />
              <div>
                <h4 className="font-bold">{currentChat?.name || "Select a friend"}</h4>
                <p className="text-xs text-slate-500">{currentChat?.isGroup ? "Group chat" : "Active now"}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button size="icon" variant="ghost" onClick={() => startCall("audio")}><Phone size={17} /></Button>
              <Button size="icon" variant="ghost" onClick={() => startCall("video")}><Video size={17} /></Button>
            </div>
          </div>

          <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {!currentChat?.name && (
              <div className="flex h-full items-center justify-center text-center text-slate-500">
                Select a friend from the left to start messaging.
              </div>
            )}

            {currentChat?.name &&
              messages.map((item) => {
                const mine = currentLogin?.uid === item.messagesenderId;
                return (
                  <MotionDiv
                    key={item.id}
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="max-w-[75%]">
                      <div
                        className={`rounded-2xl px-4 py-2 text-sm ${
                          mine ? "bg-sky-600 text-white shadow-lg shadow-sky-500/20" : "frost-card text-slate-800"
                        }`}
                      >
                        {item.messageType === "image" && item.imageUrl ? (
                          <img src={item.imageUrl} alt="media" className="max-h-56 rounded-xl" />
                        ) : (
                          item.message
                        )}
                      </div>
                      <p className={`mt-1 text-xs text-slate-400 ${mine ? "text-right" : "text-left"}`}>
                        {formatTime(item.timestamp)}
                      </p>
                    </div>
                  </MotionDiv>
                );
              })}
          </div>

          {currentChat?.name && (
            <div className="flex items-center gap-2 border-t border-white/65 bg-white/44 p-3 backdrop-blur-md">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type a message"
              />
              <Button size="icon" variant="secondary" onClick={handleSendImage}><ImagePlus size={18} /></Button>
              <Button size="icon" onClick={handleSend}><Send size={18} /></Button>
            </div>
          )}
        </section>
      </div>
    </Card>
    </MotionDiv>
  );
}
