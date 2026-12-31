/** 상자에 적힌 값. age 는 만 나이, 적혀 있지 않으면 null. minutes 는 긴 쪽. */
export type Box = { id: string; name: string; also: string[]; min: number; max: number; age: number | null; minutes: number; url: string };
/** AI 답이 적은 인원 */
export type Said = { min: number; max: number; by: string };
export type Pick = { slug: string; name: string; n: number; line: string; by: string; said: Said[] };
export type Question = { slug: string; text: string; answers: number; picks: Pick[] };
export type Week = { week: string; questions: Question[] };
export type From = { q: string; slug: string; n: number; line: string; by: string };
export type Game = Box & { n: number; from: From[]; said: Said[] };
export type Loose = { slug: string; name: string; n: number };
