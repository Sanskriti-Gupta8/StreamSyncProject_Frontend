import { useState } from "react";
import { socket } from "../socket/socket";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import "./style/Home.css";

export default function Home() {
  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [mode, setMode] = useState("");

  const navigate = useNavigate();


  const createRoom = () => {
    if (!nickname) {
      return alert("Please enter nickname");
    }

    socket.emit("create-room", { nickname }, (data) => {
      if (data.success) {
        navigate(`/room/${data.roomId}?name=${nickname}`);
      } else {
        alert("Failed to create room");
      }
    });
  };


  const joinRoom = () => {
    if (!nickname || !roomCode) {
      return alert("Please fill all fields");
    }

    navigate(`/room/${roomCode}?name=${nickname}`);
  };

  return (
    <div className="home">
      <div className="bgGlow purple"></div>
      <div className="bgGlow pink"></div>

      <AnimatePresence mode="wait">
        {!mode ? (
          <motion.div
            className="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <h1>StreamSync</h1>

            <p>
              Watch videos together in real-time with synchronized playback.
            </p>

            <div className="cardContainer">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="card"
                onClick={() => setMode("create")}
              >
                <h2>Create Room</h2>

                <p>Start your own watch party and control the stream.</p>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.05 }}
                className="card"
                onClick={() => setMode("join")}
              >
                <h2>Join Room</h2>

                <p>Join your friends using a room ID.</p>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            className="formCard"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <button className="backBtn" onClick={() => setMode("")}>
              ← Back
            </button>

            <h2>
              {mode === "create" ? "Create Stream Room" : "Join Stream Room"}
            </h2>

            <input
              type="text"
              placeholder="Enter nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />

            {mode === "join" && (
              <input
                type="text"
                placeholder="Enter room ID"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
              />
            )}

            <button
              className="actionBtn"
              onClick={mode === "create" ? createRoom : joinRoom}
            >
              {mode === "create" ? "Create Room" : "Join Room"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}