import 'server-only';
export function allowedOrigin(req:Request){
 const origin=req.headers.get('origin');
 if(!origin || origin===new URL(process.env.APP_URL||process.env.RENDER_EXTERNAL_URL||'http://localhost:3000').origin)return true;
 if(process.env.NODE_ENV!=='development')return false;
 try{
 const u=new URL(origin);
 return u.host===req.headers.get('host') && /^(localhost$|127\.0\.0\.1$|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)
 }catch{return false}
}
