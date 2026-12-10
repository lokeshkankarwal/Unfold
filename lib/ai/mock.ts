import { scenarios,generalIdeas } from '@/data/scenarios';
export function mockReply(kind:string,text:string,scenarioId:string,action:string,tone:string,turn:number,relation:string) {
 const hindi=/[\u0900-\u097f]/.test(text), hinglish=/\b(yaar|bhai|papa|mujhe|kaise|nahi|hai|kya|tum|chahiye)\b/i.test(text);
 if(kind==='advice') return {nextStep:hindi?'पहले पूछें कि क्या अभी बात करने का सही समय है।':hinglish?'Pehle poochho ki kya abhi baat karne ka sahi time hai.':'Choose a quiet moment and ask if they have a few minutes to talk.',openingLines:hindi?['क्या हम थोड़ी देर बात कर सकते हैं? मैं आपकी बात भी समझना चाहता हूँ।']:hinglish?['Kya hum thodi der baat kar sakte hain? Main aapki baat bhi samajhna chahta hoon.']:['“Could we talk for a few minutes? There’s something I’d like to share, and I want to hear your side too.”'],ifTheyDecline:hindi?'ठीक है, कोई दबाव नहीं। जब आप तैयार हों तब बात कर सकते हैं।':hinglish?'Theek hai, koi pressure nahi. Jab aap ready ho tab baat kar sakte hain.':'“No pressure. I understand. We can leave it here, or talk another time if you’d like.”'};
 if(action==='end')return {text:hindi?'“मैं अपनी बात शांति से कहना चाहता हूँ, और आपकी बात भी सुनना चाहता हूँ।”':hinglish?'“Main apni baat calmly rakhna chahta hoon, aur aapki baat bhi sunna chahta hoon.”':'“I’d like to share how I feel, and I want to understand your side too.”'};
 if(relation==='crush'){
  const asksToDate=/girlfriend|dating|date me|go out with me|relationship|गर्लफ्रेंड|रिलेशनशिप/i.test(text);
  if(asksToDate)return {text:hindi?'तुमसे बात करना अच्छा लगता है, लेकिन मैं तुम्हारी गर्लफ्रेंड नहीं बनना चाहती।':hinglish?'Tumse baat karna achha lagta hai, but girlfriend nahi banna chahti.':'I’m happy to chat, but I don’t want to be your girlfriend.'};
  return {text:hindi?'अच्छा, अब एक ज़रूरी सवाल। चाय या कॉफ़ी? 😄':hinglish?'Achha, ek serious question. Chai ya coffee? 😄':'Important question. What snack would you bring to a movie night? 😄'};
 }
 if(action==='start')return {text:[...scenarios,...generalIdeas].find(s=>s.id===scenarioId)?.intro||'Hey, I’m listening. What’s on your mind?'};
 if(scenarioId==='free'||scenarioId!=='remote'&&tone==='playful'){
 const role=relation.toLowerCase();
 const familiar=['father','mother'].includes(role);
 const sibling=['brother','sister'].includes(role);
 const trouble=/sad|bad|hurt|upset|stress|fight|angry|tired|udaas|bura|pareshan/i.test(text);
 const reply:Record<string,string>={friend:trouble?'That sounds rough, yaar. Want to vent for a bit?':'Hey! What’s the latest?',brother:trouble?'Hey, no jokes this time. What happened?':'Hey, what’s up? Got news for your brother? 👀',sister:'Okay, you have my full attention. Tell me everything.',father:'Of course, beta. Tell me what happened today.',mother:'I’m listening, beta. How are you feeling?',girlfriend:'Hey, how did your day go? Tell me the real version.',partner:'I’m listening. Do you want to talk it through?'};
 return {text:hindi?(familiar?'हाँ बेटा, बताओ। क्या हुआ?':'हाँ, बोलो। क्या चल रहा है?'):hinglish?(familiar?'Haan beta, bolo. Kya hua?':sibling?'Haan yaar, bol. Kya scene hai?':'Haan, batao. Kya hua?'):turn>1?'And how did that feel for you?':reply[role]||'Hey, tell me what’s going on.'}
 }
 const playful=tone==='playful';
 const en=playful?['Okay, that was a solid opening argument. But the remote court requires a compromise. First half yours, second half mine? 😄','You drive a hard bargain. Add chai and snacks to that offer and I might reconsider. What’s your final deal?','All right, peace treaty time. How do we make this a win for both of us?']:['I hear you. I didn’t realise it had been weighing on you like that. What would you most like me to understand?','Thank you for saying that. I might need a moment to take it in, but I’m listening. What would help us move forward?','That makes sense. Can we find one small thing we can both try differently?'];
 return {text:hindi?(playful?'अच्छा, तुम्हारी बात में दम है! लेकिन रिमोट की अदालत में समझौता भी ज़रूरी है। आधा समय तुम्हारा, आधा मेरा? 😄':'मैं सुन रहा हूँ। तुम्हारे लिए ये कहना आसान नहीं होगा। तुम सबसे ज़्यादा क्या समझाना चाहते हो?'):hinglish?(playful?'Achha, argument toh solid hai! Lekin remote ki court mein compromise bhi chahiye. Half time tera, half mera? 😄':'Main sun raha hoon. Shayad yeh bolna aasaan nahi tha. Tum sabse zyada kya samjhana chahte ho?'):en[turn%en.length]};
}
