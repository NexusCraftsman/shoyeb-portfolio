# PRD — Shoyeb personal landing page

## Original problem statement
"build me a page of myself and like it should me about me and where people can contact me and they can interact with me I need the page to look absolutly amazing and the page should be mind-blowing"
Answers: name Shoyeb, AI engineer. Contact: form (messages saved) + show email & socials. Interaction: public guestbook wall + chat with AI version of me. Vibe: dark, cinematic, bold, very futuristic, Apple-style scroll animations.

## Architecture
- React (framer-motion, lenis smooth scroll, self-hosted Bricolage Grotesque / Manrope / JetBrains Mono)
- FastAPI + MongoDB: /api/guestbook (GET/POST), /api/contact (POST), /api/inbox (GET, X-Inbox-Key header = INBOX_KEY env), /api/chat (SSE stream, Claude Sonnet via Emergent Universal Key, history in chat_messages)
- Editable content in /app/frontend/src/lib/site.js (PROFILE, SKILLS, MARQUEE)

## Personas
Visitors (recruiters, collaborators, peers); Shoyeb as owner reading his inbox.

## Implemented (2026-12-23)
- Kinetic masked hero, 3D tilt + parallax neural orb, availability badge
- Marquee, scroll-lit About paragraph, sticky Apple-style 3-scene story, tilt-glow bento
- Echo AI twin chat (streaming, presets; doesn't invent facts)
- Public guestbook wall, contact form + copy email + socials, footer with live clock
- Private /inbox page for contact messages (key in test_credentials.md)

## Iteration 2 (2026-12-23)
- User asked to keep original design (background revert) and swap images: new hero head, story server hall, bento nodes
- Projects section: 3 placeholder projects, each zooms to full screen and reveals Problem/Approach/Result case study (PROJECTS in site.js)
- Echo voice: "Listen" button per reply -> POST /api/tts {message_id} (gpt-4o-mini-tts, voice ash), audio cached in Mongo tts_audio, served at /api/tts/{id}.mp3
- Idea Lab: public AI idea board with one upvote per browser (/api/ideas, /api/ideas/{id}/vote)

## Iteration 3 (2026-12-23)
- Hero back to orb (floating + orbit rings), only AI Assistant project kept, scroll progress bar, rotating hero word, magnetic CTAs
- Scramble/decode effect on section titles (Scramble in Reveal.js); one-line labels added across server.py and site components

## Iteration 4 (2026-12-23)
- Glitch hover (.glitch in index.css) on nav links + main buttons
- Talk to Echo: mic button records (MediaRecorder, 30s cap) -> POST /api/transcribe (gpt-4o-mini-transcribe) -> chat -> auto-plays spoken reply
- Voice visualizer (Wave.js): glowing ring around Echo avatar + wave strip, driven by Web Audio analyser (cyan = listening, lime = speaking)

## Iteration 5 (2026-12-24) — scroll performance
- Images compressed (~7MB -> ~0.5MB), unused images removed; grain overlay made static; blur removed from reveals
- Project card zoom uses transform scale instead of width/height; removed heavy backdrop blurs + blend mode
- Voice canvases only animate when visible/active

## Iteration 6 (2026-12-24)
- /inbox now has tabs: Messages + Wall pins; owner can remove pins (DELETE /api/guestbook/{id}, X-Inbox-Key)

## Placeholders
Email shoyeb@example.com, social links "#", location "[Your city]", skills text.

## Backlog
- P1: real bio/projects section; feed real facts into Echo
- P1: email alert on new contact message
- P2: guestbook moderation / delete from inbox; project case studies

## Next tasks
Replace placeholders with Shoyeb's real details.
