(()=>{
let redoStack=[],cloudH=[],cloudR=[],cloud=null,ready=false,ref=null,auth=null;
const show=()=>{sel=null;aff=new Set();$('#panel').style.display='none';render()};
const btn=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;$('#bReset').before(b);return b};
const oSnap=snap,oUndo=undo,oRender=render;
snap=()=>{redoStack=[];oSnap()};
undo=()=>{if(!hist.length)return;redoStack.push(JSON.stringify(S));oUndo();$('#panel').style.display='none'};
const redo=()=>{if(!redoStack.length)return;hist.push(JSON.stringify(S));S=JSON.parse(redoStack.pop());dirty=true;show();say('Perubahan diulangi.')};
const push=()=>{
  if(!ready||!auth.currentUser)return;
  const j=JSON.stringify(S);if(j===cloud)return;
  const before=cloud;cloud=j;
  let h=hist.slice(-30),x=redoStack.slice(-30);
  // batas dokumen Firestore 1 MB: buang riwayat terlama bila perlu
  const size=()=>new Blob([j,...h,...x]).size;
  while(size()>900000&&(h.length||x.length))(h.length?h:x).shift();
  cloudH=h;cloudR=x;
  ref.set({j,h,r:x,t:Date.now()}).catch(()=>{cloud=before;say('Gagal menyimpan online. Akun ini mungkin bukan editor, atau koneksi terputus.')});
};
render=()=>{oRender();push()};
btn('↶ Urungkan',()=>undo());btn('↷ Ulangi',redo);
addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  const k=e.key.toLowerCase();
  if(k==='z'&&!e.shiftKey){e.preventDefault();undo()}
  else if(k==='y'||k==='z'){e.preventDefault();redo()}
});
const reset=$('#bReset').onclick;
$('#bReset').textContent='Reset ke awal';
$('#bReset').onclick=e=>{if(confirm('Kembalikan ke data awal (data.js)? Jika Anda sudah masuk, semua perangkat ikut berubah.'))reset(e)};
const C=window.FIREBASE_CONFIG;
if(!window.firebase||!C||C.apiKey==='ISI'){say('Sinkron online belum aktif (config.js belum diisi).');return}
firebase.initializeApp(C);auth=firebase.auth();
ref=firebase.firestore().doc('kurikulum/utama');
const login=btn('Masuk (editor)',()=>auth.currentUser?auth.signOut():auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e=>say('Gagal masuk: '+e.code)));
const apply=()=>{if(!cloud)return;S=JSON.parse(cloud);hist.length=0;hist.push(...cloudH);redoStack=[...cloudR];dirty=false;show()};
auth.onAuthStateChanged(u=>{login.textContent=u?'Keluar':'Masuk (editor)';if(cloud)apply();else push()});
ref.onSnapshot(d=>{
  if(d.metadata.hasPendingWrites)return;
  const first=!ready;if(!d.metadata.fromCache)ready=true;
  if(d.exists){const{j,h=[],r=[]}=d.data();if(j!==cloud||first){cloud=j;cloudH=h;cloudR=r;apply()}}
  else if(ready)push();
},()=>say('Tidak bisa membaca data online. Periksa Rules Firestore.'));
})();
