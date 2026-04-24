import { motion } from "motion/react";
import { Mic, MicOff, Activity, BrainCircuit, Music } from "lucide-react";
import { useLiveVoice } from "../hooks/useLiveVoice";

export function AIVoiceAgent() {
  const { status, isSpeaking, sentiment, backgroundTrack, connect, disconnect } = useLiveVoice();

  // Status derived states
  const isConnected = status === "connected";
  const isConnecting = status === "connecting";
  const isListening = isConnected && !isSpeaking;

  return (
    <div className="h-[100dvh] w-full bg-[#050505] text-[#f0f0f0] font-[Helvetica_Neue,Arial,sans-serif] overflow-hidden flex flex-col">
      {/* Header */}
      <header className="h-[60px] px-5 lg:px-10 flex items-center justify-between border-b border-white/10 bg-[#0a0a0a]/80 shrink-0">
        <div>
          <span className="font-extrabold text-lg tracking-tight">
            QUATS<span className="text-blue-500">.AI</span>
          </span>
        </div>
        <div className="flex gap-5 items-center">
          <div className="bg-blue-500/10 border border-blue-500 text-blue-500 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-blue-500' : isConnecting ? 'bg-amber-500' : 'bg-red-500'}`} />
            {isConnected ? (isListening ? "LISTENING..." : "SYNTHESIZING...") : status.toUpperCase()}
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-[280px_1fr_280px] gap-5 p-4 lg:p-5 pb-20 lg:pb-5">
        
        {/* Left Card: Status / Context */}
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-5 flex flex-col gap-4 order-2 lg:order-1">
          <div className="text-[11px] uppercase tracking-widest text-white/50 font-bold">System Context</div>
          
          <div className="flex flex-col gap-1 pb-3 border-b border-white/10">
            <div className="text-[10px] text-blue-500 font-bold uppercase">AGENT MODE</div>
            <div className="text-[13px] text-white/80">
              {!isConnected ? "Idle" : isSpeaking ? "Synthesizing Vocal Response" : "Listing & Emotional Analysis"}
            </div>
          </div>

          <div className="flex flex-col gap-1 pb-3 border-b border-white/10">
            <div className="text-[10px] text-blue-500 font-bold uppercase">CONNECTION</div>
            <div className={`text-[13px] ${isConnected ? 'text-emerald-400' : isConnecting ? 'text-amber-400' : 'text-red-400'}`}>
              {status === 'connected' ? 'Secure Neural Link Active' : status === 'connecting' ? 'Establishing Link...' : 'Link Disconnected'}
            </div>
          </div>

          <div className="mt-auto">
            {backgroundTrack && (
                <div className="mb-4">
                  <div className="text-[11px] uppercase tracking-widest text-white/50 font-bold mb-2.5">Audio Synthesis</div>
                  <div className="bg-blue-500/10 p-3 rounded-xl text-xs leading-relaxed text-blue-400 border border-blue-500/20 flex gap-3 items-center">
                     <Music className="w-5 h-5 opacity-70 animate-pulse" />
                     <div className="flex flex-col">
                        <span className="font-bold">Playing Background Track</span>
                        <span className="text-blue-400/80">{backgroundTrack.title} &middot; {backgroundTrack.artist}</span>
                     </div>
                  </div>
                </div>
            )}
            <div className="text-[11px] uppercase tracking-widest text-white/50 font-bold mb-2.5">Context Awareness</div>
            <div className="bg-white/5 p-3 rounded-xl text-xs leading-relaxed text-white/70 border-l-2 border-blue-500">
               Current session is monitoring vocal patterns and analyzing emotional sentiment in real-time. Ready to process complex logic and linguistic tasks.
            </div>
          </div>
        </div>

        {/* Center: Orb Visualizer */}
        <div className="flex flex-col items-center justify-center relative min-h-[350px] lg:min-h-0 order-1 lg:order-2">
          <div className="relative w-[220px] h-[220px] flex items-center justify-center">
            {/* Outer glowing orb */}
            <motion.div 
              className={`absolute w-full h-full rounded-full blur-[30px] opacity-60 ${isConnected ? 'bg-[radial-gradient(circle_at_30%_30%,#3b82f6,#8b5cf6,#ec4899)]' : 'bg-[#3b82f6]/10'}`}
              animate={{ 
                scale: isSpeaking ? [1, 1.1, 1] : 1,
                rotate: isConnected ? 360 : 0
              }}
              transition={{ 
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                rotate: { duration: 20, repeat: Infinity, ease: "linear" }
              }}
            />
            
            {/* Inner glass orb */}
            <div className="absolute w-[180px] h-[180px] rounded-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent)] border border-white/20 flex flex-col items-center justify-center z-10 backdrop-blur-md overflow-hidden shadow-xl">
               {/* Jumping Dots or Mic Icon */}
               {!isConnected ? (
                   <MicOff className="w-8 h-8 text-white/30" />
               ) : isListening ? (
                   <div className="flex gap-2 z-20">
                     {[1, 2, 3].map((i) => (
                       <motion.div
                         key={i}
                         className="w-2.5 h-2.5 bg-white rounded-full"
                         animate={{ y: [0, -15, 0] }}
                         transition={{ 
                           duration: 1.2, 
                           repeat: Infinity, 
                           delay: i * 0.2,
                           ease: "easeInOut" 
                         }}
                       />
                     ))}
                   </div>
               ) : (
                   <div className="flex gap-1.5 items-center justify-center z-20">
                     {[1, 2, 3, 4, 5].map((i) => (
                       <motion.div
                         key={i}
                         className="w-1.5 bg-white rounded-full bg-gradient-to-t from-blue-400 to-white"
                         animate={{ height: [12, 12 + Math.random() * 32, 12] }}
                         transition={{
                           duration: 0.4 + Math.random() * 0.3,
                           repeat: Infinity,
                           ease: "easeInOut",
                           delay: i * 0.1
                         }}
                       />
                     ))}
                   </div>
               )}
            </div>
          </div>
          
          <div className="absolute bottom-[10%] text-center w-full">
            {/* Main Control Button */}
             <motion.button
               whileHover={{ scale: 1.02 }}
               whileTap={{ scale: 0.98 }}
               onClick={isConnected ? disconnect : connect}
               disabled={isConnecting}
               className={`mx-auto px-6 py-3 rounded-full font-medium text-sm tracking-wide flex items-center gap-2 transition-colors ${
                 isConnected 
                   ? "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10" 
                   : "bg-blue-600 text-white hover:bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
               }`}
             >
               {isConnected ? (
                 <>
                   <MicOff className="w-4 h-4" />
                   End Session
                 </>
               ) : isConnecting ? (
                 "Initializing Neural Link..."
               ) : (
                 <>
                   <Mic className="w-4 h-4" />
                   Initialize Agent
                 </>
               )}
             </motion.button>
          </div>
        </div>

        {/* Right Card: Sentiment & Langs */}
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-5 flex flex-col order-3 lg:order-3">
          <div className="text-[11px] uppercase tracking-widest text-white/50 font-bold mb-4">Sentiment Analysis</div>
          
          <div className="bg-white/5 p-4 rounded-xl">
             <div className="flex justify-between text-sm mb-2">
                 <span>Identified State</span>
                 <span className={`font-bold capitalize ${
                    sentiment?.sentiment === 'positive' ? 'text-[#10b981]' 
                    : sentiment?.sentiment === 'negative' ? 'text-red-500' 
                    : sentiment?.sentiment === 'neutral' ? 'text-blue-400' 
                    : 'text-white/40'
                 }`}>
                    {sentiment?.sentiment || "Pending..."}
                 </span>
             </div>
             
             <div className="h-2 bg-white/10 rounded-full overflow-hidden mt-1.5 mb-2 border border-white/5 relative">
                <motion.div 
                  className={`h-full absolute left-0 top-0 ${
                    sentiment?.sentiment === 'positive' ? 'bg-gradient-to-r from-[#10b981] to-emerald-400 w-[85%]' 
                    : sentiment?.sentiment === 'negative' ? 'bg-gradient-to-r from-red-600 to-red-400 w-[20%]' 
                    : sentiment?.sentiment === 'neutral' ? 'bg-gradient-to-r from-blue-600 to-blue-400 w-[50%]'
                    : 'bg-white/10 w-0'
                  }`}
                  animate={{ opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
             </div>
             
             {sentiment && (
                <>
                  <div className="mt-4 text-xs text-white/60">Explanation: <span className="text-white">{sentiment.explanation}</span></div>
                </>
             )}
          </div>

          <div className="text-[11px] uppercase tracking-widest text-white/50 font-bold mt-6 mb-3">Fluency Engine</div>
          <div className="grid grid-cols-3 gap-2 border-b border-white/10 pb-4">
            {['English', 'Japanese', 'French'].map(lang => (
              <div key={lang} className="bg-blue-500/10 border border-blue-500 text-white rounded-lg p-1.5 text-center text-[11px]">
                {lang}
              </div>
            ))}
            {['German', 'Mandarin', 'Spanish'].map(lang => (
              <div key={lang} className="bg-white/5 border border-white/10 text-white/60 rounded-lg p-1.5 text-center text-[11px]">
                {lang}
              </div>
            ))}
          </div>
          
          <div className="mt-auto pt-4">
             <div className="text-[11px] bg-blue-500/10 p-2.5 rounded-lg border border-blue-500/20 text-blue-500 leading-relaxed text-center">
                Multi-language Sync Active. Seamless switching enabled between detected inputs.
             </div>
          </div>
        </div>
      </main>
      
      {/* Footer */}
      <footer className="h-10 px-10 border-t border-white/10 flex items-center justify-center text-[10px] text-white/30 tracking-widest uppercase shrink-0">
        Advanced Neural Audio Interface &copy; 2024 Quats Intelligence Systems
      </footer>
    </div>
  );
}
