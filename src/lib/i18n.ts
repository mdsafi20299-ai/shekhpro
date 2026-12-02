import { useEffect, useState } from "react";

export type Lang = "en" | "bn";
const KEY = "shekh_lang";

const DICT = {
  credits: ["Credits", "ক্রেডিট"], licenses: ["Licenses", "লাইসেন্স"], trialDays: ["Trial days", "ট্রায়াল দিন"],
  wallet: ["Credit Wallet", "ক্রেডিট ওয়ালেট"], available: ["Available", "বাকি আছে"], received: ["Received", "পেয়���ছেন"], used: ["Used", "ব্যবহৃত"],
  dailyBonus: ["Daily Bonus", "ডেইলি বোনাস"], claim: ["Claim today's bonus", "আজকের বোনাস নিন"], claimed: ["Today's bonus claimed — come back tomorrow", "আজকের বোনাস নেওয়া হয়েছে — কাল আবার আসুন"],
  streak: ["Streak", "টানা দিন"], bonusRule: ["5 credits every day, 25 on every 7th day in a row.", "প্রতিদিন ৫ ক্রেডিট, টানা ৭ম দিনে ২৫ ক্রেডিট।"],
  time: ["Time", "সময়"], dhakaTime: ["Bangladesh time", "বাংলাদেশ সময়"], resetIn: ["Next bonus in", "পরের বোনাস"],
  promptHistory: ["Prompt History", "প্রম্পট হিস্টোরি"], noPrompts: ["No prompts yet. Prompts sent from the extension appear here.", "এখনও কোনো প্রম্পট নেই। এক্সটেনশন থেকে পাঠানো প্রম্পট এখানে দেখাবে।"], copy: ["Copy", "কপি"],
  referral: ["Referral", "রেফারেল"], yourCode: ["Your code", "আপনার কোড"], copyLink: ["Copy invite link", "ইনভাইট লি���ক কপি"], friends: ["friends joined", "জন বন্ধু যোগ দিয়েছে"],
  referralRule: ["You and your friend each get 5 credits.", "আপনি ও আপনার বন্ধু দুজনেই ৫ ক্রেডিট পাবেন।"],
  member: ["Member since", "সদস্য হয়েছেন"], logout: ["Logout", "লগআউট"], history: ["Credit History", "ক্রেডিট হিস্টোরি"],
} as const;
export type TKey = keyof typeof DICT;

export function translate(lang: Lang, k: TKey) { return DICT[k][lang === "bn" ? 1 : 0]; }

export function useLang() {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => { if (localStorage.getItem(KEY) === "bn") setLangState("bn"); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l: Lang) => { localStorage.setItem(KEY, l); setLangState(l); };
  return { lang, setLang, t: (k: TKey) => translate(lang, k) };
}
