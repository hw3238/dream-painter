import { Capacitor, registerPlugin } from '@capacitor/core';
import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechState = 'idle' | 'listening' | 'unsupported' | 'denied';

interface NativeEvent {
  text?: string;
  message?: string;
  listening?: boolean;
}

interface DreamSpeechPlugin {
  isAvailable(): Promise<{ available: boolean }>;
  requestPermission(): Promise<{ granted: boolean }>;
  start(): Promise<void>;
  stop(): Promise<void>;
  addListener(
    event: 'partial' | 'final' | 'error' | 'state',
    cb: (data: NativeEvent) => void,
  ): Promise<{ remove: () => void }> | { remove: () => void };
}

const DreamSpeech = registerPlugin<DreamSpeechPlugin>('DreamSpeech');

interface UseSpeech {
  supported: boolean;
  /** 'web' = Web Speech API, 'native' = Android SpeechRecognizer */
  source: 'web' | 'native' | null;
  state: SpeechState;
  transcript: string;
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

export function useSpeech(onFinal?: (text: string) => void): UseSpeech {
  const Ctor: SpeechRecognitionCtor | undefined =
    typeof window !== 'undefined' ? window.SpeechRecognition ?? window.webkitSpeechRecognition : undefined;
  const native = !Ctor && Capacitor.isNativePlatform();
  const supported = Boolean(Ctor) || native;

  const [state, setState] = useState<SpeechState>(supported ? 'idle' : 'unsupported');
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef('');
  const cbRef = useRef(onFinal);
  cbRef.current = onFinal;
  const handlesRef = useRef<{ remove: () => void }[]>([]);

  // 네이티브(안드로이드) 이벤트 구독
  useEffect(() => {
    if (!native) return;
    let cancelled = false;
    (async () => {
      try {
        const total = await DreamSpeech.isAvailable();
        if (!total.available && !cancelled) {
          setState('unsupported');
          setError('이 기기에서는 음성 인식을 지원하지 않아요. 타자로 적어주세요.');
          return;
        }
        const partial = await DreamSpeech.addListener('partial', (d) => {
          if (typeof d.text === 'string') setInterim(d.text);
        });
        const finalEv = await DreamSpeech.addListener('final', (d) => {
          if (typeof d.text !== 'string') return;
          finalRef.current = d.text;
          setTranscript(d.text);
          setInterim('');
          cbRef.current?.(d.text);
        });
        const errEv = await DreamSpeech.addListener('error', (d) => {
          setError(typeof d.message === 'string' ? d.message : '음성 인식에 문제가 생겼어요.');
          setState('idle');
        });
        const stateEv = await DreamSpeech.addListener('state', (d) => {
          setState(d.listening ? 'listening' : 'idle');
        });
        if (cancelled) {
          [partial, finalEv, errEv, stateEv].forEach((h) => h?.remove?.());
          return;
        }
        handlesRef.current = [partial, finalEv, errEv, stateEv].filter(
          (h): h is { remove: () => void } => Boolean(h),
        );
      } catch {
        if (!cancelled) {
          setState('unsupported');
          setError('음성 인식을 준비하지 못했어요. 타자로 적어주세요.');
        }
      }
    })();
    return () => {
      cancelled = true;
      handlesRef.current.forEach((h) => h.remove?.());
      handlesRef.current = [];
    };
  }, [native]);

  const stop = useCallback(() => {
    if (native) {
      void DreamSpeech.stop().catch(() => undefined);
      setState('idle');
      return;
    }
    recRef.current?.stop();
    setState((s) => (s === 'listening' ? 'idle' : s));
  }, [native]);

  const start = useCallback(() => {
    setError(null);

    if (native) {
      (async () => {
        try {
          const perm = await DreamSpeech.requestPermission();
          if (!perm.granted) {
            setState('denied');
            setError('마이크 권한이 필요해요. 설정에서 마이크를 허용해 주세요.');
            return;
          }
          finalRef.current = '';
          setTranscript('');
          setInterim('');
          await DreamSpeech.start();
          setState('listening');
        } catch (e) {
          setError(e instanceof Error ? e.message : '음성 인식을 시작하지 못했어요. 타자로 적어주세요.');
          setState('idle');
        }
      })();
      return;
    }

    if (!Ctor) {
      setState('unsupported');
      setError('이 기기에서는 음성 인식을 지원하지 않아요. 타자로 적어주세요.');
      return;
    }
    if (recRef.current) {
      try {
        recRef.current.abort();
      } catch {
        /* ignore */
      }
    }
    const rec = new Ctor();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    finalRef.current = '';
    setTranscript('');
    setInterim('');

    rec.onstart = () => setState('listening');
    rec.onresult = (e) => {
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const res = e.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalRef.current += `${text} `;
        } else {
          live += text;
        }
      }
      setInterim(live);
      setTranscript(finalRef.current.trim());
      if (finalRef.current.trim()) cbRef.current?.(finalRef.current.trim());
    };
    rec.onerror = (e) => {
      const err = (e as Event & { error?: string }).error ?? '';
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        setState('denied');
        setError('마이크 권한이 필요해요. 설정에서 마이크를 허용해 주세요.');
      } else if (err === 'no-speech') {
        setError('소리가 들리지 않았어요. 다시 말씀해 주세요.');
      } else if (err === 'network') {
        setError('음성 인식 서버에 연결하지 못했어요. 타자로 적어주세요.');
      } else {
        setError('음성 인식에 문제가 생겼어요. 타자로 적어주세요.');
      }
      setState((s) => (s === 'listening' ? 'idle' : s));
    };
    rec.onend = () => setState((s) => (s === 'listening' ? 'idle' : s));

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('음성 인식을 시작하지 못했어요. 타자로 적어주세요.');
      setState('idle');
    }
  }, [Ctor, native]);

  const reset = useCallback(() => {
    setTranscript('');
    setInterim('');
    setError(null);
    finalRef.current = '';
  }, []);

  useEffect(
    () => () => {
      recRef.current?.abort();
      if (native) void DreamSpeech.stop().catch(() => undefined);
    },
    [native],
  );

  return {
    supported,
    source: native ? 'native' : Ctor ? 'web' : null,
    state,
    transcript,
    interim,
    error,
    start,
    stop,
    reset,
  };
}
