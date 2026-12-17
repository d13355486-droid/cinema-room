const picker=document.getElementById("filePicker"),video=document.getElementById("video"),empty=document.getElementById("empty");
const fileState=document.getElementById("fileState"),playBtn=document.getElementById("playBtn"),createBtn=document.getElementById("createRoom");
const copyBtn=document.getElementById("copyLink"),statusEl=document.getElementById("status"),roomHelp=document.getElementById("roomHelp");
const roomCode=document.getElementById("roomCode"),chatForm=document.getElementById("chatForm"),chatInput=document.getElementById("chatInput");
const chatLog=document.getElementById("chatLog"),playerHint=document.getElementById("playerHint");
const invitedRoom=new URLSearchParams(location.search).get("room");
let fileUrl=null,selectedFile=null,peer=null,hostConn=null,guestConn=null,isHost=false,inviteUrl="";

function status(text,ok=false){statusEl.innerHTML="<i></i>"+text;statusEl.querySelector("i").style.background=ok?"#55d69a":"#e6ae55";}
function message(who,text){const ph=chatLog.querySelector(".chat-placeholder");if(ph)ph.remove();const p=document.createElement("p");p.className="message";const b=document.createElement("b");b.textContent=who+": ";const s=document.createElement("span");s.textContent=text;p.append(b,s);chatLog.append(p);chatLog.scrollTop=chatLog.scrollHeight;}
function chatReady(){chatInput.disabled=false;document.getElementById("sendChat").disabled=false;}
function sendSync(action){const target=isHost?guestConn:hostConn;if(target&&target.open)target.send({type:"sync",action,time:video.currentTime});}
function handleData(conn,fromGuest){
 conn.on("data",d=>{
  if(!d||typeof d!=="object")return;
  if(d.type==="chat")message(fromGuest?"Друг":"Создатель",String(d.text||"").slice(0,300));
  if(d.type==="sync"&&!isHost){if(d.action==="play")video.play().catch(()=>{});if(d.action==="pause")video.pause();}
 });
 conn.on("close",()=>status("Друг отключился"));
 conn.on("error",()=>status("Ошибка соединения"));
}
function connectGuest(roomId){
 isHost=false;createBtn.disabled=true;createBtn.textContent="Подключаемся…";roomHelp.textContent="Подключаемся к комнате. Не закрывай страницу.";
 document.getElementById("joinBox").hidden=false;document.getElementById("joinText").textContent="Код комнаты: "+roomId;
 peer=new Peer();
 peer.on("open",()=>{hostConn=peer.connect(roomId,{reliable:true});hostConn.on("open",()=>{status("Подключено к комнате",true);chatReady();hostConn.send({type:"hello"});});handleData(hostConn,false);});
 peer.on("call",call=>{
  call.answer();
  call.on("stream",stream=>{
   video.srcObject=stream;video.style.display="block";empty.style.display="none";video.controls=false;
   fileState.textContent="Видео от создателя комнаты";
   playerHint.textContent="Ты смотришь видео, которое передаёт создатель комнаты.";
   video.play().catch(()=>{playerHint.textContent="Если видео не началось, нажми Play на плеере."});
  });
 });
 peer.on("error",()=>{status("Не удалось подключиться");roomHelp.textContent="Соединение не установлено. Проверь интернет и ссылку.";createBtn.disabled=false;createBtn.textContent="Попробовать снова";});
}
function createRoom(){
 if(!selectedFile){alert("Сначала выбери видео из галереи.");picker.click();return;}
 if(typeof video.captureStream!=="function"){alert("Этот браузер пока не умеет передавать локальное видео. Попробуй Chrome на Android.");return;}
 isHost=true;createBtn.disabled=true;createBtn.textContent="Создаём комнату…";status("Создаём комнату");
 peer=new Peer();
 peer.on("open",id=>{
  inviteUrl=location.origin+location.pathname+"?room="+encodeURIComponent(id);
  roomCode.hidden=false;roomCode.textContent="Код комнаты: "+id;
  roomHelp.textContent="Комната создана. Скопируй ссылку и отправь другу.";
  copyBtn.disabled=false;createBtn.textContent="Комната создана";status("Ожидаем друга",true);
 });
 peer.on("connection",conn=>{
  guestConn=conn;handleData(conn,true);
  conn.on("open",()=>{
   status("Друг подключился",true);chatReady();
   try{
    const stream=video.captureStream();
    const mediaCall=peer.call(conn.peer,stream);
    mediaCall.on("error",()=>{playerHint.textContent="Не удалось передать видео. Проверьте поддержку браузера и попробуйте снова.";});
   }catch(e){playerHint.textContent="Браузер не смог передать видео. Попробуй Chrome на Android.";}
  });
 });
 peer.on("error",()=>{status("Не удалось создать комнату");roomHelp.textContent="Не получилось создать комнату. Обнови страницу и попробуй снова.";createBtn.disabled=false;createBtn.textContent="Повторить";});
}
picker.addEventListener("change",()=>{
 const f=picker.files&&picker.files[0];if(!f)return;selectedFile=f;
 if(fileUrl)URL.revokeObjectURL(fileUrl);fileUrl=URL.createObjectURL(f);
 video.srcObject=null;video.src=fileUrl;video.style.display="block";video.controls=true;empty.style.display="none";
 fileState.textContent=f.name;playBtn.disabled=false;video.load();
 playerHint.textContent="Выбери «Создать комнату», чтобы пригласить друга.";
});
playBtn.addEventListener("click",()=>{if(!video.src&&!video.srcObject){picker.click();return;}if(video.paused)video.play().catch(()=>{});else video.pause();});
createBtn.addEventListener("click",createRoom);
copyBtn.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(inviteUrl);copyBtn.textContent="Ссылка скопирована!";}catch(e){prompt("Скопируй ссылку комнаты:",inviteUrl);}});
chatForm.addEventListener("submit",e=>{e.preventDefault();const t=chatInput.value.trim();if(!t)return;message("Ты",t);const target=isHost?guestConn:hostConn;if(target&&target.open)target.send({type:"chat",text:t});chatInput.value="";});
video.addEventListener("play",()=>{if(isHost)sendSync("play");});
video.addEventListener("pause",()=>{if(isHost)sendSync("pause");});
if(invitedRoom)connectGuest(invitedRoom);
window.addEventListener("beforeunload",()=>{if(peer)peer.destroy();if(fileUrl)URL.revokeObjectURL(fileUrl);});
