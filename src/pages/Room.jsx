import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "react-router-dom";
import { socket } from "../socket/socket";

import ReactPlayer from "react-player/lazy";

import {
    FaPlay,
    FaPause,
    FaStepForward,
    FaStepBackward,
    FaUsers,
    FaCrown,
    FaShareAlt,
    FaTimes,
} from "react-icons/fa";

import { motion } from "framer-motion";

import "./style/Room.css";

export default function Room() {
    const { id } = useParams();

    const location = useLocation();

    const playerRef = useRef(null);

    const initialized = useRef(false);

    const query = new URLSearchParams(location.search);

    const nickname = query.get("name") || "Anonymous";

    const [room, setRoom] = useState(null);

    const [copied, setCopied] = useState(false);

    useEffect(() => {

        const handleRoomData = (data) => {
            console.log("ROOM UPDATE:", data);

            setRoom({ ...data });
        };

        socket.emit(
            "join-room",
            {
                roomId: id,
                nickname,
            },
            (data) => {

                if (data?.error) {

                    alert(data.error);

                    window.location.href = "/";

                    return;
                }

                setRoom({ ...data.room });
            }
        );


        socket.on("room-data", handleRoomData);

        socket.on("kicked", () => {

            alert("You were removed from room");

            window.location.href = "/";
        });

        return () => {

            socket.off("room-data", handleRoomData);

            socket.off("kicked");
        };

    }, [id, nickname]);

    const isHost = socket.id === room?.host;

    const currentVideo =
        room?.playlist?.[room?.currentVideo];

    useEffect(() => {
        const handleSyncTime = (time) => {
            if (isHost) return;

            const current =
                playerRef.current?.getCurrentTime?.();

            if (current == null) return;

            const drift = Math.abs(current - time);

           
            if (drift > 1.5) {
                playerRef.current.seekTo(time, "seconds");
            }
        };

        const handleSeekVideo = (time) => {
            if (isHost) return;

            playerRef.current?.seekTo(time, "seconds");
        };

        socket.on("sync-time", handleSyncTime);

        socket.on("seek-video", handleSeekVideo);

        return () => {
            socket.off("sync-time", handleSyncTime);

            socket.off("seek-video", handleSeekVideo);
        };
    }, [isHost]);


    useEffect(() => {
        if (!isHost) return;

        const interval = setInterval(() => {
            const currentTime =
                playerRef.current?.getCurrentTime?.();

            if (currentTime == null) return;

            socket.emit("sync-time", {
                roomId: id,
                currentTime,
            });
        }, 2000);

        return () => clearInterval(interval);
    }, [isHost, id]);

    const sendAction = (type) => {
        if (!isHost) return;

        socket.emit("video-action", {
            roomId: id,
            action: { type },
        });
    };


    const transferHost = (socketId) => {
        socket.emit("transfer-host", {
            roomId: id,
            socketId,
        });
    };


    const kickUser = (targetSocketId) => {
        socket.emit("kick-user", {
            roomId: id,
            targetSocketId,
        });
    };


    const copyInviteLink = async () => {
        const getcode = window.location.href.split("/room/")[1];
        const codeData = getcode.split("?")[0];
        console.log(getcode);
        await navigator.clipboard.writeText(
            `${codeData}`
        );

        setCopied(true);

        setTimeout(() => {
            setCopied(false);
        }, 2000);
    };


    if (!room) {
        return (
            <div className="loadingScreen">
                <div className="loader"></div>

                <h1>Connecting Stream</h1>

                <p>
                    Preparing cinematic experience...
                </p>
            </div>
        );
    }

    console.log(currentVideo);
    return (
        <div className="roomPage">

            <div className="bgGlow purple"></div>

            <div className="bgGlow pink"></div>

            <header className="roomHeader">
                <div>
                    <h1>StreamSync</h1>

                    <p>
                        Premium Watch Party Experience
                    </p>
                </div>

                <div className="headerRight">
                    <button
                        className="shareBtn"
                        onClick={copyInviteLink}
                    >
                        <FaShareAlt />

                        {copied
                            ? "Copied"
                            : "Invite Friends"}
                    </button>

                    <div
                        className={
                            isHost
                                ? "hostBadge active"
                                : "hostBadge"
                        }
                    >
                        {isHost ? "HOST" : "VIEWER"}
                    </div>
                </div>
            </header>

            <div className="roomLayout">

                <div className="videoSection">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="videoCard"
                    >
                        <div className="liveBadge">
                            LIVE
                        </div>

                        <div className="viewerCount">
                            {room.users.length} Watching
                        </div>

                        <div className="playerWrapper">

                            <ReactPlayer
                                ref={playerRef}

                                url={currentVideo}

                                playing={room?.isPlaying}

                                controls={true}

                                width="100%"

                                height="100%"

                                className="reactPlayer"

                                config={{
                                    youtube: {
                                        playerVars: {
                                            autoplay: 1,
                                            modestbranding: 1,
                                            rel: 0,
                                            showinfo: 0,
                                        },
                                    },
                                }}

                                onReady={() => {
                                    console.log("VIDEO READY");
                                }}

                                onError={(e) => {
                                    console.log("PLAYER ERROR", e);
                                }}

                                onSeek={(seconds) => {

                                    if (!isHost) return;

                                    socket.emit("seek-video", {
                                        roomId: id,
                                        currentTime: seconds,
                                    });

                                }}
                            />

                        </div>
                    </motion.div>

                    {isHost && (
                        <div className="controlsCard">
                            <div>
                                <h2>
                                    Stream Controls
                                </h2>

                                <p>
                                    Manage synchronized
                                    playback.
                                </p>
                            </div>

                            <div className="controls">
                                <button
                                    onClick={() =>
                                        sendAction(
                                            "PREVIOUS"
                                        )
                                    }
                                >
                                    <FaStepBackward />
                                </button>

                                <button
                                    className="playBtn"
                                    onClick={() =>
                                        sendAction(
                                            room.isPlaying
                                                ? "PAUSE"
                                                : "PLAY"
                                        )
                                    }
                                >
                                    {room.isPlaying ? (
                                        <FaPause />
                                    ) : (
                                        <FaPlay />
                                    )}
                                </button>

                                <button
                                    onClick={() =>
                                        sendAction("NEXT")
                                    }
                                >
                                    <FaStepForward />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="sidebar">

                    <div className="roomInfo">
                        <h2>Room Details</h2>

                        <p>
                            Room ID:

                            <span>
                                {id.slice(0, 8)}...
                            </span>
                        </p>

                        <p>
                            Status:

                            <span className="online">
                                Online
                            </span>
                        </p>
                    </div>

                    <div className="participantsHeader">
                        <FaUsers />

                        <div>
                            <h2>Participants</h2>

                            <p>
                                {
                                    room.users.length
                                }{" "}
                                Active Users
                            </p>
                        </div>
                    </div>

                    <div className="participantsList">
                        {room.users.map((user) => {
                            const userIsHost =
                                user.socketId ===
                                room.host;

                            return (
                                <motion.div
                                    whileHover={{
                                        scale: 1.02,
                                    }}
                                    key={
                                        user.socketId
                                    }
                                    className="userCard"
                                >
                                    <div className="userLeft">
                                        <div
                                            className={
                                                userIsHost
                                                    ? "avatar hostAvatar"
                                                    : "avatar"
                                            }
                                        >
                                            {user.nickname
                                                .charAt(
                                                    0
                                                )
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <h3>
                                                {
                                                    user.nickname
                                                }
                                            </h3>

                                            {userIsHost && (
                                                <div className="hostLabel">
                                                    <FaCrown />

                                                    Host
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {isHost &&
                                        !userIsHost &&
                                        user.socketId !==
                                        socket.id && (
                                            <div
                                                style={{
                                                    display:
                                                        "flex",
                                                    gap: "10px",
                                                }}
                                            >
                                                <button
                                                    className="makeHostBtn"
                                                    onClick={() =>
                                                        transferHost(
                                                            user.socketId
                                                        )
                                                    }
                                                >
                                                    Make
                                                    Host
                                                </button>

                                                <button
                                                    className="kickBtn"
                                                    onClick={() =>
                                                        kickUser(
                                                            user.socketId
                                                        )
                                                    }
                                                >
                                                    <FaTimes />
                                                </button>
                                            </div>
                                        )}
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}