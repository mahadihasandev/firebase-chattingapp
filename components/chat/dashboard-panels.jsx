"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { onValue, push, ref, remove, set } from "firebase/database";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { getAvatarSrc, getLetterAvatarDataUri } from "@/lib/avatar";
import { setChatTarget } from "@/store/slices/chatSlice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function ProfileRow({ title, subtitle, actionText, actionVariant = "default", onAction, disabled }) {
  const MotionDiv = motion.div;

  return (
    <MotionDiv
      className="frost-card lift-card flex items-center justify-between gap-3 rounded-xl p-3"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      <div className="flex items-center gap-3">
        <img
          src={getAvatarSrc(subtitle?.photo, title)}
          className="h-12 w-12 rounded-full object-cover"
          alt={title}
          onError={(event) => {
            event.currentTarget.src = getLetterAvatarDataUri(title);
          }}
        />
        <div>
          <h4 className="font-semibold text-slate-900">{title}</h4>
          <p className="text-xs text-slate-500">{subtitle?.text || "Available to chat"}</p>
        </div>
      </div>
      <Button variant={actionVariant} size="sm" onClick={onAction} disabled={disabled}>
        {actionText}
      </Button>
    </MotionDiv>
  );
}

export function DashboardPanels() {
  const user = useSelector((state) => state.activeUser.value);
  const dispatch = useDispatch();
  const router = useRouter();

  const [users, setUsers] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [friendList, setFriendList] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);

  const [groupOpen, setGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupTag, setGroupTag] = useState("");
  const [search, setSearch] = useState("");
  const MotionDiv = motion.div;

  useEffect(() => {
    if (!user?.uid) return undefined;

    const usersRef = ref(db, "users/");
    const unsub = onValue(usersRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        if (item.key !== user.uid) {
          arr.push({ ...item.val(), id: item.key });
        }
      });
      setUsers(arr);
    });

    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    const reqRef = ref(db, "friendRequest/");
    const unsub = onValue(reqRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        arr.push({ ...item.val(), id: item.key });
      });
      setFriendRequests(arr);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const listRef = ref(db, "friendList/");
    const unsub = onValue(listRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        const value = item.val();
        if (value.receiverId === user?.uid || value.senderId === user?.uid) {
          arr.push({ ...value, key: item.key });
        }
      });
      setFriendList(arr);
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    const blockRef = ref(db, "block/");
    const unsub = onValue(blockRef, (snapshot) => {
      const arr = [];
      snapshot.forEach((item) => {
        arr.push({ ...item.val(), id: item.key });
      });
      setBlocks(arr);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const groupRef = ref(db, "Mygroup/");
    const unsub = onValue(groupRef, (snapshot) => {
      const joinable = [];
      const mine = [];
      snapshot.forEach((item) => {
        const value = item.val();
        const row = { ...value, key: item.key };
        if (value.adminId === user?.uid) {
          mine.push(row);
        } else {
          joinable.push(row);
        }
      });
      setAllGroups(joinable);
      setMyGroups(mine);
    });
    return () => unsub();
  }, [user?.uid]);

  const requestConcat = useMemo(
    () => friendRequests.map((item) => `${item.receiverId}${item.senderId}`),
    [friendRequests],
  );

  const friendConcat = useMemo(
    () => friendList.map((item) => `${item.receiverId}${item.senderId}`),
    [friendList],
  );

  const blockConcat = useMemo(
    () => blocks.map((item) => `${item.blockbyid}${item.blockid}`),
    [blocks],
  );

  const visibleUsers = useMemo(() => {
    if (!search.trim()) return users;
    return users.filter((item) => item.username?.toLowerCase().includes(search.toLowerCase()));
  }, [search, users]);

  const addFriendRequest = async (item) => {
    await set(push(ref(db, "friendRequest/")), {
      receiverId: item.id,
      receiverName: item.username,
      senderId: user.uid,
      senderName: user.displayName,
      photo: user.photoURL,
    });
  };

  const acceptRequest = async (item) => {
    await set(push(ref(db, "friendList/")), { ...item });
    await remove(ref(db, `friendRequest/${item.id}`));
  };

  const blockFriend = async (item) => {
    if (user.uid === item.senderId) {
      await set(push(ref(db, "block/")), {
        blockName: item.receiverName,
        blockid: item.receiverId,
        blockbyName: item.senderName,
        blockbyid: item.senderId,
      });
    } else {
      await set(push(ref(db, "block/")), {
        blockName: item.senderName,
        blockid: item.senderId,
        blockbyName: item.receiverName,
        blockbyid: item.receiverId,
      });
    }
    await remove(ref(db, `friendList/${item.key}`));
  };

  const unblockUser = async (item) => {
    await set(push(ref(db, "friendList/")), {
      receiverId: user.uid,
      receiverName: user.displayName,
      senderId: item.blockid,
      senderName: item.blockName,
      photo: user.photoURL,
    });
    await remove(ref(db, `block/${item.id}`));
  };

  const openChat = (payload) => {
    dispatch(setChatTarget(payload));
    router.push("/chat/messages");
  };

  const createGroup = async () => {
    if (!groupName || !groupTag) {
      toast.error("Group name and tag are required");
      return;
    }

    await set(push(ref(db, "Mygroup/")), {
      adminName: user.displayName,
      adminId: user.uid,
      groupName,
      groupTag,
    });

    setGroupOpen(false);
    setGroupName("");
    setGroupTag("");
    toast.success("Group created");
  };

  const userActionMeta = (item) => {
    if (blockConcat.includes(`${user.uid}${item.id}`)) {
      const blockedItem = blocks.find((b) => b.blockid === item.id && b.blockbyid === user.uid);
      return {
        text: "Unblock",
        fn: blockedItem ? () => unblockUser(blockedItem) : null,
        disabled: !blockedItem,
      };
    }
    if (blockConcat.includes(`${item.id}${user.uid}`)) {
      return { text: "Blocked", fn: null, disabled: true };
    }
    if (friendConcat.includes(`${item.id}${user.uid}`) || friendConcat.includes(`${user.uid}${item.id}`)) {
      return { text: "Friend", fn: null, disabled: true };
    }
    if (requestConcat.includes(`${item.id}${user.uid}`) || requestConcat.includes(`${user.uid}${item.id}`)) {
      return { text: "Pending", fn: null, disabled: true };
    }
    return { text: "Add Friend", fn: () => addFriendRequest(item), disabled: false };
  };

  return (
    <MotionDiv
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
    >
    <Card className="glass-panel rounded-3xl border-white/65">
      <CardHeader>
        <CardTitle>Discover and Connect</CardTitle>
        <CardDescription>Manage users, friends, groups, and blocks from one modern dashboard.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="users">
          <TabsList>
            <TabsTrigger value="users">User List</TabsTrigger>
            <TabsTrigger value="requests">Friend Request</TabsTrigger>
            <TabsTrigger value="friends">Friend List</TabsTrigger>
            <TabsTrigger value="groups">Group List</TabsTrigger>
            <TabsTrigger value="mygroups">My Groups</TabsTrigger>
            <TabsTrigger value="blocked">Blocked</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-3">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users..." />
            <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {visibleUsers.map((item) => {
                const action = userActionMeta(item);
                return (
                  <ProfileRow
                    key={item.id}
                    title={item.username}
                    subtitle={{ text: item.email, photo: item.photo }}
                    actionText={action.text}
                    disabled={action.disabled}
                    onAction={action.fn || undefined}
                  />
                );
              })}
              {visibleUsers.length === 0 && <p className="text-sm text-slate-500">No users found.</p>}
            </div>
          </TabsContent>

          <TabsContent value="requests" className="space-y-2">
            <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {friendRequests
                .filter((item) => item.receiverId === user.uid)
                .map((item) => (
                  <ProfileRow
                    key={item.id}
                    title={item.senderName}
                    subtitle={{ text: "Wants to connect", photo: item.photo }}
                    actionText="Accept"
                    onAction={() => acceptRequest(item)}
                  />
                ))}
            </div>
          </TabsContent>

          <TabsContent value="friends" className="space-y-2">
            <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {friendList.map((item) => {
                const isReceiver = user.uid === item.receiverId;
                const payload = {
                  name: isReceiver ? item.senderName : item.receiverName,
                  uid: isReceiver ? item.senderId : item.receiverId,
                  photo: getAvatarSrc(item.photo, isReceiver ? item.senderName : item.receiverName),
                };
                return (
                  <div key={item.key} className="frost-card lift-card flex items-center gap-2 rounded-xl p-3">
                    <button className="flex flex-1 items-center gap-3 text-left" onClick={() => openChat(payload)} type="button">
                      <img
                        src={payload.photo}
                        className="h-12 w-12 rounded-full object-cover"
                        alt={payload.name}
                        onError={(event) => {
                          event.currentTarget.src = getLetterAvatarDataUri(payload.name);
                        }}
                      />
                      <div>
                        <h4 className="font-semibold">{payload.name}</h4>
                        <p className="text-xs text-slate-500">Tap to chat</p>
                      </div>
                    </button>
                    <Button variant="danger" size="sm" onClick={() => blockFriend(item)}>Block</Button>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="groups" className="space-y-2">
            <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {allGroups.map((item) => (
                <div key={item.key} className="frost-card lift-card flex items-center justify-between rounded-xl p-3">
                  <div>
                    <h4 className="font-semibold">{item.groupName}</h4>
                    <p className="text-xs text-slate-500">Admin: {item.adminName}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() =>
                      openChat({
                        name: item.groupName,
                        uid: item.adminId,
                        photo: getLetterAvatarDataUri(item.groupName),
                        isGroup: true,
                        groupName: item.groupName,
                        adminName: item.adminName,
                      })
                    }
                  >
                    Open
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="mygroups" className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setGroupOpen(true)}>Create Group</Button>
            </div>
            <div className="max-h-[48vh] space-y-2 overflow-y-auto pr-1">
              {myGroups.map((item) => (
                <div key={item.key} className="frost-card lift-card flex items-center justify-between rounded-xl p-3">
                  <div>
                    <h4 className="font-semibold">{item.groupName}</h4>
                    <p className="text-xs text-slate-500">Tag: {item.groupTag}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() =>
                      openChat({
                        name: item.groupName,
                        uid: item.adminId,
                        photo: getLetterAvatarDataUri(item.groupName),
                        isGroup: true,
                        groupName: item.groupName,
                        adminName: item.adminName,
                      })
                    }
                  >
                    Open
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="blocked" className="space-y-2">
            <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {blocks
                .filter((item) => item.blockbyid === user.uid || item.blockid === user.uid)
                .map((item) => {
                  const iBlocked = item.blockbyid === user.uid;
                  return (
                    <ProfileRow
                      key={item.id}
                      title={iBlocked ? item.blockName : item.blockbyName}
                      subtitle={{ text: iBlocked ? "Blocked by you" : "You are blocked", photo: getLetterAvatarDataUri(iBlocked ? item.blockName : item.blockbyName) }}
                      actionText={iBlocked ? "Unblock" : "Blocked"}
                      disabled={!iBlocked}
                      onAction={iBlocked ? () => unblockUser(item) : undefined}
                    />
                  );
                })}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>

      <Dialog open={groupOpen} onOpenChange={setGroupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Group</DialogTitle>
            <DialogDescription>Use your existing Firebase group logic with a cleaner modal flow.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Group name" />
            <Input value={groupTag} onChange={(e) => setGroupTag(e.target.value)} placeholder="Group tag" />
            <Button className="w-full" onClick={createGroup}>Create</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
    </MotionDiv>
  );
}
