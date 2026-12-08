/**
 * Built-in FAQs rendered until GET /api/faqs returns a non-empty array (verbatim from the live
 * Faqs chunk — JSX answers, no "(Keyword: …)" lines). OWNER: Public-frontend dev 3.
 */
import type { ReactNode } from 'react';

export interface FaqItem {
  question: string;
  answer: string | ReactNode;
}

export const FALLBACK_FAQS: FaqItem[] = [
  {
    question: 'What is yoga, and why should I practice it?',
    answer: (
      <div className="space-y-4">
        <p>
          Yoga is a holistic mind-body practice that harmonizes movement, breath, and awareness. Through postures (asanas), breathing techniques (pranayama), and
          meditation, yoga helps you build strength, flexibility, and inner calm.
        </p>
        <p>
          At Yog Sakshi Studio, we believe yoga is for everyone — whether your goal is stress relief, hormonal balance, weight loss, or mental clarity. Regular
          practice helps reduce anxiety, improve sleep, boost immunity, and create a deeper connection between your body and mind.
        </p>
      </div>
    ),
  },
  {
    question: 'I’m a beginner. Where should I start?',
    answer: (
      <div className="space-y-4">
        <p>
          If you’re new to yoga, start with our Beginner Yoga Batch. You’ll learn correct posture alignment, breathing patterns, and foundational techniques to
          build a safe, strong practice. Each session includes modifications, so you can move at your own pace without pressure.
        </p>
      </div>
    ),
  },
  {
    question: 'What type of yoga classes do you offer?',
    answer: (
      <div className="space-y-4">
        <p>We exclusively conduct comprehensive Online Group Yoga sessions live on Zoom for all levels and goals, integrating:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Asana practice for core strength, balance, and flexibility</li>
          <li>Pranayama &amp; breathwork for stress relief and lung health</li>
          <li>Therapeutic flows supporting hormonal balance, PCOD, and thyroid health</li>
          <li>Weight management and stamina-building flows</li>
          <li>Guided meditation and deep restorative relaxation</li>
        </ul>
        <p>Each class is guided live with personalized attention, rooted in traditional yoga and adapted for modern lifestyles.</p>
      </div>
    ),
  },
  {
    question: 'Do I need any special equipment to practice yoga?',
    answer: (
      <div className="space-y-4">
        <p>Not really! You only need:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>A yoga mat for grip and comfort</li>
          <li>Comfortable, stretchable clothing</li>
        </ul>
        <p>Optional: blocks, straps, or bolsters — useful for deeper stretches or therapeutic sessions. You can easily practice at home with minimal setup.</p>
      </div>
    ),
  },
  {
    question: 'Do I need to be flexible to start yoga?',
    answer: (
      <div className="space-y-4">
        <p>No, flexibility is not a requirement — it’s a result of consistent practice.</p>
        <p>At Yog Sakshi Studio, we focus on mindful movement and body awareness. Over time, your flexibility, balance, and mobility will naturally improve.</p>
      </div>
    ),
  },
  {
    question: 'How often should I practice yoga?',
    answer: (
      <div className="space-y-4">
        <p>For visible and lasting results, aim for 3 sessions per week.</p>
        <p>Even short, consistent practice brings transformation — in your energy, sleep, posture, and peace of mind.</p>
        <p>Remember, yoga isn’t about perfection; it’s about consistency and awareness.</p>
      </div>
    ),
  },
  {
    question: 'Are your classes suitable for beginners?',
    answer: (
      <div className="space-y-4">
        <p>Absolutely! All classes are beginner-friendly and include detailed guidance, posture modifications, and breath cues.</p>
        <p>You’ll receive personal attention even in group sessions so you can grow safely and confidently.</p>
      </div>
    ),
  },
  {
    question: 'What do I need to start an online yoga class?',
    answer: (
      <div className="space-y-4">
        <p>All you need is:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>A quiet corner at home</li>
          <li>A stable internet connection</li>
          <li>A yoga mat and comfortable clothes</li>
        </ul>
        <p>That’s it! You’ll receive the Zoom or class link before each session. Try joining 5 minutes early to settle in.</p>
      </div>
    ),
  },
  {
    question: 'I have a medical condition. Can I still join?',
    answer: (
      <div className="space-y-4">
        <p>Yes, you can.</p>
        <p>
          Please inform us before joining, and we’ll recommend a yoga therapy session suited to your needs. Many of our clients practice yoga safely with
          conditions like PCOD, back pain, thyroid issues, or stress disorders. Every session is designed for your safety and gradual progress.
        </p>
      </div>
    ),
  },
  {
    question: 'What should I keep in mind before joining an online class?',
    answer: (
      <ul className="list-disc pl-6 space-y-1">
        <li>Avoid heavy meals 3 hours before class.</li>
        <li>Keep a bottle of water nearby.</li>
        <li>Use a camera angle where your full mat is visible (if possible).</li>
        <li>Keep your phone on silent mode to enjoy an uninterrupted, mindful session.</li>
      </ul>
    ),
  },
  {
    question: 'Can I join even if I’ve never done yoga before?',
    answer: (
      <div className="space-y-4">
        <p>Yes, absolutely!</p>
        <p>
          Our classes are designed for complete beginners and guided step-by-step. You’ll receive all the support you need to build confidence and ease into the
          practice.
        </p>
      </div>
    ),
  },
  {
    question: 'Do you offer private or personalized yoga sessions?',
    answer: (
      <div className="space-y-4">
        <p>
          {'Yes. We offer '}
          <strong>1-on-1 private yoga therapy sessions</strong>
          {'personalized to your body type, goals, and health concerns.'}
        </p>
        <p>These sessions are perfect for:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Specific health goals (hormonal health, stress, injury recovery)</li>
          <li>Personalized schedules</li>
          <li>Privacy and focused attention</li>
        </ul>
      </div>
    ),
  },
  {
    question: 'Can yoga help with stress, sleep, or emotional imbalance?',
    answer: (
      <div className="space-y-4">
        <p>
          {'Definitely. Yoga combines '}
          <strong>breathwork and mindfulness</strong>
          {'to calm the nervous system and support hormonal balance.'}
        </p>
        <p>
          {'Many of our clients experience'}
          <strong>better sleep, reduced anxiety, and improved focus</strong>
          {'within just a few weeks of consistent practice.'}
        </p>
        <p>
          {'Our '}
          <strong>Stress Relief Yoga</strong>
          {' sessions are thoughtfully designed to help you unwind, reset mentally, and restore emotional balance.'}
        </p>
      </div>
    ),
  },
];
