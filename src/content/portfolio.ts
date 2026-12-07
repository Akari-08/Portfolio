export const profile = {
  name: 'Ahmad Abrar',
  subtitle: 'Engineering student · University of Alberta',
  email: 'aabrar1@ualberta.ca',
  linkedin: 'https://www.linkedin.com/in/ahmad-abrar-2917972b6/',
  github: 'https://github.com/Akari-08',
  devpost: 'https://devpost.com/ahmadabrar-dev',
};

export const projects = [
  {
    slug: 'mantaview',
    name: 'MantaView',
    field: 'Environmental robotics',
    result: 'UAEC winner',
    summary: 'A robotic manta ray and analytics dashboard for shallow-water habitat surveys.',
    contribution: 'I built the computer vision pipeline, software-side sensor integration, dashboard, and ecological analysis. The dashboard connects reviewed habitat cover, fish detections, sensor readings, and reconstructed point clouds to their source footage.',
    context: 'Four first-year students built the prototype in one week and advanced to the Western Engineering Competition. We demonstrated the analytics with recorded underwater footage.',
    links: [],
  },
  {
    slug: 'athena',
    name: 'ATHENA',
    field: 'Autonomous systems',
    result: 'Canada-Wide Science Fair silver',
    summary: 'A modular drone prototype for aerial wildfire scouting and environmental monitoring.',
    contribution: 'I built the software backend for our two-person team. It turns onboard camera detections and position data into mapped observations for the operator interface.',
    context: 'ATHENA won senior gold at the Edmonton Regional Science Fair and senior innovation silver at the Canada-Wide Science Fair.',
    links: [
      { label: 'Science fair project', href: 'https://partner.projectboard.world/ysc/project/athena-aerial-task-handling-for-emergent-networked-autonomy' },
    ],
  },
  {
    slug: 'insulink',
    name: 'InsuLink',
    field: 'Health technology',
    result: 'NatHacks Standard Division winner',
    summary: 'A wearable and companion dashboard prototype for people living with Type 1 diabetes and their care teams.',
    contribution: 'I worked on the Python backend and machine learning models that prepared sensor data and made results available to the dashboard.',
    context: 'Our team won first place in the Standard Division at NatHacks 2025.',
    links: [
      { label: 'Competition entry', href: 'https://devpost.com/software/insulink' },
      { label: 'Source code', href: 'https://github.com/AydenBravender/InsuLink' },
    ],
  },
  {
    slug: 'little-deadline',
    name: 'Little Deadline',
    field: 'Computer vision and CAD',
    result: 'HackED Beta third place',
    summary: 'A study dashboard and an animated companion called Sprout.',
    contribution: 'I worked on computer vision and CAD design. The vision component turns hand gestures into commands for playback, volume, and slide navigation.',
    context: 'The team paired a local dashboard with an optional ESP32 display and camera. We placed third at HackED Beta 2026.',
    links: [{ label: 'Source code and documentation', href: 'https://github.com/Akari-08/little-deadline' }],
  },
  {
    slug: 'computer-vision-music-player',
    name: 'Computer Vision Music Player',
    field: 'Accessible interaction',
    result: 'Personal project',
    summary: 'A webcam-controlled music player that uses hand gestures to control playback and volume.',
    contribution: 'I extended a hand-tracking tutorial into a player with one- and two-hand controls, track navigation, playback state, and feedback overlaid on the camera view.',
    context: 'I built it with users who have mobility or dexterity challenges in mind. The repository credits the tutorial that informed the original gesture-volume controls.',
    links: [{ label: 'Source code', href: 'https://github.com/Akari-08/Hand-Controlled-Music-Player' }],
  },
  {
    slug: 'ripple-allowance-tracker',
    name: 'Ripple Allowance Tracker',
    field: 'Android and data persistence',
    result: 'IB Computer Science assessment',
    summary: 'An allowance-tracking app with separate dashboards for parents and children.',
    contribution: 'I built the Android app, including role-based account views, authentication, Firebase-backed operations, and local account persistence.',
    context: 'Ripple received top-tier IB assessment marks for technical design and functionality. Development continues beyond the assessed version.',
    links: [{ label: 'Repository and Android setup', href: 'https://github.com/Akari-08/Ripple-Allowance-Tracker' }],
  },
  {
    slug: 'thinkseelearn',
    name: 'ThinkSeeLearn',
    field: 'Neural network visualization',
    result: 'Interactive demo',
    summary: 'Draw a digit and follow how a neural network turns it into a prediction.',
    contribution: 'I built a Canvas-based walkthrough that connects the input grid to network weights, hidden-layer activations, and output probabilities. I also implemented centring and blank-input handling for freehand drawings.',
    context: 'The demo uses pretrained weights and an in-browser JavaScript network. It supports mouse and touch input.',
    links: [
      { label: 'Interactive demonstration', href: 'https://ahmadabrar.me/projects/ThinkSeeLearn/index.html' },
      { label: 'Source code', href: 'https://github.com/Akari-08/ThinkSeeLearn' },
    ],
  },
  {
    slug: 'homelab',
    name: 'HomeLab',
    field: 'Systems and infrastructure',
    result: 'In progress',
    summary: 'A personal lab for learning Linux administration, networking, and repeatable deployments.',
    contribution: 'I set up SSH access, a containerized speed test, and services managed with Docker Compose.',
    context: 'The lab is an ongoing place to practise configuring, documenting, and maintaining services.',
    links: [],
  },
  {
    slug: 'aerial-robotics-esc-mount',
    name: 'Aerial Robotics ESC Mount',
    field: 'Airframe and SolidWorks',
    result: 'In progress',
    summary: 'A SolidWorks mount for an electronic speed controller on a university aerial robotics airframe.',
    contribution: 'I’m developing the part on the University of Alberta Aerial Robotics Group airframe subteam.',
    context: 'The mount is in development and is part of my work on physical integration for aerial systems.',
    links: [],
  },
] as const;

export type ProjectSlug = (typeof projects)[number]['slug'];

export function projectBySlug(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export const experience = {
  title: 'Information Technology Intern',
  organization: 'Royal Canadian Air Cadets',
  location: 'Cold Lake Cadet Training Centre',
  dates: 'July–August 2026',
  summary: 'As the sole IT cadet on a two-person support team, I kept equipment and shared workspaces available to staff and course cadets.',
  highlights: [
    'Configured and deployed more than 12 printers across three locations.',
    'Set up a shared computer lab and audited more than 100 pieces of equipment.',
    'Repaired laptops and documented the infrastructure and teardown procedures for the next training season.',
  ],
};

export const recognition = [
  { name: 'Maple Defender', detail: '1st internationally as team captain in 2025 and 2026' },
  { name: 'CyberPatriot XVIII', detail: '21st out of 4,787 teams globally' },
  { name: 'Canada-Wide Science Fair', detail: 'Senior innovation silver for ATHENA' },
];

export const communityExperience = [
  {
    title: '287 Beaumont Squadron',
    role: 'Squadron Warrant Officer · Royal Canadian Air Cadets',
    dates: '2020–present',
    detail: 'Led and instructed more than 200 cadets in leadership and aviation training, with over 300 hours supporting junior cadets.',
  },
  {
    title: 'Life Long Learners Tutoring',
    role: 'Volunteer tutor',
    dates: '2024–present',
    detail: 'Tutored middle-school students in math, science, and French for more than 130 hours. Built lesson plans and tracked progress for individual students.',
  },
  {
    title: 'Zindagi Trust and The Citizens Foundation',
    role: 'Education outreach',
    detail: 'Photographed a benefit concert for Zindagi Trust and volunteered with The Citizens Foundation in support of education access in Pakistan.',
  },
  {
    title: 'Heritage Festival',
    role: 'Community volunteer',
    detail: 'Worked more than 30 hours across three days at the Pakistani pavilion, supporting hospitality and food service.',
  },
  {
    title: 'Body and Mind Club',
    role: 'Senior Executive',
    detail: 'Managed social media, designed event materials, and helped coordinate student mental-health awareness initiatives.',
  },
];
