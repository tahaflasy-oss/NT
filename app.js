(() => {
  const API = (window.NT_CONFIG?.API_BASE || "").replace(/\/$/, "");
  const $ = id => document.getElementById(id);
  let token = localStorage.getItem("nt_token") || "";
  let me = null, peer = null, mode = "login", socket = null, chats = [];
  if (!API || API.includes("YOUR-WORKER")) alert("ابتدا آدرس Worker را در فایل config.js تنظیم کنید.");

  async function request(path, options={}) {
    const headers = {"Content-Type":"application/json", ...(options.headers||{})};
    if (token) headers.Authorization = "Bearer " + token;
    const res = await fetch(API + path, {...options, headers});
    const data = await res.json().catch(()=>({error:"پاسخ نامعتبر سرور"}));
    if (!res.ok) throw new Error(data.error || "خطا در ارتباط با سرور");
    return data;
  }
  function showAuth(){ $("authView").classList.remove("hidden"); $("appView").classList.add("hidden"); }
  function showApp(){ $("authView").classList.add("hidden"); $("appView").classList.remove("hidden"); }
  function setMode(next){ mode=next; $("loginTab").classList.toggle("active",mode==="login"); $("registerTab").classList.toggle("active",mode==="register"); $("authSubmit").textContent=mode==="login"?"ورود به NT":"ساخت حساب"; $("password").autocomplete=mode==="login"?"current-password":"new-password"; }
  $("loginTab").onclick=()=>setMode("login"); $("registerTab").onclick=()=>setMode("register");
  $("authForm").onsubmit=async e=>{e.preventDefault();$("authError").textContent="";try{
    const data=await request("/api/"+mode,{method:"POST",body:JSON.stringify({username:$("username").value.trim(),password:$("password").value})});
    token=data.token;localStorage.setItem("nt_token",token);await boot();
  }catch(err){$("authError").textContent=err.message;}};
  $("logoutBtn").onclick=()=>{localStorage.removeItem("nt_token");token="";if(socket)socket.close();showAuth();};
  $("themeBtn").onclick=()=>{document.body.classList.toggle("light");localStorage.setItem("nt_theme",document.body.classList.contains("light")?"light":"dark");};
  if(localStorage.getItem("nt_theme")==="light")document.body.classList.add("light");

  function avatarText(name){return (name||"?").slice(0,1).toUpperCase();}
  function renderChats(){ $("chatList").innerHTML=""; chats.forEach(c=>{const el=document.createElement("div");el.className="chat-item"+(peer?.id===c.id?" selected":"");el.innerHTML=`<div class="avatar">${avatarText(c.username)}</div><div><strong></strong><small>برای مشاهده گفتگو انتخاب کنید</small></div>`;el.querySelector("strong").textContent=c.username;el.onclick=()=>openPeer(c);$("chatList").append(el);});}
  async function loadChats(){const d=await request("/api/chats");chats=d.chats;renderChats();}
  async function searchUser(){const username=$("searchUser").value.trim();if(!username)return;try{const d=await request("/api/users/"+encodeURIComponent(username));if(d.user.id===me.id)throw new Error("نمی‌توانید با خودتان گفتگو کنید.");await openPeer(d.user);$("searchInfo").textContent="گفتگو آماده است.";}catch(e){$("searchInfo").textContent=e.message;}}
  $("searchBtn").onclick=searchUser;$("searchUser").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();searchUser();}};
  async function openPeer(user){peer=user;$("emptyState").classList.add("hidden");$("chatPanel").classList.remove("hidden");$("peerName").textContent=user.username;$("peerAvatar").textContent=avatarText(user.username);renderChats();await loadMessages();connectSocket();}
  function addMessage(m){const el=document.createElement("div");el.className="message"+(m.sender_id===me.id?" mine":"");const body=document.createElement("div");body.textContent=m.body;const time=document.createElement("time");time.textContent=new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});el.append(body,time);$("messages").append(el);$("messages").scrollTop=$("messages").scrollHeight;}
  async function loadMessages(){ $("messages").innerHTML="";const d=await request("/api/messages/"+peer.id);d.messages.forEach(addMessage);}
  function connectSocket(){if(socket)socket.close();const url=API.replace(/^http/,"ws")+"/ws?token="+encodeURIComponent(token)+"&peer="+encodeURIComponent(peer.id);socket=new WebSocket(url);socket.onmessage=e=>{try{const msg=JSON.parse(e.data);if(msg.type==="message"&&peer&&(msg.message.sender_id===peer.id||msg.message.sender_id===me.id))addMessage(msg.message);}catch{}};}
  $("messageForm").onsubmit=async e=>{e.preventDefault();const body=$("messageInput").value.trim();if(!body||!peer)return;$("messageInput").value="";try{const d=await request("/api/messages",{method:"POST",body:JSON.stringify({to:peer.id,body})});if(!socket||socket.readyState!==1)addMessage(d.message);}catch(err){$("searchInfo").textContent=err.message;$("messageInput").value=body;}};
  async function boot(){try{const d=await request("/api/me");me=d.user;$("myName").textContent=me.username;$("myAvatar").textContent=avatarText(me.username);showApp();await loadChats();}catch(e){localStorage.removeItem("nt_token");token="";showAuth();}}
  if(token)boot();else showAuth();
})();
