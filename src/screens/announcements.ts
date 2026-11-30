import { groupAnnouncement, LETTER_GROUPS } from '../lessons/alphabet';
import { getPlatformFeatures } from '../platform/PlatformFeatures';
import type { Route } from '../types';

const COMMANDS =
  'You can always say help, repeat, back, or home. You can also type a command at the bottom.';

export function screenAnnouncement(route: Route): string {
  switch (route.name) {
    case 'home':
      return (
        'Home. Eight quadrant letter keyboard, two rows of four. ' +
        'Slide to explore a group, double tap to open it. ' +
        'Quadrant one is smooth, letters A B C, on the left in your headphones. ' +
        'Quadrant four is grooved, letters J K L, on the right. ' +
        'The bottom row is M N O through W X Y Z. ' +
        'Say numbers, phrases, reading, compose, tutorial, settings, or parent. ' +
        COMMANDS
      );
    case 'tutorial':
      return (
        'Tutorial. We will walk the eight quadrants from top left to bottom right. ' +
        'Each has a position, a texture name, a sound, and a haptic pattern. ' +
        'Say next to hear the next quadrant, or home when you are done. ' +
        COMMANDS
      );
    case 'group': {
      const group = LETTER_GROUPS.find((item) => item.id === route.groupId);
      const intro = group ? groupAnnouncement(group) : 'Letter group';
      return (
        `${intro}. Double tap a letter to hear and feel it. ` +
        'Quadrant five is back, six repeats, seven starts a quiz, eight is reading mode. ' +
        COMMANDS
      );
    }
    case 'question':
      return (
        'Question. I will play a haptic pattern, then ask yes or no. ' +
        'Quadrant one yes, two no, three next question, four skip, five repeat, six hint, seven reading, eight back. ' +
        COMMANDS
      );
    case 'reading':
      return (
        'Large text reading mode. Move your finger over each oversized word. ' +
        'Haptics play a word signature. Speech names the word if speech is on. ' +
        COMMANDS
      );
    case 'numbers':
      return (
        'Numbers. Quadrant one is numbers 0 through 4. Quadrant two is 5 through 9. ' +
        'Double tap a group to start a yes or no quiz. ' +
        COMMANDS
      );
    case 'phrases':
      return (
        'Phrases. Quadrant one greetings, two courtesy, three everyday needs. ' +
        'Double tap a group to start a quiz. ' +
        COMMANDS
      );
    case 'menu':
      return (
        'Menu. Quadrant one tutorial, two compose a message, three settings, four parent dashboard, ' +
        'five help, six reading, seven numbers, eight phrases. ' +
        COMMANDS
      );
    case 'help':
      return (
        'Help. This is a voice-first app. Slide around the eight quadrants, double tap to open, or speak a command. ' +
        'Lessons cover letters, numbers, and phrases. Say compose to send a message by voice. ' +
        getPlatformFeatures().incomingMessageGuidance +
        ' ' +
        COMMANDS
      );
    case 'settings':
      return (
        'Settings. Quadrant one speaks faster, two slower, three speech on, four speech off, ' +
        'five incoming message settings, six offline info, seven parent settings, eight help. ' +
        COMMANDS
      );
    case 'compose':
      return (
        'Compose a message by voice. I will ask for a recipient, then the message, then an optional photo. ' +
        'I will read everything back. I will not send until you say yes. ' +
        COMMANDS
      );
    case 'parent-gate':
      return (
        'Parent gate. Answer a short math question to continue. Say the number, or type it. ' +
        COMMANDS
      );
    case 'parent-dashboard':
      return (
        'Parent dashboard. Progress is stored only on this device. ' +
        'Say summary to hear streaks, time, and accuracy for letters, numbers, and phrases. ' +
        COMMANDS
      );
    default:
      return COMMANDS;
  }
}

export function helpFor(route: Route): string {
  return screenAnnouncement(route);
}
