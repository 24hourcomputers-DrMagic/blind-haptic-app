import type { SixRole } from './mapping';

export type SixCommand =
  | { type: 'activate'; role: SixRole }
  | { type: 'no' }
  | { type: 'next' }
  | { type: 'where-am-i' }
  | { type: 'set-contact' }
  | { type: 'cancel-sos' }
  | { type: 'call-911' }
  | { type: 'start-sos' }
  | { type: 'unknown'; raw: string };

export function parseSixCommand(raw: string): SixCommand {
  const text = raw.toLowerCase().replace(/[^\w\s+]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return { type: 'unknown', raw };
  if (/^(letters?|alphabet)$/.test(text)) return { type: 'activate', role: 'letters' };
  if (/^numbers?$/.test(text)) return { type: 'activate', role: 'numbers' };
  if (/^phrases?$/.test(text)) return { type: 'activate', role: 'phrases' };
  if (/^(repeat|again|hear (it )?again)$/.test(text)) return { type: 'activate', role: 'repeat' };
  if (/^(yes|yeah|yep|yup|correct)$/.test(text)) return { type: 'activate', role: 'yes' };
  if (/^(help|where am i|what('?s| is) (this|going on))$/.test(text)) return { type: 'activate', role: 'help' };
  if (/^(no|nope|nah)$/.test(text)) return { type: 'no' };
  if (/^(next|skip)$/.test(text)) return { type: 'next' };
  if (/^set my emergency contact$|^set emergency contact$/.test(text)) return { type: 'set-contact' };
  if (/^cancel( sos)?$/.test(text)) return { type: 'cancel-sos' };
  if (/^call (911|nine one one|emergency)$/.test(text)) return { type: 'call-911' };
  if (/^(sos|emergency sos|start sos)$/.test(text)) return { type: 'start-sos' };
  return { type: 'unknown', raw };
}
