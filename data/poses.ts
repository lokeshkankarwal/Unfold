import {onlinePoses} from './online-catalogue'
import links from './photos.json'
const types=[
 'Family function|Traditional|Wedding venue|Gather around|Stand in a loose arc and turn toward the person in the middle.',
 'Family function|Kurta|Outdoors|Festive portrait|Turn one shoulder forward and relax your hands.',
 'Temple|Saree|Temple|Quiet pause|Where photos are allowed, turn gently towards the light.',
 'Party|Party wear|Club|Dance floor|Turn toward a friend and keep moving with the music.',
 'Wedding|Traditional|Wedding venue|Together|Angle your shoulders towards each other and share a glance.',
 'Travel|Casual|Mountains|On the trail|Stand on level ground and turn your gaze towards the view.',
 'Travel|Jeans|Street|City walk|Relax one knee and look across the street from the pavement.',
 'Birthday|Casual|Party venue|Birthday moment|Look towards the celebration and let your expression settle.',
 'Party|Formal|Party venue|Dressed up|Stand tall with a slight turn. Keep your elbows loose.',
 'Wedding|Lehenga|Indoors|Festive details|Turn slightly sideways and let the fabric fall naturally.',
 'Travel|Casual|Beach|By the sea|Gather close and look towards the waves together.',
 'Travel|Casual|Beach|Shoreline|Turn side-on to the water and look towards the horizon.',
 'Festival|Casual|Outdoors|Holi colours|Face each other and catch the laugh between poses.',
 'Everyday|Casual|Cafe|Coffee break|Rest a forearm lightly on the table and look up.',
 'Everyday|Casual|Cafe|At the café|Sit at an angle and lean forward a little.',
 'Temple|Traditional|Temple|Temple walk|Where permitted, walk side by side without blocking the path.',
 'Party|Traditional|Wedding venue|Sangeet|Turn to your dance partner and move one step together.',
 'Everyday|Jeans|Street|Street style|Shift your weight onto one foot and soften your shoulders.'
]
// Catalogue order and related photo IDs are selected during visual review.
const originalPoses=links.map(({slug,photo,i,j,details,related})=>{
 let [occasion,outfit,location,title,instruction]=(details??types[i]).split('|')
 const alt=slug.slice(0,-12).replaceAll('-',' ')
 const people=([0,3,4,10,12,15,16].includes(i)||i===7&&j!==2||/group|friends|women|two men/.test(alt))?'Group':'Solo'
 if(i===3&&j===4)location='Outdoors'
 if(i===11&&j===3)outfit='Saree'
 if(i===8&&j<2)outfit='Traditional'
 if(i===13&&j===3)location='Outdoors'
 if(i===7&&j>=3)location='Garden'
 if(i===7&&j===2)instruction='Hold the balloons to one side so your face stays visible.'
 if(alt.includes('arms outstretched'))instruction='Open both arms at shoulder height and let your shoulders drop.'
 if(alt.includes('mirror'))instruction='Look at your reflection and relax the hand closest to the mirror.'
 if(!details && alt.includes('leaning'))instruction='Rest one elbow lightly on the rail and turn your shoulders towards the camera.'
 if(alt.includes('sitting')&&i===2)instruction='Sit comfortably where allowed, resting your hands in your lap.'
 const vibe=([3,7,12,16].includes(i)?['Playful','Candid']:[0,1,2,4,8,9,15].includes(i)?['Elegant','Candid']:['Relaxed','Confident'])[j%2]
 const groups=['family','kurta','saree','party','couple','mountains','streetWoman','birthday','kurta','bridal','beachGroup','beachSolo','holi','cafe','cafe','temple','dance','streetMan']
 let group=groups[i]
 if(outfit==='Saree'&&people==='Solo')group='saree'
 if(i===17&&alt.includes('woman'))group='streetWoman'
 if(i===8&&j===2)group='streetMan'
 if(i===11&&people==='Group')group='beachGroup'
 return {group,provider:'Unsplash',related,title,instruction,people,occasion,outfit,location,vibe,alt,id:photo,image:'https://images.unsplash.com/'+photo+'?auto=format&fit=max&w=',source:'https://unsplash.com/photos/'+slug}
})
// Lead with the curated opening row, then mix the collections as the gallery grows.
export const poses = [
  ...originalPoses.slice(0, 4),
  ...onlinePoses.slice(0, 12),
  ...originalPoses.slice(4),
  ...onlinePoses.slice(12),
]
export type Pose=typeof poses[number]
