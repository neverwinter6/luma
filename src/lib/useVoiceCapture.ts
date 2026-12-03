import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import type { Profile } from '../types';

export type VoiceStatus = 'idle' | 'listening' | 'recording' | 'transcribing';

type Options = {
  profile: Profile;
  onTranscript: (text: string) => void;
};

async function transcribeRecording(uri: string, profile: Profile): Promise<string> {
  const key = profile.apiKey.trim();
  if (profile.aiMode !== 'cloud' || !key) {
    throw new Error(
      'Voice was recorded, but transcription needs a cloud model. Add an API key in Settings.',
    );
  }
  const base = profile.apiBase.trim().replace(/\/$/, '');
  if (!base) throw new Error('Add a cloud API base in Settings to transcribe voice.');

  const form = new FormData();
  form.append('model', 'whisper-1');
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, 'voice.webm');
  } else {
    form.append('file', {
      uri,
      name: 'voice.m4a',
      type: 'audio/m4a',
    } as unknown as Blob);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(`${base}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error('The cloud model could not transcribe that recording.');
    }
    const data = (await response.json()) as { text?: string };
    const text = data.text?.trim();
    if (!text) throw new Error('No speech was detected in that recording.');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export function useVoiceCapture({ profile, onTranscript }: Options) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const finalTextRef = useRef('');
  const latestTextRef = useRef('');
  const cancelRef = useRef(false);
  const recordingTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearRecordingTimer = () => {
    if (recordingTimer.current) {
      clearInterval(recordingTimer.current);
      recordingTimer.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearRecordingTimer();
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const startWeb = useCallback(() => {
    const anyWindow = globalThis as any;
    const SpeechRecognition =
      anyWindow.SpeechRecognition || anyWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser. Try Chrome or Safari over HTTPS.');
      return;
    }
    setError('');
    setLiveTranscript('');
    finalTextRef.current = '';
    latestTextRef.current = '';
    cancelRef.current = false;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => setStatus('listening');
    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const text = event.results[i][0]?.transcript ?? '';
        if (event.results[i].isFinal) final += text;
        else interim += text;
      }
      if (final) {
        finalTextRef.current = `${finalTextRef.current} ${final}`.trim();
        latestTextRef.current = finalTextRef.current;
      }
      if (interim) latestTextRef.current = `${finalTextRef.current} ${interim}`.trim();
      setLiveTranscript(latestTextRef.current);
    };
    recognition.onerror = (event: any) => {
      const code = event?.error ?? '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setError('Microphone permission is blocked. Allow mic access and try again.');
      } else if (code !== 'aborted' && code !== 'no-speech') {
        setError('I could not hear that. Try again in a quieter room.');
      }
      setStatus('idle');
    };
    recognition.onend = () => {
      setStatus('idle');
      recognitionRef.current = null;
      const text = (finalTextRef.current || latestTextRef.current).trim();
      setLiveTranscript('');
      if (cancelRef.current) return;
      if (text) onTranscript(text);
      else if (!error) setError('No speech detected. Tap the mic and try again.');
    };
    try {
      recognition.start();
    } catch {
      setError('I could not start the microphone. Try again.');
    }
  }, [error, onTranscript]);

  const startNative = useCallback(async () => {
    setError('');
    setLiveTranscript('');
    cancelRef.current = false;
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setError('Microphone permission is needed for voice notes.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setSeconds(0);
      setStatus('recording');
      recordingTimer.current = setInterval(() => {
        setSeconds((value) => {
          if (value >= 119) {
            return value;
          }
          return value + 1;
        });
      }, 1000);
    } catch {
      setError('I could not start the microphone. Check permissions and try again.');
      setStatus('idle');
    }
  }, [recorder]);

  const stopNative = useCallback(async () => {
    clearRecordingTimer();
    setStatus('transcribing');
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const uri = recorder.uri;
      if (!uri) throw new Error('The recording did not save. Try once more.');
      if (cancelRef.current) {
        setStatus('idle');
        return;
      }
      const text = await transcribeRecording(uri, profile);
      setStatus('idle');
      onTranscript(text);
    } catch (err) {
      setStatus('idle');
      setError(err instanceof Error ? err.message : 'Could not transcribe that voice note.');
    }
  }, [onTranscript, profile, recorder]);

  const start = useCallback(async () => {
    if (status !== 'idle') return;
    if (Platform.OS === 'web') startWeb();
    else await startNative();
  }, [startNative, startWeb, status]);

  const stop = useCallback(async () => {
    if (Platform.OS === 'web') {
      cancelRef.current = false;
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
      return;
    }
    if (status === 'recording') await stopNative();
  }, [status, stopNative]);

  const cancel = useCallback(async () => {
    cancelRef.current = true;
    setError('');
    setLiveTranscript('');
    if (Platform.OS === 'web') {
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
      setStatus('idle');
      return;
    }
    clearRecordingTimer();
    try {
      if (status === 'recording') await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      // ignore
    }
    setStatus('idle');
  }, [recorder, status]);

  const toggle = useCallback(async () => {
    if (status === 'idle') await start();
    else if (status === 'listening' || status === 'recording') await stop();
  }, [start, status, stop]);

  return {
    status,
    seconds,
    error,
    liveTranscript,
    toggle,
    cancel,
    isBusy: status !== 'idle',
    isSupported: Platform.OS !== 'web' || Boolean((globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition),
  };
}
