import catalogue from './online-poses.json'

type OnlinePhoto = { group: string; slug: string; num: string; alt: string }
type Theme = [occasion: string, outfit: string, location: string, people: string, vibe: string, instruction: string]
const themes: Record<string, Theme> = {
  saree: ['Family function','Saree','Outdoors','Solo','Elegant','Turn one shoulder towards the light and let your hands rest lightly at your waist.'],
  kurta: ['Family function','Traditional','Wedding venue','Solo','Confident','Angle your shoulders slightly and relax one hand beside your outfit.'],
  bridal: ['Wedding','Lehenga','Wedding venue','Solo','Elegant','Bring one hand near your jewellery and lower your gaze for a moment.'],
  couple: ['Wedding','Traditional','Wedding venue','Group','Elegant','Turn slightly towards each other and let your eyes meet.'],
  temple: ['Temple','Traditional','Temple','Group','Relaxed','Where photos are permitted, pause side by side and leave the architecture in the frame.'],
  dance: ['Party','Formal','Wedding venue','Group','Candid','Follow your partner through a small turn while the photographer captures the movement.'],
  streetMan: ['Everyday','Casual','Street','Solo','Confident','Shift your weight onto one foot and turn your face towards the light.'],
  streetWoman: ['Everyday','Casual','Street','Solo','Confident','Keep one shoulder closer to the camera and relax your hands.'],
  cafe: ['Everyday','Casual','Cafe','Solo','Relaxed','Sit at an angle and rest one arm lightly on the table.'],
  mountains: ['Travel','Casual','Mountains','Solo','Relaxed','On level ground, turn towards the view and leave space around you in the frame.'],
  beachSolo: ['Travel','Casual','Beach','Solo','Relaxed','Turn towards the shoreline and let your shoulders drop.'],
  beachGroup: ['Travel','Casual','Beach','Group','Playful','Stand close on the sand and look towards each other.'],
  party: ['Party','Party wear','Club','Group','Playful','Turn towards your friends and keep moving with the music.'],
  birthday: ['Birthday','Casual','Party venue','Group','Candid','Gather close around the celebration and look towards one another.'],
  holi: ['Festival','Casual','Outdoors','Group','Playful','Stand close together and catch the shared laugh after the colours settle.'],
  family: ['Family function','Traditional','Wedding venue','Group','Candid','Form a loose arc so everyone can see the camera, then turn towards a friend.'],
}

export const onlinePoses = (catalogue as OnlinePhoto[]).map(({group, slug, num, alt}) => {
  const [occasion, defaultOutfit, defaultLocation, defaultPeople, vibe, defaultTip] = themes[group]
  const outfit = /\b(sari|saree)\b/i.test(alt) ? 'Saree'
    : /\bkurta\b/i.test(alt) ? 'Kurta'
    : /\b(jeans|denim)\b/i.test(alt) ? 'Jeans'
    : defaultOutfit
  const location = /\btemple\b/i.test(alt) ? 'Temple'
    : /\bgarden\b/i.test(alt) ? 'Garden'
    : /\b(studio|indoors)\b/i.test(alt) ? 'Indoors'
    : defaultLocation
  const people = /\b(couple|group|friends|family|bridesmaids|two women|two men|bride and groom)\b/i.test(alt) ? 'Group'
    : /\b(a woman|a man|young woman|young man|solo)\b/i.test(alt) ? 'Solo'
    : defaultPeople
  let instruction = defaultTip
  if (/sunglasses/i.test(alt)) instruction = 'Touch the edge of your sunglasses and glance just past the camera.'
  else if (/leaning/i.test(alt)) instruction = 'Rest your weight lightly against the support and angle your shoulders towards the lens.'
  else if (/walking|strolling/i.test(alt)) instruction = 'Take a slow step and let your arms move naturally as the photo is taken.'
  else if (/seated|sitting/i.test(alt)) instruction = 'Settle into the seat at a slight angle and let your hands rest comfortably.'
  return {
    group, occasion, outfit, location, people, vibe, instruction, alt,
    title: slug.slice(0, -(num.length + 1)).replaceAll('-', ' '),
    id: 'pexels-' + num, related: [] as string[], provider: 'Pexels',
    image: 'https://images.pexels.com/photos/' + num + '/pexels-photo-' + num + '.jpeg?auto=compress&cs=tinysrgb&w=',
    source: 'https://www.pexels.com/photo/' + slug + '/',
  }
})
