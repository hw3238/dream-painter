import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechState = 'idle' | 'listening' | 'unsupported' | 'denied';

interface UseSpeech {
  supported: boolean;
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
  const supported = Boolean(Ctor);
  const [state, setState] = useState<SpeechState>(supported ? 'idle' : 'unsupported');
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef('');
  const cbRef = useRef(onFinal);
  cbRef.current = onFinal;

  const stop = useCallback(() => {
    recRef.current?.stop();
    setState((s) => (s === 'listening' ? 'idle' : s));
  }, []);

  const start = useCallback(() => {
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
    setError(null);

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
  }, [Ctor]);

  const reset = useCallback(() => {
    setTranscript('');
    setInterim('');
    setError(null);
    finalRef.current = '';
  }, []);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported, state, transcript, interim, error, start, stop, reset };
}
