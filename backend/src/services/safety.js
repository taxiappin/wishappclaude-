// Anti-fraud text rules. Links are the main way scams move people off the platform, so none are allowed in
// chats, proposals or wish text. People describe things in words and talk inside Wishapp instead.
const TLDS = 'com|in|net|org|io|co|me|app|ly|xyz|info|biz|link|site|online|shop|store|page|dev|ai|gl|tv|cc|us|uk|ru|cn|tk|ml|ga|cf|gq|top|club|live|click|fun|vip|work|website|tech|ws|bz|im';
const LINK = new RegExp(String.raw`(?:\b(?:https?|ftp)\s*:\s*\/\/|\bwww\s*\.|\b[a-z0-9][a-z0-9-]*\s*\.\s*(?:${TLDS})\b(?![a-z])|\b(?:dot|d0t)\s*(?:${TLDS})\b|\b(?:t\.me|wa\.me|bit\.ly)\b)`, 'i');
const INVISIBLE = /[​-‏⁠﻿]/g;

export const hasLink = (text) => LINK.test(String(text ?? '').replace(INVISIBLE, ''));
export const LINK_MESSAGE = 'Links are not allowed, for your safety. Describe it in words instead.';
/** Wrap a zod string schema so it rejects text containing a link. */
export const noLinks = (schema) => schema.refine((v) => !hasLink(v), LINK_MESSAGE);
