import type { ProjectSlug } from './portfolio';

interface Award {
  name: string;
  year?: string;
  result: string;
  detail: string;
  medal?: 'gold' | 'silver' | 'bronze';
  project?: ProjectSlug;
}

export const awardGroups: { title: string; awards: Award[] }[] = [
  {
    title: 'Engineering, science, and hackathons',
    awards: [
      { name: 'UAEC · MantaView', result: 'Winner', medal: 'gold', project: 'mantaview', detail: 'Our four-person, first-year team built the prototype in one week and advanced to the Western Engineering Competition.' },
      { name: 'Canada-Wide Science Fair', year: '2026', result: 'Silver medal · Senior Innovation', medal: 'silver', project: 'athena', detail: 'Represented Team Edmonton with ATHENA.' },
      { name: 'Edmonton Regional Science Fair', year: '2026', result: 'Senior gold medal', medal: 'gold', project: 'athena', detail: 'ATHENA received the sole senior gold medal.' },
      { name: 'DOW Sustainable Future Award', year: '2026', result: 'Environmental technology award', project: 'athena', detail: 'Awarded to ATHENA at the Edmonton Regional Science Fair.' },
      { name: 'NatHacks · InsuLink', year: '2025', result: '1st place · Standard Division', medal: 'gold', project: 'insulink', detail: 'Our team built a wearable and companion dashboard prototype.' },
      { name: 'HackED Beta · Little Deadline', year: '2026', result: '3rd place', medal: 'bronze', project: 'little-deadline', detail: 'Contributed computer vision and CAD design.' },
    ],
  },
  {
    title: 'Cybersecurity and computing',
    awards: [
      { name: 'Maple Defender', year: '2025 and 2026', result: '1st internationally in both years', medal: 'gold', detail: 'Competed as team captain.' },
      { name: 'CyberPatriot', year: 'XVI–XVIII', result: '21st of 4,787 teams worldwide in XVIII', detail: 'Placed in the top 1.24%, 0.5%, and 0.4% globally over three seasons.' },
      { name: 'CyberTitan Nationals', result: '3rd nationally in consecutive seasons', medal: 'bronze', detail: 'Placed 11th nationally in the first of three seasons.' },
      { name: 'CyberAlberta CTF', year: '2025 and 2026', result: '1st provincially in both years', medal: 'gold', detail: 'Competed as team captain.' },
      { name: 'National Consortium CTF', result: '10th nationally', detail: 'Captained a high-school team in an open field.' },
      { name: 'picoCTF', result: '41st of 11,517 teams globally', detail: 'Placed in the global top 0.36%.' },
      { name: 'MagpieCTF', result: '6th nationally · 2nd nationally for technical writeup', medal: 'silver', detail: 'The writeup placement was an individual result.' },
      { name: 'NCC Regionals', year: '2026', result: '1st high-school team · 10th overall regionally', medal: 'gold', detail: 'Competed in a university-level field.' },
      { name: 'UAPC', result: 'Top 10 provincially', detail: 'Competed as team captain.' },
      { name: 'Canadian Computing Competition', result: '71 out of 75', detail: 'Junior division.' },
    ],
  },
  {
    title: 'Commendations and service',
    awards: [
      { name: 'Maple Defender commendations', year: '2025', result: 'Recognized for the international win', detail: 'Received commendations from the Government of Alberta, an MLA, and a captain serving as Commanding Officer and Special Projects Officer for the Northwest Area.' },
      { name: 'Life Long Learners Tutoring', result: 'Most Hours Committed', detail: 'Recognized among the program’s tutors.' },
      { name: 'Life Long Learners Tutoring', result: 'Most Sessions Led', detail: 'Recognized among the program’s tutors.' },
      { name: 'Royal Canadian Air Cadets', year: '2022', result: 'Marksman qualification', detail: 'Earned through the cadet program.' },
    ],
  },
];
