import { useEffect, useRef, useState } from "react";

function App() {

  const [messages, setMessages] = useState<any[]>([]);
  const [username, setUsername] = useState("");
  const [myUsername, setMyUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [connected, setConnected] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [error, setError] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // WebSocket connection
  useEffect(() => {

    const ws = new WebSocket("https://room-based-chat-backend-1.onrender.com");

    ws.onopen = () => {
      setSocketReady(true);
    };

    ws.onmessage = (event) => {

      const data = JSON.parse(event.data);

      if (data.type === "error") {
        setError(data.message);
        return;
      }

      if (data.type === "room_created") {
        setRoomId(data.roomId);
        setConnected(true);
      }

      if (data.type === "joined") {
        setConnected(true);
      }

      if (data.type === "chat_history") {
        setMessages(data.messages);
      }

      if (data.type === "chat") {
        setMessages((prev) => [...prev, data]);
      }

    };

    wsRef.current = ws;

    return () => ws.close();

  }, []);

  // Scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Refresh alert
  useEffect(() => {

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Refreshing will leave the chat room.";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };

  }, []);

  function createRoom() {

    if (!username) {
      setError("Enter username");
      return;
    }

    setMyUsername(username);

    wsRef.current?.send(JSON.stringify({
      type: "create_room",
      payload: { username }
    }));

  }

  function joinRoom() {

    if (!username || !roomId) {
      setError("Enter username and room code");
      return;
    }

    setMyUsername(username);

    wsRef.current?.send(JSON.stringify({
      type: "join_room",
      payload: {
        username,
        roomId
      }
    }));

  }

  function sendMessage() {

    const message = inputRef.current?.value?.trim();

    if (!message) return;

    wsRef.current?.send(JSON.stringify({
      type: "chat",
      payload: { message }
    }));

    if (inputRef.current) inputRef.current.value = "";

  }

  // Join screen
  if (!connected) {

    return (

      <div className="h-screen flex items-center justify-center bg-black text-white font-mono">

        <div className="bg-zinc-900 p-8 rounded-lg w-full max-w-md space-y-4">

          <h1 className="text-xl text-center">
            Chat Room
          </h1>

          {error && (
            <div className="bg-red-500 text-white p-2 text-center rounded">
              {error}
            </div>
          )}

          <input
            placeholder="Enter username"
            className="w-full p-3 rounded bg-zinc-800 outline-none"
            onChange={(e) => setUsername(e.target.value)}
          />

          <input
            placeholder="Room code"
            className="w-full p-3 rounded bg-zinc-800 outline-none"
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
          />

          <div className="flex gap-3">

            <button
              disabled={!socketReady}
              onClick={createRoom}
              className="flex-1 bg-purple-600 p-3 rounded hover:bg-purple-700"
            >
              Create
            </button>

            <button
              disabled={!socketReady}
              onClick={joinRoom}
              className="flex-1 bg-green-600 p-3 rounded hover:bg-green-700"
            >
              Join
            </button>

          </div>

        </div>

      </div>

    );
  }

  // Chat screen
  return (

    <div className="h-screen flex flex-col bg-black text-white font-mono">

      {/* Header */}

      <div className="p-4 bg-zinc-900 flex justify-between">

        <span>Room: {roomId}</span>

        <span>{myUsername}</span>

      </div>

      {error && (
        <div className="bg-red-500 text-center p-2">
          {error}
        </div>
      )}

      {/* Messages */}

      <div className="flex-1 overflow-y-auto p-6 space-y-4">

        {messages.map((msg, i) => {

          const isMe = msg.username === myUsername;
          const firstLetter = msg.username.charAt(0).toUpperCase();

          return (

            <div
              key={i}
              className={`flex ${isMe ? "justify-end" : "justify-start"}`}
            >

              <div className="flex items-end gap-2 max-w-md">

                {!isMe && (
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-sm">
                    {firstLetter}
                  </div>
                )}

                <div
                  className={`px-4 py-2 rounded-xl break-words ${
                    isMe ? "bg-purple-600" : "bg-zinc-700"
                  }`}
                >
                  {msg.message}
                </div>

                {isMe && (
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-sm">
                    {firstLetter}
                  </div>
                )}

              </div>

            </div>

          );

        })}

        <div ref={bottomRef}></div>

      </div>

      {/* Input */}

      <div className="p-4 bg-zinc-900 flex gap-3">

        <input
          ref={inputRef}
          placeholder="Type a message..."
          className="flex-1 p-3 rounded bg-zinc-800 outline-none"
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
        />

        <button
          onClick={sendMessage}
          className="bg-purple-600 px-6 rounded hover:bg-purple-700"
        >
          Send
        </button>

      </div>

    </div>

  );

}


export default App;
