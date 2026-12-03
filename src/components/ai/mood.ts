/**
 * ROBOT EMOTSIYALARI — umumiy tip
 *
 * Ilgari bu tip `RobotFace` (eski chizilgan robot) ichida edi. Eski robot
 * butunlay olib tashlangani uchun tip shu yerga ko‘chirildi: suhbat mantig‘i
 * (`moodForAnswer`, `Chat`, `AnswerView`) hech qanday vizual komponentga
 * bog‘liq bo‘lib qolmasin.
 */
export type RobotMood =
  | 'happy' | 'listening' | 'speaking' | 'thinking' | 'explaining'
  | 'surprised' | 'concerned' | 'celebrating' | 'waiting' | 'error';

export const ROBOT_MOODS: RobotMood[] = [
  'happy', 'listening', 'speaking', 'thinking', 'explaining',
  'surprised', 'concerned', 'celebrating', 'waiting', 'error',
];
