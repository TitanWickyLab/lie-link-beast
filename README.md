<div align="center">
  <h1>⚡ LIE LINK</h1>
  <p><strong>A Real-Time Multiplayer Voice & Deduction Party Game</strong></p>
  <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/Supabase-Realtime-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/WebRTC-PeerJS-FF3366?style=for-the-badge&logo=webrtc" alt="WebRTC" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind" />
</div>

<br />

## 📖 Project Background

**LIE LINK** was built to demonstrate the power of modern real-time web technologies. Inspired by popular social deduction games like *Spyfall* and *Chameleon*, LIE LINK brings friends together in a virtual room where they must use their wits, clues, and voices to uncover the hidden imposter.

The project solves the complexity of building real-time multiplayer states by leveraging **Supabase Postgres Changes** for instant game state synchronization, combined with **WebRTC (via PeerJS)** for zero-latency, decentralized peer-to-peer voice chat. All of this is wrapped in a highly responsive, mono-styled UI built with **Next.js App Router** and **Tailwind CSS**.

---

## 🎮 Game Mechanics flow

The game cycles through four main stages. Here is the visual representation of the game loop:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> LOBBY : Create/Join Room
    
    state "Game Cycle" as Game {
        LOBBY --> CLUE : Host Starts Game
        note right of CLUE
          Normal Players see a secret word (e.g. "KOTTU")
          The Imposter sees "???"
        end note
        
        CLUE --> VOTE : All Clues Submitted
        note right of VOTE
          Players discuss over Voice Chat
          and vote out the suspected Imposter
        end note
        
        VOTE --> REVEAL : Voting Concludes
        
        REVEAL --> CLUE : Start Next Round
    }
```

---

## 🏗️ System Architecture

LIE LINK uses a hybrid architecture. Game state (authoritative truth) is stored and synced via Supabase, while heavy audio streaming is handled directly between clients to save server bandwidth and eliminate latency.

```mermaid
graph TD
    subgraph Clients
        A[Player A Browser<br/>(Host)] 
        B[Player B Browser]
        C[Player C Browser]
    end

    subgraph Backend Services
        DB[(Supabase DB<br/>PostgreSQL)]
        RT((Supabase Realtime<br/>WebSockets))
        TURN((Google STUN<br/>Server))
    end

    %% WebRTC Connections (Voice)
    A <-->|WebRTC Audio Stream| B
    B <-->|WebRTC Audio Stream| C
    A <-->|WebRTC Audio Stream| C
    
    A -.->|ICE Candidates| TURN
    B -.->|ICE Candidates| TURN

    %% State Management
    A ==>|Updates State| DB
    DB -->|Triggers| RT
    RT ==>|Syncs UI State| A
    RT ==>|Syncs UI State| B
    RT ==>|Syncs UI State| C
    
    style DB fill:#3ECF8E,stroke:#249c69,stroke-width:2px,color:#000
    style RT fill:#3ECF8E,stroke:#249c69,stroke-width:2px,color:#000
    style TURN fill:#4285F4,stroke:#2b66c4,stroke-width:2px,color:#fff
```

---

## ✨ Key Features

- **P2P Voice Chat:** Decentralized audio communication using WebRTC (`peerjs`) means no central media server bottleneck.
- **Real-Time State Sync:** Instant UI updates across all clients using Supabase Realtime channels.
- **Dynamic Role Allocation:** Randomized Imposter assignment per round.
- **SMS Invites:** Built-in mobile `sms:` deep-linking to easily invite friends.
- **Persistent Leaderboard:** Tracks wins across sessions.
- **Modern UI:** "Brutalism-lite" monochromatic design with Lucide React icons.

---

## 🚀 Getting Started

Follow these steps to run the game locally.

### 1. Prerequisites
- Node.js (v18.17+)
- A [Supabase](https://supabase.com/) Account (Free Tier)

### 2. Setup Supabase Database
In your Supabase project Dashboard, open the **SQL Editor** and run:

```sql
-- Create rooms table
CREATE TABLE public.rooms (
  id TEXT PRIMARY KEY,
  game_state JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create leaderboard table
CREATE TABLE public.leaderboard (
  id BIGSERIAL PRIMARY KEY,
  room_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  wins INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Realtime for room state changes
ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;

-- Enable RLS and create public policies (for development)
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to rooms" ON public.rooms FOR SELECT USING (true);
CREATE POLICY "Allow public insert to rooms" ON public.rooms FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to rooms" ON public.rooms FOR UPDATE USING (true);

CREATE POLICY "Allow public read access to leaderboard" ON public.leaderboard FOR SELECT USING (true);
CREATE POLICY "Allow public insert to leaderboard" ON public.leaderboard FOR INSERT WITH CHECK (true);
```

### 3. Clone & Install Environment
Clone this project and install dependencies:
```bash
npm install
```

### 4. Configure Environment Variables
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Run the Application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser. Open a second browser window (or incognito mode) to simulate a second player joining via the generated Room Code.

---

## 📂 Project Structure

```text
LIE-LINK/
├── app/
│   ├── globals.css        # Tailwind & Base styling
│   ├── layout.tsx         # Next.js App Layout
│   └── page.tsx           # Core Game Logic & UI (BeastFinalFree component)
├── lib/
│   └── supabase.js        # Supabase Client Initialization
├── .env.local             # Secrets
├── package.json
└── tailwind.config.js
```

---

## 🔮 Future Enhancements
- **Custom Word Packs:** Allow users to create and share their own categories.
- **Imposter Sabotage:** Allow the imposter to mute the room for 5 seconds during voting.
- **Mobile App Wrapper:** Port to React Native / Capacitor for native App Store distribution.

<br/>
<div align="center">
  <i>Built with passion for real-time web experiences.</i>
</div>
