import type {Pose} from './poses'

// Only rank within the same visual subject, or an explicitly curated pairing.
// This keeps smaller categories from being padded with unrelated popular photos.
const cues = [
  /sitting|seated|bench|chair/i, /walking|strolling|steps/i, /standing|stands/i,
  /leaning|rail|wall/i, /looking away|look-away|gazing|side profile/i,
  /close.up|headshot|face portrait/i, /full.length|full.body/i, /sunglasses/i,
  /couple|bride and groom|newlywed/i, /group|friends|bridesmaids/i,
  /smiling|laughing/i, /danc|twirl/i, /sari|saree/i, /denim|jeans/i,
  /red|crimson/i, /white|cream|ivory/i, /black/i, /pink/i, /golden hour|sunset/i,
  /night|nightclub|neon/i, /sherwani|kurta/i, /lehenga|bridal/i,
  /bridesmaid|haldi/i, /bride and groom|newlyweds/i, /coffee|cup/i,
  /\bwoman\b|\bfemale\b/i, /\bman\b|\bmale\b/i,
  /architecture|temple|pillars/i, /garden|greenery|trees/i, /street|urban/i,
]
export function similarPoses(selected: Pose, available: Pose[]) {
  const curated = new Map(selected.related.map((id, index) => [id, index]))
  const sharedCues = cues.filter(cue => cue.test(selected.alt))
  const ranked = available
    .filter(photo => photo.id !== selected.id && (curated.has(photo.id) || photo.group === selected.group))
    .map(photo => {
      const position = curated.get(photo.id)
      const score = position !== undefined ? 100 - position :
        sharedCues.filter(cue => cue.test(photo.alt)).length * 4 +
        Number(photo.outfit === selected.outfit) * 2 + Number(photo.people === selected.people) * 2 +
        Number(photo.location === selected.location) + Number(photo.vibe === selected.vibe)
      return {photo, score}
    })
  return ranked.sort((a,b) => b.score - a.score).map(item => item.photo)
}
