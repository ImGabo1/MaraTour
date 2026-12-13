import { useCallback, useEffect, useRef, useState } from "react";

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  if (voices.length === 0) return null;
  const lower = lang.toLowerCase();
  const base = lower.split("-")[0] ?? lower;
  return (
    voices.find((voice) => voice.lang.toLowerCase() === lower) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith(base)) ??
    voices.find((voice) => voice.lang.toLowerCase().includes(base)) ??
    voices.find((voice) => voice.default) ??
    voices[0] ??
    null
  );
}

function pageText(): string {
  const main = document.querySelector("main") ?? document.body;
  // Evitamos controles/menús; leemos el contenido visible principal.
  const clone = main.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll("script,style,noscript,svg,button,input,select,textarea,[aria-hidden='true'],.mt-tabbar,.mt-topbar")
    .forEach((node) => node.remove());
  return (clone.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 12000);
}

export function useSpeech(lang: string) {
  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined";
  const [speaking, setSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Algunos navegadores cargan las voces de forma asíncrona.
  useEffect(() => {
    if (!supported) return;
    const load = () => window.speechSynthesis.getVoices();
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", load);
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setSpeaking(false);
  }, [supported]);

  const toggle = useCallback(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.paused) {
      stop();
      return;
    }
    const text = pageText();
    if (!text) return;
    synth.cancel();

    const speakNow = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickVoice(lang);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || lang;
      } else {
        utterance.lang = lang;
      }
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => { utteranceRef.current = null; setSpeaking(false); };
      utterance.onerror = () => { utteranceRef.current = null; setSpeaking(false); };
      utteranceRef.current = utterance;
      synth.speak(utterance);
      // Chrome a veces pausa la síntesis en textos largos; reanudamos suavemente.
      if (synth.paused) synth.resume();
      setSpeaking(true);
    };

    // Asegura voces cargadas (algunos navegadores las entregan async).
    const voices = synth.getVoices();
    if (voices.length > 0) {
      speakNow();
    } else {
      let done = false;
      const handler = () => {
        if (done) return;
        done = true;
        synth.removeEventListener?.("voiceschanged", handler);
        speakNow();
      };
      synth.addEventListener?.("voiceschanged", handler);
      // Fallback si voiceschanged no dispara.
      window.setTimeout(() => { if (!done) { done = true; synth.removeEventListener?.("voiceschanged", handler); speakNow(); } }, 600);
    }
  }, [lang, stop, supported]);

  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);

  return { supported, speaking, toggle, stop };
}
