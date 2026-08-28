"use client";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import Peer from "peerjs";
import { Zap, Users, Mic, MicOff, Trophy, Share2, Phone, Skull } from "lucide-react";

const PACKS = {
  SriLanka: [
    { word: "KOTTU", category: "FOOD" },
    { word: "SIGIRIYA", category: "PLACE" },
    { word: "TUKTUK", category: "VEHICLE" }
  ],
};

export default function BeastFinalFree() {
  const [roomId, setRoomId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [phone, setPhone] = useState("");
  const [game, setGame] = useState<any>(null);
  const [myId, setMyId] = useState<any>(null);
  const [view, setView] = useState("JOIN");
  const [myClue, setMyClue] = useState("");
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [muted, setMuted] = useState(false);
  const [voicePeers, setVoicePeers] = useState<string[]>([]);
  const peerRef = useRef<any>(null);
  const localStreamRef = useRef<any>(null);

  useEffect(() => {
    const j = new URLSearchParams(window.location.search).get("join");
    if (j) setRoomId(j.toUpperCase());
    setPlayerName(localStorage.getItem("lie-name") || "");
  }, []);

  useEffect(() => {
    if (!roomId) return;
    const ch = supabase
      .channel(`room-${roomId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
        (p) => setGame(p.new.game_state)
      )
      .subscribe();

    supabase
      .from("rooms")
      .select("game_state")
      .eq("id", roomId)
      .single()
      .then(({ data }) => data && setGame(data.game_state));

    supabase
      .from("leaderboard")
      .select("*")
      .eq("room_id", roomId)
      .order("wins", { ascending: false })
      .limit(10)
      .then(({ data }) => data && setLeaderboard(data));

    return () => {
      supabase.removeChannel(ch);
    };
  }, [roomId]);

  const updateGame = async (ns: any) => {
    setGame(ns);
    await supabase.from("rooms").update({ game_state: ns }).eq("id", roomId);
  };

  const initVoice = async (currentRoomId: string, myName: string) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    localStreamRef.current = stream;
    const peer = new Peer(`${currentRoomId}-${myName}-${Date.now()}`, {
      config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] }
    });
    peerRef.current = peer;
    peer.on("call", (call: any) => {
      call.answer(stream);
      call.on("stream", (rs: any) => addAudio(rs, call.peer));
    });
    const vc = supabase.channel(`voice-${currentRoomId}`);
    vc.on("presence", { event: "join" }, ({ newPresences }: any) => {
      newPresences.forEach((p: any) => {
        if (p.peerId === peer.id) return;
        const call = peer.call(p.peerId, stream);
        call.on("stream", (rs: any) => addAudio(rs, p.peerId));
      });
    }).subscribe();
    vc.track({ peerId: peer.id, name: myName });
  };

  const addAudio = (stream: any, id: string) => {
    if (document.getElementById(`audio-${id}`)) return;
    const audio = document.createElement("audio") as HTMLAudioElement;
    audio.id = `audio-${id}`;
    audio.srcObject = stream;
    audio.autoplay = true;
    document.body.appendChild(audio);
    setVoicePeers((prev) => [...prev.filter((p) => p !== id), id]);
  };

  useEffect(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t: any) => (t.enabled = !muted));
    }
  }, [muted]);

  const createRoom = async () => {
    if (!playerName) return alert("Enter name");
    localStorage.setItem("lie-name", playerName);
    const id = Math.random().toString(36).substring(2, 6).toUpperCase();
    const state = {
      stage: "LOBBY",
      secret: PACKS.SriLanka[0],
      pack: "SriLanka",
      players: [{ id: Date.now(), name: playerName, clue: "", vote: null, isImposter: false, isHost: true }]
    };
    await supabase.from("rooms").insert({ id, game_state: state });
    setRoomId(id);
    setMyId(state.players[0].id);
    setView("GAME");
    initVoice(id, playerName);
  };

  const joinRoom = async () => {
    if (!playerName) return alert("Enter name");
    localStorage.setItem("lie-name", playerName);
    const { data } = await supabase.from("rooms").select("game_state").eq("id", roomId).single();
    if (!data) return alert("Room not found");
    const np = { id: Date.now(), name: playerName, clue: "", vote: null, isImposter: false };
    const ns = { ...data.game_state, players: [...data.game_state.players, np] };
    await supabase.from("rooms").update({ game_state: ns }).eq("id", roomId);
    setMyId(np.id);
    setGame(ns);
    setView("GAME");
    initVoice(roomId, playerName);
  };

  const startGame = async () => {
    const secret = PACKS.SriLanka[Math.floor(Math.random() * PACKS.SriLanka.length)];
    const rand = Math.floor(Math.random() * game.players.length);
    const nPlayers = game.players.map((p: any, i: number) => ({
      ...p,
      isImposter: i === rand,
      clue: "",
      vote: null
    }));
    await updateGame({ ...game, stage: "CLUE", secret, players: nPlayers });
  };

  const submitClue = async () => {
    if (!myClue) return;
    const nPlayers = game.players.map((p: any) => (p.id === myId ? { ...p, clue: myClue.toUpperCase() } : p));
    await updateGame({
      ...game,
      players: nPlayers,
      stage: nPlayers.every((p: any) => p.clue) ? "VOTE" : "CLUE"
    });
    setMyClue("");
  };

  const vote = async (targetId: any) => {
    const nPlayers = game.players.map((p: any) => (p.id === myId ? { ...p, vote: targetId } : p));
    await updateGame({ ...game, players: nPlayers });
  };

  const inviteSMS = () => {
    const link = `${window.location.origin}?join=${roomId}`;
    const msg = `Join my LIE LINK game! Code: ${roomId} Link: ${link}`;
    if (phone) window.open(`sms:${phone}?&body=${encodeURIComponent(msg)}`, "_blank");
    else {
      navigator.clipboard.writeText(msg);
      alert("Link copied: " + link);
    }
  };

  if (view === "JOIN")
    return (
      <div className="min-h-screen bg-black text-white grid place-items-center p-4 font-mono">
        <div className="w-full max-w-sm rounded bg-zinc-900 border border-zinc-800 p-8">
          <h1 className="text-3xl font-black">
            <Zap className="inline" /> LIE LINK
          </h1>
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="mt-6 w-full bg-black border border-zinc-700 rounded-xl p-4 font-bold"
            placeholder="Your name"
          />
          <div className="mt-3 flex gap-2">
            <input
              value={roomId}
              onChange={(e) => setRoomId(e.target.value.toUpperCase())}
              className="flex-1 bg-black border border-zinc-700 rounded-xl p-4 font-bold tracking-widest"
              placeholder="CODE"
            />
            <button onClick={joinRoom} className="px-6 bg-zinc-800 rounded-xl font-black">
              JOIN
            </button>
          </div>
          <button onClick={createRoom} className="mt-3 w-full py-4 bg-white text-black rounded-xl font-black">
            CREATE ROOM
          </button>
        </div>
      </div>
    );

  if (!game) return <div className="min-h-screen bg-black grid place-items-center text-white">Loading {roomId}...</div>;

  const me = game.players.find((p: any) => p.id === myId);

  return (
    <div className="min-h-screen bg-black text-white p-3 font-mono">
      <div className="max-w-4xl mx-auto space-y-3">
        <div className="flex justify-between p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
          <span className="font-black">ROOM {roomId}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setMuted(!muted)}
              className={`px-3 py-1 rounded-full flex gap-2 text-xs font-bold ${
                muted ? "bg-red-500" : "bg-emerald-500 text-black"
              }`}
            >
              {muted ? <MicOff size={14} /> : <Mic size={14} />}
              {voicePeers.length + 1} VOICE
            </button>
          </div>
        </div>
        <div className="rounded-2xl bg-white text-black p-4 flex gap-2">
          <Phone size={16} className="mt-3" />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+94..."
            className="flex-1 bg-zinc-100 rounded-xl p-3 font-bold text-sm"
          />
          <button onClick={inviteSMS} className="px-5 bg-black text-white rounded-xl font-black flex items-center gap-2 text-sm">
            <Share2 size={16} />
            SMS INVITE
          </button>
        </div>
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4">
          <h3 className="font-black flex gap-2 text-sm">
            <Trophy size={14} /> LEADERBOARD
          </h3>
          <div className="mt-2 flex gap-2 flex-wrap">
            {leaderboard.map((l: any) => (
              <span key={l.id} className="px-3 py-1 bg-black border border-zinc-700 rounded-full text-xs">
                {l.player_name}: {l.wins}W
              </span>
            ))}
          </div>
        </div>
        {game.stage === "LOBBY" && (
          <div className="rounded bg-white text-black p-8">
            <h2 className="text-4xl font-black">LOBBY</h2>
            {game.players.map((p: any) => (
              <div key={p.id} className="p-3 bg-zinc-100 rounded-xl mt-2 font-bold">
                {p.name} {p.id === myId && "(YOU)"}
              </div>
            ))}
            <button onClick={startGame} className="mt-6 w-full py-4 bg-black text-white rounded-xl font-black text-xl">
              START
            </button>
          </div>
        )}
        {game.stage === "CLUE" && (
          <div className="rounded bg-zinc-900 border border-zinc-800 p-8 text-center">
            <p className="text-xs text-zinc-500">{game.secret.category}</p>
            <h2 className="text-7xl font-black mt-2">{me?.isImposter ? "???" : game.secret.word}</h2>
            {!me?.clue ? (
              <div className="mt-6 flex gap-2 max-w-sm mx-auto">
                <input
                  value={myClue}
                  onChange={(e) => setMyClue(e.target.value)}
                  className="flex-1 bg-black border border-zinc-700 rounded-xl p-4 text-center font-black uppercase"
                />
                <button onClick={submitClue} className="px-6 bg-white text-black rounded-xl font-black">
                  SEND
                </button>
              </div>
            ) : (
              <p className="mt-6 text-emerald-400 font-bold">✓ Sent</p>
            )}
          </div>
        )}
        {game.stage === "VOTE" && (
          <div className="rounded bg-white text-black p-8">
            <h3 className="font-black text-2xl">VOTE IMPOSTER</h3>
            <div className="mt-4 grid gap-2">
              {game.players.map((p: any) => (
                <div key={p.id} className="p-4 bg-zinc-100 rounded-xl flex justify-between">
                  <span className="font-bold">
                    {p.name}: <span className="bg-black text-white px-2 py-1 rounded-full text-sm">{p.clue}</span>
                  </span>
                  {p.id !== myId && (
                    <button onClick={() => vote(p.id)} className="px-4 py-2 bg-black text-white rounded-full text-xs font-black">
                      VOTE
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {game.stage === "REVEAL" && (
          <div className="rounded bg-white text-black p-10 text-center">
            <Skull className="mx-auto" />
            <h2 className="text-4xl font-black mt-2">
              IMPOSTER WAS {game.players.find((p: any) => p.isImposter).name.toUpperCase()}
            </h2>
            <button onClick={startGame} className="mt-6 px-10 py-4 bg-black text-white rounded-full font-black">
              NEXT ROUND
            </button>
          </div>
        )}
      </div>
    </div>
  );
}