import { DetailLevel, PromptMode, TargetEngine } from '../types';

/**
 * Estimates AI generation tokens using a fast standard word + punctuation heuristic.
 */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // Approximate BPE tokenization: ~1.3 tokens per word + punctuation density
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const punctuation = (trimmed.match(/[,.:;—–\-/()[\]{}]/g) || []).length;
  return Math.max(1, Math.round(words * 1.18 + punctuation * 0.35));
}

export interface MidjourneyParams {
  ar: string;
  version: '7' | '6.1' | 'niji 6';
  styleRaw: boolean;
  stylize: number;
  chaos: number;
  weird: number;
  tile: boolean;
}

export const DEFAULT_MJ_PARAMS: MidjourneyParams = {
  ar: '16:9',
  version: '7',
  styleRaw: false,
  stylize: 100,
  chaos: 0,
  weird: 0,
  tile: false,
};

/**
 * Strips trailing Midjourney flags from a prompt string to return the clean descriptive core.
 */
export function stripMidjourneyFlags(prompt: string): string {
  return prompt
    .replace(/\s--(?:ar|v|version|s|stylize|c|chaos|w|weird|style|niji|tile|q|quality|seed|no)\b(?:\s+(?!--)[^\s]+)?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Rebuilds a Midjourney-formatted prompt with exact parameter flags.
 */
export function applyMidjourneyParams(basePrompt: string, params: MidjourneyParams): string {
  const core = stripMidjourneyFlags(basePrompt);
  const flags: string[] = [];
  if (params.ar) flags.push(`--ar ${params.ar}`);
  if (params.version === 'niji 6') {
    flags.push('--niji 6');
  } else {
    flags.push(`--v ${params.version}`);
  }
  if (params.styleRaw && params.version !== 'niji 6') flags.push('--style raw');
  if (params.stylize !== 100) flags.push(`--s ${params.stylize}`);
  if (params.chaos > 0) flags.push(`--c ${params.chaos}`);
  if (params.weird > 0) flags.push(`--w ${params.weird}`);
  if (params.tile) flags.push('--tile');
  return flags.length ? `${core} ${flags.join(' ')}` : core;
}

/**
 * Parses any existing Midjourney parameter flags out of a generated prompt.
 */
export function parseMidjourneyParams(prompt: string, fallbackAr = '16:9'): MidjourneyParams {
  const params: MidjourneyParams = { ...DEFAULT_MJ_PARAMS, ar: fallbackAr };
  const arMatch = prompt.match(/--ar\s+([0-9]+:[0-9]+)/i);
  if (arMatch) params.ar = arMatch[1];

  if (/--niji\s+6/i.test(prompt)) params.version = 'niji 6';
  else if (/--v\s+6\.1/i.test(prompt)) params.version = '6.1';
  else if (/--v\s+7/i.test(prompt)) params.version = '7';

  if (/--style\s+raw/i.test(prompt)) params.styleRaw = true;

  const sMatch = prompt.match(/--(?:s|stylize)\s+(\d+)/i);
  if (sMatch) params.stylize = Math.min(1000, Math.max(0, Number(sMatch[1])));

  const cMatch = prompt.match(/--(?:c|chaos)\s+(\d+)/i);
  if (cMatch) params.chaos = Math.min(100, Math.max(0, Number(cMatch[1])));

  const wMatch = prompt.match(/--(?:w|weird)\s+(\d+)/i);
  if (wMatch) params.weird = Math.min(3000, Math.max(0, Number(wMatch[1])));

  if (/--tile\b/i.test(prompt)) params.tile = true;

  return params;
}

/**
 * Appends or removes a descriptive modifier phrase from a prompt string cleanly.
 */
export function togglePromptModifier(prompt: string, phrase: string, isMidjourney: boolean): string {
  const lower = prompt.toLowerCase();
  const phraseLower = phrase.toLowerCase();

  // Remove existing modifier
  if (lower.includes(phraseLower)) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return prompt
      .replace(new RegExp(`,?\\s*${escaped}`, 'i'), '')
      .replace(/\s+,/g, ',')
      .replace(/,\s*\./g, '.')
      .replace(/\s{2,}/g, ' ')
      .replace(/^,\s*/, '')
      .trim();
  }

  // Insert modifier before MJ flags if applicable
  if (isMidjourney) {
    const flagIdx = prompt.search(/\s--[a-z]/i);
    if (flagIdx !== -1) {
      const body = prompt.slice(0, flagIdx).replace(/[,\s]+$/, '');
      const flags = prompt.slice(flagIdx);
      return `${body}, ${phrase}${flags}`;
    }
  }

  const trimmed = prompt.trim().replace(/[,\s]+$/, '');
  return trimmed ? `${trimmed}, ${phrase}` : phrase;
}

export interface DiffToken {
  type: 'same' | 'added' | 'removed';
  text: string;
}

/**
 * Computes a clean word-level LCS diff between original and enhanced prompt strings.
 */
export function computePromptDiff(before: string, after: string): DiffToken[] {
  const a = before.trim().split(/\s+/).filter(Boolean);
  const b = after.trim().split(/\s+/).filter(Boolean);

  // Guard for very long inputs
  if (a.length > 260 || b.length > 260) {
    return [
      { type: 'removed', text: before },
      { type: 'added', text: after },
    ];
  }

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i].toLowerCase() === b[j].toLowerCase()) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i].toLowerCase() === b[j].toLowerCase()) {
      result.push({ type: 'same', text: b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', text: a[i] });
      i++;
    } else {
      result.push({ type: 'added', text: b[j] });
      j++;
    }
  }
  while (i < m) result.push({ type: 'removed', text: a[i++] });
  while (j < n) result.push({ type: 'added', text: b[j++] });

  return result;
}

export type ExportFormat = 'plain' | 'imagine' | 'json' | 'markdown';

export function formatPromptForExport(
  format: ExportFormat,
  payload: {
    prompt: string;
    negativePrompt?: string;
    mode: PromptMode;
    targetEngine: TargetEngine;
    detailLevel: DetailLevel;
    aspectRatio?: string;
    detectedStyle?: string;
    modelUsed?: string;
  }
): string {
  const { prompt, negativePrompt = '', mode, targetEngine, detailLevel, aspectRatio, detectedStyle, modelUsed } = payload;

  if (format === 'imagine') {
    const clean = prompt.startsWith('/imagine') ? prompt : `/imagine prompt: ${prompt}`;
    return clean;
  }

  if (format === 'json') {
    return JSON.stringify(
      {
        engine: targetEngine,
        mode,
        detailLevel,
        aspectRatio: aspectRatio || null,
        detectedStyle: detectedStyle || null,
        modelUsed: modelUsed || null,
        prompt,
        negativePrompt: negativePrompt || null,
      },
      null,
      2
    );
  }

  if (format === 'markdown') {
    const lines = [
      `## Prompt (${targetEngine})`,
      '',
      `- **Style mode**: ${mode.replace(/_/g, ' ')}`,
      `- **Detail level**: ${detailLevel}`,
      ...(aspectRatio ? [`- **Aspect ratio**: ${aspectRatio}`] : []),
      ...(detectedStyle ? [`- **Detected aesthetic**: ${detectedStyle}`] : []),
      '',
      '### Positive prompt',
      '```',
      prompt,
      '```',
    ];
    if (negativePrompt.trim()) {
      lines.push('', '### Negative prompt', '```', negativePrompt, '```');
    }
    return lines.join('\n');
  }

  return prompt;
}

export function triggerFileDownload(content: string, filename: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Prevent memory leak by revoking object URL
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
