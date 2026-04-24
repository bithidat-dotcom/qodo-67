import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";
import { useCallback, useEffect, useRef, useState } from "react";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface SentimentAnalysis {
  sentiment: "positive" | "neutral" | "negative";
  explanation: string;
}

export function useLiveVoice() {
  const [status, setStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sentiment, setSentiment] = useState<SentimentAnalysis | null>(null);
  const [backgroundTrack, setBackgroundTrack] = useState<{ title: string; artist: string } | null>(null);

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  
  // Background Audio
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  
  // Audio Playback
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  
  // Mic Capture
  const micContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const initAudioPlayback = () => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioCtx({ sampleRate: 24000 });
      nextPlayTimeRef.current = 0;
    }
  };

  const playAudioChunk = (base64: string) => {
    if (!audioContextRef.current) return;
    const ctx = audioContextRef.current;
    
    // Quick base64 decode to Uint8Array
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    
    // Convert Int16 to Float32
    const pcm16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / 32768;
    }
    
    if (float32.length === 0) return;

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);
    
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    
    const scheduleTime = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    source.start(scheduleTime);
    nextPlayTimeRef.current = scheduleTime + audioBuffer.duration;
    
    // Mark as speaking while playing back
    setIsSpeaking(true);
    source.onended = () => {
      // Very naive check for "is speaking", realistically it might be choppy
      // but it'll provide some nice visual feedback
      if (ctx.currentTime >= nextPlayTimeRef.current - 0.1) {
        setIsSpeaking(false);
      }
    };
  };

  const stopAudioPlayback = () => {
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    nextPlayTimeRef.current = 0;
    setIsSpeaking(false);
  };

  const startMic = async (session: any) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx({ sampleRate: 16000 });
      micContextRef.current = ctx;
      
      const source = ctx.createMediaStreamSource(stream);
      sourceRef.current = source;
      
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = processor;
      
      processor.onaudioprocess = (e) => {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
              pcm16[i] = Math.max(-1, Math.min(1, inputData[i])) * 32767;
          }
          const buffer = new Uint8Array(pcm16.buffer);
          let binary = '';
          const chunkSize = 8192;
          for (let i = 0; i < buffer.byteLength; i += chunkSize) {
            const chunk = buffer.subarray(i, Math.min(i + chunkSize, buffer.byteLength));
            binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
          }
          const base64 = window.btoa(binary);
          
          session.sendRealtimeInput({
              audio: { data: base64, mimeType: 'audio/pcm;rate=16000' }
          });
      };
      
      source.connect(processor);
      processor.connect(ctx.destination);
    } catch (e) {
      console.error("Microphone access failed", e);
    }
  };

  const stopMic = () => {
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
    }
    if (sourceRef.current) {
        sourceRef.current.disconnect();
    }
    if (micContextRef.current) {
        micContextRef.current.close().catch(() => {});
    }
  };

  const searchAndPlaySong = async (query: string) => {
      try {
          const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`);
          const data = await res.json();
          if (data.results && data.results.length > 0) {
              const track = data.results[0];
              if (track.previewUrl) {
                  if (bgAudioRef.current) {
                      bgAudioRef.current.pause();
                  }
                  const audio = new Audio(track.previewUrl);
                  audio.volume = 0.2; // soft background volume
                  audio.play();
                  bgAudioRef.current = audio;
                  setBackgroundTrack({ title: track.trackName, artist: track.artistName });
                  audio.onended = () => {
                      setBackgroundTrack(null);
                  };
              }
          }
      } catch (err) {
          console.error("Failed to play song:", err);
      }
  };

  const connect = useCallback(async () => {
    if (status === "connected") return;
    setStatus("connecting");
    setSentiment(null);

    initAudioPlayback();

    try {
      const sessionPromise = ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        callbacks: {
          onopen: () => {
            setStatus("connected");
            sessionPromise.then(session => startMic(session));
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle audio output
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData && part.inlineData.mimeType.startsWith('audio/pcm')) {
                   playAudioChunk(part.inlineData.data);
                }
              }
            }
            
            // Handle interruption
            if (message.serverContent?.interrupted) {
              stopAudioPlayback();
              initAudioPlayback(); // re-init immediately for next chunk
            }

            // Handle tool calls
            if (message.toolCall) {
              const functionCalls = message.toolCall.functionCalls;
              const responses = [];
              if (functionCalls) {
                  for (const call of functionCalls) {
                    if (call.name === 'report_user_sentiment') {
                        const args = call.args as unknown as SentimentAnalysis;
                        setSentiment(args);
                        responses.push({
                            id: call.id,
                            name: call.name,
                            response: { result: "Sentiment recorded. Keep conversing naturally." }
                        });
                    } else if (call.name === 'play_background_music') {
                        const args = call.args as any;
                        searchAndPlaySong(args.songQuery);
                        responses.push({
                            id: call.id,
                            name: call.name,
                            response: { result: `Searching and attempting to play: ${args.songQuery}` }
                        });
                    } else if (call.name === 'stop_background_music') {
                        if (bgAudioRef.current) {
                            bgAudioRef.current.pause();
                            bgAudioRef.current.currentTime = 0;
                        }
                        setBackgroundTrack(null);
                        responses.push({
                            id: call.id,
                            name: call.name,
                            response: { result: "Background music stopped." }
                        });
                    }
                  }
                  if (responses.length > 0 && sessionPromiseRef.current) {
                      sessionPromiseRef.current.then(session => {
                          session.sendToolResponse({ functionResponses: responses });
                      });
                  }
              }
            }
          },
          onclose: () => {
            stopMic();
            stopAudioPlayback();
            setStatus("disconnected");
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            stopMic();
            stopAudioPlayback();
            setStatus("disconnected");
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: "You are an advanced, empathetic AI voice assistant named QUATS.AI. You speak fluently in any language the user speaks. You are deeply context-aware and act like a human companion. For maximum speed, you must reply extremely fast, keeping your responses highly concise, direct, and short without filler words. Continuously analyze the emotional sentiment of the user's voice and words. Whenever you detect a shift in sentiment or at least once every few interactions, call the 'report_user_sentiment' tool to update the system. If the user asks you to play a song, call the 'play_background_music' tool with the song name. If they ask to stop the song or music, call 'stop_background_music'. Do not verbally mention you are calling any tools, just do it in the background while responding conversationally.",
          tools: [{
            functionDeclarations: [
              {
                name: 'report_user_sentiment',
                description: 'Report the current emotional sentiment of the user based on their voice, tone, and words.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    sentiment: { type: Type.STRING, description: '"positive", "neutral", or "negative"' },
                    explanation: { type: Type.STRING, description: 'A short, 1-2 sentence explanation of why they feel this way based on their last utterances.' }
                  },
                  required: ['sentiment', 'explanation']
                }
              },
              {
                name: 'play_background_music',
                description: 'Plays a requested song in the background. Use this when the user asks to play a song.',
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    songQuery: { type: Type.STRING, description: 'The name of the song to search for and play.' }
                  },
                  required: ['songQuery']
                }
              },
              {
                name: 'stop_background_music',
                description: 'Stops the currently playing background music. Use this when the user asks to stop the music or stop singing/playing.',
              }
            ]
          }]
        },
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (e) {
      console.error("Failed to connect:", e);
      setStatus("disconnected");
    }
  }, [status]);

  const disconnect = useCallback(() => {
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => session.close());
      sessionPromiseRef.current = null;
    }
    stopMic();
    stopAudioPlayback();
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
      bgAudioRef.current = null;
    }
    setBackgroundTrack(null);
    setStatus("disconnected");
  }, []);

  return {
    status,
    isSpeaking,
    sentiment,
    backgroundTrack,
    connect,
    disconnect
  };
}
