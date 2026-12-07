export const profile = {
  name: 'Ahmad Abrar',
  subtitle: 'Engineering student · University of Alberta',
  location: 'Edmonton, Alberta',
  email: 'ahmadabrar.dev@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ahmad-abrar-2917972b6/',
  github: 'https://github.com/Akari-08',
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
];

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
