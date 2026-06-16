const AUDIO_BASE = "https://media.merriam-webster.com/audio/prons/en/us/mp3";

/**
 * Build a public Merriam-Webster audio URL from a `sound.audio` base filename, per MW's
 * subdirectory rule. The URL carries no API key, so it is safe to send to the client.
 * Returns undefined when there is no audio.
 */
export function buildAudioUrl(audio: string | undefined): string | undefined {
  if (!audio) return undefined;

  let subdir: string;
  if (audio.startsWith("bix")) subdir = "bix";
  else if (audio.startsWith("gg")) subdir = "gg";
  else if (/^[^a-zA-Z]/.test(audio))
    subdir = "number"; // starts with a digit or punctuation
  else subdir = audio.charAt(0);

  return `${AUDIO_BASE}/${subdir}/${audio}.mp3`;
}
