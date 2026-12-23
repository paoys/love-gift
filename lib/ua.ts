const IN_APP_PATTERNS: { name: string; pattern: RegExp }[] = [
  { name: "Instagram", pattern: /Instagram/i },
  { name: "Facebook", pattern: /FBAN|FBAV|FB_IAB|FBIOS/i },
  { name: "WhatsApp", pattern: /WhatsApp/i },
  { name: "Messenger", pattern: /Messenger/i },
  { name: "TikTok", pattern: /TikTok|BytedanceWebview|musical_ly/i },
  { name: "LINE", pattern: /\bLine\//i },
  { name: "WeChat", pattern: /MicroMessenger/i },
  { name: "Snapchat", pattern: /Snapchat/i },
  { name: "Twitter / X", pattern: /Twitter/i },
  { name: "LinkedIn", pattern: /LinkedInApp/i },
  { name: "Telegram", pattern: /Telegram/i },
];

/** Returns the in-app browser name (e.g. "Instagram") or null for normal browsers. */
export function inAppBrowser(ua: string): string | null {
  for (const { name, pattern } of IN_APP_PATTERNS) if (pattern.test(ua)) return name;
  return null;
}

export function isInAppBrowser(ua: string): boolean {
  return inAppBrowser(ua) !== null;
}
