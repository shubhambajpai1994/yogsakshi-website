/** FAQ topic icon (live Faqs chunk): first regex match on the lower-cased question. OWNER: Public-frontend dev 3. */
import {
  Backpack,
  CalendarDays,
  CircleQuestionMark,
  Clock,
  HeartPulse,
  PersonStanding,
  Sprout,
  Users,
  Video,
  Wind,
  type LucideIcon,
} from 'lucide-react';

type Topic = 'equipment' | 'flexibility' | 'schedule' | 'beginner' | 'online' | 'timing' | 'health' | 'breathing' | 'classes' | 'general';

const TOPICS: [Topic, RegExp][] = [
  ['equipment', /equipment|\bmat\b|props|bring|blocks|straps/],
  ['flexibility', /flexib|stretch/],
  ['schedule', /how often|frequency|how many|practice.*week/],
  ['beginner', /beginner|experience|never.*yoga|new to yoga/],
  ['online', /online|zoom|internet|camera/],
  ['timing', /batch|timing|schedule|miss.*class|reschedul/],
  ['health', /medical|condition|injur|pregnan/],
  ['breathing', /stress|sleep|emotional|breath|meditat/],
  ['classes', /type.*class|private|personalized|group/],
];

const ICONS: Record<Topic, LucideIcon> = {
  equipment: Backpack,
  flexibility: PersonStanding,
  schedule: CalendarDays,
  beginner: Sprout,
  online: Video,
  timing: Clock,
  health: HeartPulse,
  breathing: Wind,
  classes: Users,
  general: CircleQuestionMark,
};

export function faqTopic(question: string): Topic {
  const q = question.toLowerCase();
  return TOPICS.find(([, re]) => re.test(q))?.[0] ?? 'general';
}

export function faqIcon(question: string): LucideIcon {
  return ICONS[faqTopic(question)];
}
