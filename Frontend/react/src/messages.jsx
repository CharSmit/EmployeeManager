import { useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import TopMenu from "./topMenu";
import socket from "./socket";

const Messages = () => {
  const { instance, accounts } = useMsal();
  const account = instance.getActiveAccount() || accounts[0];
  const entraId = account?.idTokenClaims?.oid;

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [users, setUsers] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [chatName, setChatName] = useState("");
  const [search, setSearch] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    fetch("http://localhost:5001/api/users")
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        const found = Array.isArray(data) ? data.find(u => u.entraId === entraId) : null;
        setCurrentUser(found || null);
      })
      .catch(console.error);
  }, [entraId]);

  useEffect(() => {
    if (!entraId) return;
    fetch(`http://localhost:5001/api/chat/${entraId}`)
      .then(res => res.json())
      .then(data => setChats(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setLoadingChats(false));
  }, [entraId]);

  useEffect(() => {
    if (!activeChat) return;
    fetch(`http://localhost:5001/api/messages/${activeChat._id}`)
      .then(res => res.json())
      .then(data => setMessages(Array.isArray(data) ? data : []))
      .catch(console.error);
  }, [activeChat]);

  useEffect(() => {
    if (!activeChat?._id) return;
    socket.emit("joinChatRoom", activeChat._id);
  }, [activeChat]);

  useEffect(() => {
    const handler = (msg) => {
      setMessages(prev => {
        if (prev.some(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    };
    const deleteHandler = ({ messageId }) => {
      setMessages(prev => prev.filter(m => m._id !== messageId));
    };
    socket.on("newMessage", handler);
    socket.on("messageDeleted", deleteHandler);
    return () => {
      socket.off("newMessage", handler);
      socket.off("messageDeleted", deleteHandler);
    };
  }, []);

  const sendMessage = async () => {
    if (!messageText.trim() || !activeChat || !entraId) return;
    await fetch("http://localhost:5001/api/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatId: activeChat._id,
        senderEntraId: entraId,
        text: messageText,
      }),
    });
    setMessageText("");
  };

  const deleteMessage = async (messageId) => {
    await fetch(`http://localhost:5001/api/message/${messageId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entraId })
    });
  };

  const toggleUser = (id) => {
    setSelectedUsers(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const createChat = async () => {
    if (!chatName.trim()) return;
    const members = Array.from(new Set([entraId, ...selectedUsers]));
    await fetch("http://localhost:5001/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatName, entraIds: members }),
    });
    setShowNewChat(false);
    setChatName("");
    setSelectedUsers([]);
    setSearch("");
    const res = await fetch(`http://localhost:5001/api/chat/${entraId}`);
    setChats(await res.json());
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleString("en-GB", {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
    });

  const getInitials = (name) => name ? name[0].toUpperCase() : "?";

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#f7f8fa" }}>
      <TopMenu />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        <div style={{
          width: "280px", background: "#fff", borderRight: "1px solid #e8eaed",
          display: "flex", flexDirection: "column", flexShrink: 0
        }}>
          <div style={{ padding: "1rem", borderBottom: "1px solid #e8eaed" }}>
            <button
              onClick={() => setShowNewChat(true)}
              style={{
                width: "100%", padding: "10px", borderRadius: "8px",
                background: "#2563eb", color: "#fff", border: "none",
                fontWeight: "600", fontSize: "14px", cursor: "pointer"
              }}
            >
              + New Chat
            </button>
          </div>
          <div style={{ padding: "0.75rem 1rem 0.5rem" }}>
            <span style={{ fontSize: "11px", fontWeight: "600", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Chats
            </span>
          </div>
          <div style={{ overflowY: "auto", flex: 1, padding: "0 0.5rem" }}>
            {loadingChats && <p style={{ padding: "0.5rem", fontSize: "13px", color: "#9ca3af" }}>Loading…</p>}
            {chats.filter(c => c._id).map(chat => (
              <div
                key={chat._id}
                onClick={() => setActiveChat(chat)}
                style={{
                  padding: "10px 12px", borderRadius: "8px", cursor: "pointer",
                  marginBottom: "2px", display: "flex", alignItems: "center", gap: "10px",
                  background: activeChat?._id === chat._id ? "#eff6ff" : "transparent",
                  transition: "background 0.1s"
                }}
              >
                <div style={{
                  width: "36px", height: "36px", borderRadius: "50%", flexShrink: 0,
                  background: activeChat?._id === chat._id ? "#2563eb" : "#e5e7eb",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "13px", fontWeight: "600",
                  color: activeChat?._id === chat._id ? "#fff" : "#6b7280"
                }}>
                  {getInitials(chat.chatName)}
                </div>
                <span style={{
                  fontSize: "14px", fontWeight: activeChat?._id === chat._id ? "600" : "500",
                  color: activeChat?._id === chat._id ? "#2563eb" : "#111827",
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
                }}>
                  {chat.chatName}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {!activeChat ? (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "14px" }}>
              Select a chat to start messaging
            </div>
          ) : (
            <>
              <div style={{
                padding: "1rem 1.25rem", borderBottom: "1px solid #e8eaed",
                background: "#fff", display: "flex", alignItems: "center", gap: "10px"
              }}>
                <div style={{
                  width: "36px", height: "36px", borderRadius: "50%",
                  background: "#2563eb", display: "flex", alignItems: "center",
                  justifyContent: "center", fontSize: "13px", fontWeight: "600", color: "#fff"
                }}>
                  {getInitials(activeChat.chatName)}
                </div>
                <span style={{ fontWeight: "600", fontSize: "15px", color: "#111827" }}>
                  {activeChat.chatName}
                </span>
              </div>

              <div style={{ flex: 1, padding: "1.25rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "4px" }}>
                {messages.map(msg => {
                  const isMe = String(msg.senderId?._id) === String(currentUser?._id);
                  return (
                    <div
                      key={msg._id}
                      style={{
                        display: "flex", flexDirection: "column",
                        alignItems: isMe ? "flex-end" : "flex-start",
                        marginBottom: "8px"
                      }}
                    >
                      <div style={{ fontSize: "11px", color: "#9ca3af", marginBottom: "3px" }}>
                        {msg.senderId?.firstName || "User"} · {formatDate(msg.sentAt)}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        {isMe && (
                          <button
                            onClick={() => deleteMessage(msg._id)}
                            style={{
                              background: "none", border: "none", cursor: "pointer",
                              fontSize: "11px", color: "#9ca3af", padding: "2px 6px",
                              borderRadius: "4px", opacity: 0.7
                            }}
                            title="Delete message"
                          >
                            ✕
                          </button>
                        )}
                        <div style={{
                          background: isMe ? "#2563eb" : "#fff",
                          color: isMe ? "#fff" : "#111827",
                          border: isMe ? "none" : "1px solid #e8eaed",
                          borderRadius: isMe ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                          padding: "10px 14px",
                          maxWidth: "60%",
                          fontSize: "14px",
                          lineHeight: "1.5",
                          boxShadow: isMe ? "none" : "0 1px 2px rgba(0,0,0,0.05)"
                        }}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{
                display: "flex", alignItems: "center", gap: "10px",
                padding: "1rem 1.25rem", borderTop: "1px solid #e8eaed", background: "#fff"
              }}>
                <input
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && sendMessage()}
                  placeholder="Type a message..."
                  style={{
                    flex: 1, padding: "10px 14px", borderRadius: "24px",
                    border: "1px solid #e8eaed", fontSize: "14px",
                    background: "#f7f8fa", outline: "none"
                  }}
                />
                <button
                  onClick={sendMessage}
                  style={{
                    padding: "10px 20px", borderRadius: "24px",
                    background: "#2563eb", color: "#fff", border: "none",
                    fontWeight: "600", fontSize: "14px", cursor: "pointer",
                    flexShrink: 0
                  }}
                >
                  Send
                </button>
              </div>
            </>
          )}
        </div>

      </div>

      {showNewChat && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
          display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999
        }}>
          <div style={{
            background: "#fff", width: "400px", borderRadius: "16px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)", overflow: "hidden"
          }}>
            <div style={{
              padding: "1.25rem 1.5rem", borderBottom: "1px solid #e8eaed",
              display: "flex", justifyContent: "space-between", alignItems: "center"
            }}>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "600", color: "#111827" }}>New Chat</h3>
              <button
                onClick={() => setShowNewChat(false)}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  fontSize: "18px", color: "#9ca3af", padding: "0"
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: "1.25rem 1.5rem", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", display: "block", marginBottom: "6px" }}>
                  Chat name
                </label>
                <input
                  placeholder="Enter chat name..."
                  value={chatName}
                  onChange={e => setChatName(e.target.value)}
                  style={{
                    width: "100%", padding: "10px 12px", borderRadius: "8px",
                    border: "1px solid #e8eaed", fontSize: "14px", outline: "none"
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: "600", color: "#6b7280", display: "block", marginBottom: "6px" }}>
                  Add members
                </label>
                <input
                  placeholder="Search users..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{
                    width: "100%", padding: "10px 12px", borderRadius: "8px",
                    border: "1px solid #e8eaed", fontSize: "14px", outline: "none",
                    marginBottom: "8px"
                  }}
                />
                <div style={{
                  maxHeight: "200px", overflowY: "auto", border: "1px solid #e8eaed",
                  borderRadius: "8px", padding: "6px"
                }}>
                  {users
                    .filter(u =>
                      u.entraId &&
                      u.entraId !== entraId &&
                      `${u.firstName} ${u.surname}`.toLowerCase().includes(search.toLowerCase())
                    )
                    .map(u => (
                      <label
                        key={u.entraId}
                        style={{
                          display: "flex", alignItems: "center", gap: "10px",
                          padding: "8px 10px", borderRadius: "6px", cursor: "pointer",
                          background: selectedUsers.includes(u.entraId) ? "#eff6ff" : "transparent"
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(u.entraId)}
                          onChange={() => toggleUser(u.entraId)}
                        />
                        <div style={{
                          width: "28px", height: "28px", borderRadius: "50%",
                          background: "#e5e7eb", display: "flex", alignItems: "center",
                          justifyContent: "center", fontSize: "11px", fontWeight: "600", color: "#6b7280"
                        }}>
                          {getInitials(u.firstName)}
                        </div>
                        <span style={{ fontSize: "14px", color: "#111827" }}>
                          {u.firstName} {u.surname}
                        </span>
                      </label>
                    ))}
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", paddingTop: "4px" }}>
                <button
                  onClick={createChat}
                  style={{
                    flex: 1, padding: "10px", borderRadius: "8px",
                    background: "#2563eb", color: "#fff", border: "none",
                    fontWeight: "600", fontSize: "14px", cursor: "pointer"
                  }}
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewChat(false)}
                  style={{
                    flex: 1, padding: "10px", borderRadius: "8px",
                    background: "#f3f4f6", color: "#374151", border: "none",
                    fontWeight: "600", fontSize: "14px", cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;